"""Convert RDD2022 (Pascal VOC XML) annotations to YOLO format for D00/D10/D20/D40.

Usage (from backend/):
    python scripts/convert_rdd2022_to_yolo.py --src path/to/RDD2022/Country/train --dst datasets/rdd2022

Expected --src layout (as in the official download):
    <src>/images/*.jpg
    <src>/annotations/xmls/*.xml
Writes:
    <dst>/images/{train,val}/*.jpg   and   <dst>/labels/{train,val}/*.txt
Dataset: https://github.com/sekilab/RoadDamageDetector  (check its license/citation terms).
"""
import argparse
import random
import shutil
import xml.etree.ElementTree as ET
from pathlib import Path

CLASSES = ["D00", "D10", "D20", "D40"]


def convert_one(xml_path: Path):
    root = ET.parse(xml_path).getroot()
    size = root.find("size")
    w, h = float(size.find("width").text), float(size.find("height").text)
    lines = []
    for obj in root.findall("object"):
        name = obj.find("name").text.strip()
        if name not in CLASSES:
            continue
        bb = obj.find("bndbox")
        x1, y1, x2, y2 = (float(bb.find(k).text) for k in ("xmin", "ymin", "xmax", "ymax"))
        if x2 <= x1 or y2 <= y1 or w <= 0 or h <= 0:
            continue
        cx, cy = (x1 + x2) / 2 / w, (y1 + y2) / 2 / h
        lines.append(f"{CLASSES.index(name)} {cx:.6f} {cy:.6f} {(x2 - x1) / w:.6f} {(y2 - y1) / h:.6f}")
    return lines


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True, type=Path)
    ap.add_argument("--dst", default=Path("datasets/rdd2022"), type=Path)
    ap.add_argument("--val-fraction", type=float, default=0.15)
    ap.add_argument("--seed", type=int, default=42)
    a = ap.parse_args()

    xmls = sorted((a.src / "annotations" / "xmls").glob("*.xml"))
    random.Random(a.seed).shuffle(xmls)
    n_val = int(len(xmls) * a.val_fraction)
    for i, xml in enumerate(xmls):
        split = "val" if i < n_val else "train"
        img = a.src / "images" / f"{xml.stem}.jpg"
        if not img.exists():
            continue
        (a.dst / "images" / split).mkdir(parents=True, exist_ok=True)
        (a.dst / "labels" / split).mkdir(parents=True, exist_ok=True)
        shutil.copy(img, a.dst / "images" / split / img.name)
        (a.dst / "labels" / split / f"{xml.stem}.txt").write_text("\n".join(convert_one(xml)))
    print(f"Done. {len(xmls)} annotation files processed into {a.dst}")


if __name__ == "__main__":
    main()
