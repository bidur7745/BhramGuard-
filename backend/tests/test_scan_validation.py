import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from backend.app.main import app
from backend.app.api.v1.deps import get_db_session, get_optional_current_user
from backend.app.api.v1.routes import scan
from backend.app.schemas.scan import ScanRequest, LIMITS


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"text": " "},
        {"url": "javascript:alert(1)"},
        {"url": "https://user:pass@example.com"},
        {"url": "https://example.com/a b"},
        {"url": "https://example.com:99999"},
        {"text": "x" * (LIMITS["text"] + 1)},
        {"url": "https://example.com/" + "x" * LIMITS["url"]},
        {"web": "x" * (LIMITS["web"] + 1)},
        {"text": "x", "unexpected": 1},
    ],
)
def test_invalid_payload(payload):
    with pytest.raises(ValidationError):
        ScanRequest.model_validate(payload)


def test_boundaries_and_url_preservation():
    assert ScanRequest(text="😀" * LIMITS["text"]).text == "😀" * LIMITS["text"]
    value = "https://Example.com/Path?b=2&a=%2F#part"
    assert ScanRequest(url=value).url == value
    assert len(ScanRequest(web="x" * LIMITS["web"]).web) == LIMITS["web"]


def test_guest_route_and_invalid_requests(monkeypatch):
    calls = []

    def analyze(**kwargs):
        calls.append(kwargs)
        return {
            "risk_score": 12,
            "risk_level": "low",
            "results": [
                {
                    "kind": "text",
                    "label": 0,
                    "phishing_probability": 0.12,
                    "risk_score": 12,
                }
            ],
        }

    monkeypatch.setattr(scan, "analyze_content", analyze)

    def no_persistence(*args, **kwargs):
        raise AssertionError("Guest scan must not be persisted")

    monkeypatch.setattr(scan, "create_scan", no_persistence)
    app.dependency_overrides[get_db_session] = lambda: None
    app.dependency_overrides[get_optional_current_user] = lambda: None
    try:
        with TestClient(app) as client:
            assert (
                client.post("/api/v1/scan", json={"text": "x" * 5001}).status_code
                == 422
            )
            assert not calls
            response = client.post("/api/v1/scan", json={"text": "Meeting at noon"})
            assert response.status_code == 200
            assert response.json()["risk_score"] == 12
            assert response.json()["scan_id"] is None
            assert calls == [{"text": "Meeting at noon", "url": None, "web": None}]
    finally:
        app.dependency_overrides.clear()
