from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent  # the backend/ folder


def _resolve(p: str) -> Path:
    path = Path(p)
    return path if path.is_absolute() else (BASE_DIR / path).resolve()


class Settings(BaseSettings):
    """All settings come from environment variables or backend/.env."""

    app_name: str = "RaastaAI"
    app_version: str = "1.0.0"
    cors_origins: str = (
        "http://localhost:5173,http://127.0.0.1:5173,"
        "http://localhost:4173,http://127.0.0.1:4173"
    )
    demo_mode: bool = True

    database_url: str = ""
    upload_dir: str = "uploads"
    weights_path: str = "weights/best.pt"
    metrics_path: str = "weights/metrics.json"
    max_upload_mb: int = 8

    secret_key: str = "change-me-demo-secret-key"
    token_expire_minutes: int = 480

    seed_demo_users: bool = True
    seed_demo_data: bool = True
    demo_admin_email: str = "admin@raastaai.demo"
    demo_admin_password: str = "Admin@12345"
    demo_citizen_email: str = "citizen@raastaai.demo"
    demo_citizen_password: str = "Citizen@12345"

    confidence_threshold: float = 0.25
    inference_image_size: int = 640

    duplicate_radius_m: float = 30.0
    duplicate_window_days: int = 30

    weight_severity: float = 0.35
    weight_pedestrian: float = 0.25
    weight_road_importance: float = 0.20
    weight_report_count: float = 0.10
    weight_recency: float = 0.10
    recency_horizon_days: int = 30

    # Resolve .env relative to backend/ so settings load no matter which folder
    # the server is started from (backend/, project root, Docker, tests, ...).
    model_config = SettingsConfigDict(env_file=str(BASE_DIR / ".env"), extra="ignore")

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def db_url(self) -> str:
        if self.database_url.strip():
            return self.database_url.strip()
        return f"sqlite:///{(BASE_DIR / 'raastaai.db').as_posix()}"

    @property
    def upload_path(self) -> Path:
        return _resolve(self.upload_dir)

    @property
    def weights_file(self) -> Path:
        return _resolve(self.weights_path)

    @property
    def metrics_file(self) -> Path:
        return _resolve(self.metrics_path)

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * 1024 * 1024


settings = Settings()
