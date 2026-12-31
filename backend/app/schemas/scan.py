from __future__ import annotations

from datetime import datetime
import json
from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

LIMITS = json.loads(
    (Path(__file__).resolve().parents[3] / "shared" / "scan-limits.json").read_text()
)


class ScanRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    text: str | None = Field(
        default=None,
        max_length=LIMITS["text"],
        description="Message, email, or visible text to analyze.",
    )
    url: str | None = Field(
        default=None, max_length=LIMITS["url"], description="HTTP(S) URL to analyze."
    )
    web: str | None = Field(
        default=None,
        max_length=LIMITS["web"],
        description="Webpage text or HTML content to analyze.",
    )

    @field_validator("text", "url", "web")
    @classmethod
    def nonblank(cls, value: str | None) -> str | None:
        if value is not None and not value.strip():
            raise ValueError("Input must not be blank.")
        return value

    @field_validator("url")
    @classmethod
    def http_url(cls, value: str | None) -> str | None:
        if value is None:
            return value
        try:
            parts = urlsplit(value)
            if (
                not value.lower().startswith(("http://", "https://"))
                or not parts.hostname
                or parts.username is not None
                or parts.password is not None
                or any(char.isspace() or ord(char) < 32 for char in value)
                or "\\" in value
            ):
                raise ValueError()
            _ = parts.port
        except ValueError:
            raise ValueError(
                "Use a complete HTTP(S) URL without credentials or whitespace."
            ) from None
        return value

    @model_validator(mode="after")
    def require_content(self) -> "ScanRequest":
        if self.text is None and self.url is None and self.web is None:
            raise ValueError("Provide at least one of text, url, or web.")
        return self


class ModelResult(BaseModel):
    kind: Literal["text", "url", "web"]
    label: int
    phishing_probability: float
    risk_score: float
    best_model_name: str | None = None


class ScanResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")

    scan_id: str | None = None
    risk_score: float
    risk_level: Literal["low", "medium", "high", "critical"]
    results: list[ModelResult]


class ScanHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True, protected_namespaces=())

    id: str
    user_id: str
    input_text: str | None
    input_url: str | None
    input_web: str | None
    risk_score: float
    risk_level: Literal["low", "medium", "high", "critical"]
    model_results: dict
    created_at: datetime
