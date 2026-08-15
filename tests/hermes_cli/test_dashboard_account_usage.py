from __future__ import annotations

from datetime import datetime, timezone
import inspect

import pytest

from agent import account_usage
from agent.account_usage import AccountUsageSnapshot, AccountUsageWindow
from hermes_cli import web_server


@pytest.mark.asyncio
async def test_dashboard_account_usage_returns_secret_free_snapshot(monkeypatch):
    def fake_fetch(provider):
        assert provider == "openai-codex"
        return AccountUsageSnapshot(
            provider=provider,
            source="codex",
            fetched_at=datetime(2026, 8, 15, tzinfo=timezone.utc),
            plan="Pro",
            windows=(AccountUsageWindow(label="5 hour", used_percent=25.0),),
        )

    monkeypatch.setattr(account_usage, "fetch_account_usage", fake_fetch)
    monkeypatch.setattr(
        web_server,
        "load_config",
        lambda: {"model": {"provider": "openai-codex"}},
    )

    response = await web_server.get_account_usage()

    assert response["available"] is True
    assert response["provider"] == "openai-codex"
    assert response["windows"] == [
        {"detail": None, "label": "5 hour", "reset_at": None, "used_percent": 25.0}
    ]
    assert "api_key" not in response
    assert "token" not in response


@pytest.mark.asyncio
async def test_dashboard_account_usage_fails_open(monkeypatch):
    monkeypatch.setattr(
        web_server,
        "load_config",
        lambda: {"model": {"provider": "openai-codex"}},
    )
    monkeypatch.setattr(
        account_usage,
        "fetch_account_usage",
        lambda provider: (_ for _ in ()).throw(RuntimeError("offline")),
    )

    response = await web_server.get_account_usage()

    assert response["available"] is False
    assert response["windows"] == []
    assert response["unavailable_reason"] == "unavailable"


@pytest.mark.asyncio
async def test_dashboard_account_usage_uses_profile_provider(monkeypatch):
    captured = []

    monkeypatch.setattr(
        web_server,
        "load_config",
        lambda: {"model": {"provider": "anthropic"}},
    )
    monkeypatch.setattr(
        account_usage,
        "fetch_account_usage",
        lambda provider: captured.append(provider) or None,
    )

    await web_server.get_account_usage()

    assert captured == ["anthropic"]


def test_dashboard_account_usage_does_not_accept_client_provider():
    assert "provider" not in inspect.signature(web_server.get_account_usage).parameters
