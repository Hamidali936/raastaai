"""Modular road-damage detection.

Two modes, always reported honestly to the caller:

* "model" - a real trained YOLO weights file was found and ultralytics is installed.
            Results are genuine model predictions.
* "demo"  - no weights available and DEMO_MODE=true. Results are illustrative,
            carry NO confidence value, and the annotated image is stamped DEMO.

The service never depends on one specific model file: put any YOLO weights that
use the labels D00/D10/D20/D40 at WEIGHTS_PATH and restart.
"""
import hashlib
import importlib.util
import json
import logging
import threading
from dataclasses import dataclass, field
from datetime import datetime
from functools import lru_cache

from PIL import Image, ImageDraw, ImageFont

from app.config import settings
from app.utils.constants import DAMAGE_CATEGORIES

log = logging.getLogger("raastaai.detection")

COLORS = {"D00": (20, 184, 166), "D10": (59, 130, 246), "D20": (249, 115, 22), "D40": (220, 38, 38)}
DEMO_CODES = ("D40", "D20", "D10", "D00")


class DetectionUnavailable(Exception):
    """No model weights and demo mode disabled."""


@dataclass
class Found:
    detected_class: str
    label: str
    confidence: float | None
    box: dict  # x1,y1,x2,y2 in original pixels


@dataclass
class DetectionOutput:
    mode: str
    is_real_prediction: bool
    model_version: str
    message: str
    width: int
    height: int
    detections: list[Found] = field(default_factory=list)
    annotated: Image.Image | None = None


def _font(size: int):
    try:
        return ImageFont.load_default(size=size)
    except TypeError:  # very old Pillow
        return ImageFont.load_default()


def annotate(img: Image.Image, found: list[Found], demo: bool) -> Image.Image:
    out = img.copy()
    draw = ImageDraw.Draw(out)
    thickness = max(2, round(max(out.size) / 300))
    font = _font(max(12, round(max(out.size) / 45)))
    for f in found:
        color = COLORS.get(f.detected_class, (148, 163, 184))
        b = f.box
        draw.rectangle([b["x1"], b["y1"], b["x2"], b["y2"]], outline=color, width=thickness)
        tag = f"{f.detected_class} {f.label}"
        if f.confidence is not None:
            tag += f" {f.confidence:.2f}"
        tw = draw.textlength(tag, font=font)
        th = font.size if hasattr(font, "size") else 12
        y0 = max(b["y1"] - th - 6, 0)
        draw.rectangle([b["x1"], y0, b["x1"] + tw + 8, y0 + th + 6], fill=color)
        draw.text((b["x1"] + 4, y0 + 2), tag, fill=(255, 255, 255), font=font)
    if demo:
        banner = "DEMO MODE - illustrative box, NOT a real AI prediction"
        bh = max(22, round(out.height / 14))
        draw.rectangle([0, 0, out.width, bh], fill=(249, 115, 22))
        draw.text((8, 3), banner, fill=(255, 255, 255), font=_font(max(11, bh - 8)))
    return out


