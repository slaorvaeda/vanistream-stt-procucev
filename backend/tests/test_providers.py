import pytest


@pytest.mark.asyncio
async def test_list_providers_reports_capabilities(client):
    res = await client.get("/api/v1/providers")
    assert res.status_code == 200
    providers = {p["id"]: p for p in res.json()}
    assert "gemini_live" in providers
    assert "faster_whisper" in providers
    assert "mock" in providers
    assert providers["mock"]["available"] is True
    assert providers["gemini_live"]["available"] is False
    assert "GEMINI_API_KEY" in providers["gemini_live"]["unavailable_reason"]
