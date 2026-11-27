import uuid

import pytest


@pytest.mark.asyncio
async def test_health_check(client):
    res = await client.get("/api/v1/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["database"] == "ok"


@pytest.mark.asyncio
async def test_transcription_crud_and_export(client):
    # Create with segments and auto-title derivation
    create_payload = {
        "full_text": "",
        "language_mode": "auto",
        "provider": "mock",
        "duration_seconds": 6.4,
        "tags": ["standup", "hinglish"],
        "segments": [
            {
                "sequence_index": 0,
                "text": "Kal ka deployment pipeline fix karna hai",
                "language": "hi-en",
                "start_ms": 0,
                "end_ms": 3200,
                "confidence": 0.94,
            },
            {
                "sequence_index": 1,
                "text": "and verify PostgreSQL migrations.",
                "language": "en",
                "start_ms": 3200,
                "end_ms": 6400,
                "confidence": 0.97,
            },
        ],
    }
    create_res = await client.post("/api/v1/transcriptions", json=create_payload)
    assert create_res.status_code == 201
    created = create_res.json()
    tx_id = created["id"]
    assert "Kal ka deployment pipeline" in created["title"]
    assert "PostgreSQL migrations" in created["full_text"]
    assert set(created["detected_languages"]) == {"hi-en", "en"}
    assert len(created["segments"]) == 2

    # List & Search
    list_res = await client.get("/api/v1/transcriptions", params={"q": "deployment"})
    assert list_res.status_code == 200
    listed = list_res.json()
    assert listed["total"] == 1
    assert listed["items"][0]["id"] == tx_id

    # Get Detail
    get_res = await client.get(f"/api/v1/transcriptions/{tx_id}")
    assert get_res.status_code == 200
    assert get_res.json()["id"] == tx_id

    # Update (PATCH)
    patch_res = await client.patch(
        f"/api/v1/transcriptions/{tx_id}",
        json={"title": "Sprint Standup Notes", "tags": ["standup", "prod"]},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["title"] == "Sprint Standup Notes"
    assert patch_res.json()["tags"] == ["standup", "prod"]

    # Export TXT, JSON, SRT
    txt_res = await client.get(f"/api/v1/transcriptions/{tx_id}/export?format=txt")
    assert txt_res.status_code == 200
    assert "Sprint Standup Notes" in txt_res.text

    srt_res = await client.get(f"/api/v1/transcriptions/{tx_id}/export?format=srt")
    assert srt_res.status_code == 200
    assert "00:00:00,000 --> 00:00:03,200" in srt_res.text

    json_res = await client.get(f"/api/v1/transcriptions/{tx_id}/export?format=json")
    assert json_res.status_code == 200
    assert json_res.json()["id"] == tx_id

    # Delete
    del_res = await client.delete(f"/api/v1/transcriptions/{tx_id}")
    assert del_res.status_code == 204

    # Verify 404 after delete
    missing_res = await client.get(f"/api/v1/transcriptions/{tx_id}")
    assert missing_res.status_code == 404


@pytest.mark.asyncio
async def test_get_nonexistent_transcription_returns_404(client):
    res = await client.get(f"/api/v1/transcriptions/{uuid.uuid4()}")
    assert res.status_code == 404