class DetectionService:
    def __init__(self) -> None:
        self._model = None
        self._lock = threading.Lock()
        self._load_error: str | None = None

    # ---------- status ----------
    @staticmethod
    def ultralytics_installed() -> bool:
        return importlib.util.find_spec("ultralytics") is not None

    def weights_exist(self) -> bool:
        return settings.weights_file.is_file()

    def mode(self) -> str:
        if self.weights_exist() and self.ultralytics_installed() and not self._load_error:
            return "model"
        return "demo" if settings.demo_mode else "unavailable"

    def model_version(self) -> str:
        if self.mode() != "model":
            return "demo-mock"
        try:
            meta = json.loads(settings.metrics_file.read_text(encoding="utf-8"))
            if meta.get("model_version"):
                return str(meta["model_version"])
        except Exception:
            pass
        stamp = datetime.fromtimestamp(settings.weights_file.stat().st_mtime).strftime("%Y%m%d")
        return f"{settings.weights_file.name}@{stamp}"

    def status(self) -> dict:
        return {
            "mode": self.mode(),
            "weights_path": str(settings.weights_file),
            "weights_found": self.weights_exist(),
            "ultralytics_installed": self.ultralytics_installed(),
            "model_loaded": self._model is not None,
            "load_error": self._load_error,
            "model_version": self.model_version(),
            "demo_mode_allowed": settings.demo_mode,
        }

    # ---------- inference ----------
    def _load(self):
        if self._model is None:
            from ultralytics import YOLO  # imported lazily: heavy, optional

            self._model = YOLO(str(settings.weights_file))
        return self._model

    def detect(self, image: Image.Image) -> DetectionOutput:
        w, h = image.size
        mode = self.mode()
        if mode == "model":
            try:
                return self._detect_model(image, w, h)
            except Exception as exc:  # corrupted weights etc. -> fall back honestly
                log.exception("Model inference failed")
                self._load_error = str(exc)[:300]
                self._model = None
                mode = self.mode()
        if mode == "demo":
            return self._detect_demo(image, w, h)
        raise DetectionUnavailable(
            "No trained model weights found and DEMO_MODE is off. "
            "Place YOLO weights at the configured WEIGHTS_PATH."
        )

    def _detect_model(self, image: Image.Image, w: int, h: int) -> DetectionOutput:
        with self._lock:
            model = self._load()
            results = model.predict(
                source=image,
                conf=settings.confidence_threshold,
                imgsz=settings.inference_image_size,
                verbose=False,
            )
        r = results[0]
        names = r.names
        found: list[Found] = []
        if r.boxes is not None and len(r.boxes):
            for xyxy, conf, cls in zip(r.boxes.xyxy.tolist(), r.boxes.conf.tolist(), r.boxes.cls.tolist()):
                raw = str(names[int(cls)])
                code = raw.upper() if raw.upper() in DAMAGE_CATEGORIES else raw
                found.append(
                    Found(
                        detected_class=code,
                        label=DAMAGE_CATEGORIES.get(code, raw),
                        confidence=round(float(conf), 4),
                        box={
                            "x1": round(xyxy[0], 1),
                            "y1": round(xyxy[1], 1),
                            "x2": round(xyxy[2], 1),
                            "y2": round(xyxy[3], 1),
                        },
                    )
                )
        msg = (
            f"{len(found)} possible damage region(s) found by the model."
            if found
            else f"No road damage detected at confidence >= {settings.confidence_threshold:.2f}."
        )
        return DetectionOutput(
            mode="model",
            is_real_prediction=True,
            model_version=self.model_version(),
            message=msg,
            width=w,
            height=h,
            detections=found,
            annotated=annotate(image, found, demo=False),
        )

    def _detect_demo(self, image: Image.Image, w: int, h: int) -> DetectionOutput:
        """Deterministic, clearly labelled mock. Not a prediction, no confidence."""
        digest = hashlib.sha256(image.tobytes()[:200_000]).digest()
        found = []
        for i in range(1 + digest[0] % 2):
            code = DEMO_CODES[digest[1 + i] % 4]
            bw = w * (0.18 + (digest[3 + i] % 20) / 100)
            bh = h * (0.14 + (digest[6 + i] % 20) / 100)
            x1 = (w - bw) * (0.1 + (digest[9 + i] % 70) / 100)
            y1 = (h - bh) * (0.3 + (digest[12 + i] % 60) / 100)
            found.append(
                Found(
                    code,
                    DAMAGE_CATEGORIES[code],
                    None,
                    {"x1": round(x1, 1), "y1": round(y1, 1), "x2": round(x1 + bw, 1), "y2": round(y1 + bh, 1)},
                )
            )
        return DetectionOutput(
            mode="demo",
            is_real_prediction=False,
            model_version="demo-mock",
            message=(
                "DEMO MODE: no trained road-damage model is loaded. These boxes are illustrative "
                "placeholders generated from the image hash. They are NOT AI predictions."
            ),
            width=w,
            height=h,
            detections=found,
            annotated=annotate(image, found, demo=True),
        )


@lru_cache(maxsize=1)
def get_detection_service() -> DetectionService:
    return DetectionService()
