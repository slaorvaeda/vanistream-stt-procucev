import json

from fastapi.testclient import TestClient


def test_websocket_stream_and_autosave(app):
    with TestClient(app) as sync_client:
        with sync_client.websocket_connect(
            "/api/v1/ws/transcribe?provider=mock&language_mode=auto&auto_save=true&title=WS+Hinglish+Test"
        ) as ws:
            ready_msg = json.loads(ws.receive_text())
            assert ready_msg["type"] == "ready"
            assert ready_msg["provider"] == "mock"

            # Send 16000 bytes (~0.5s of 16kHz Int16 PCM silence/audio) to trigger mock utterance
            ws.send_bytes(b"\x01\x00" * 8000)

            interim_msg = json.loads(ws.receive_text())
            assert interim_msg["type"] == "interim"
            assert interim_msg["text"]

            final_msg = json.loads(ws.receive_text())
            assert final_msg["type"] == "final"
            assert final_msg["text"]

            ws.send_text(json.dumps({"action": "stop", "auto_save": True}))

            saved_msg = json.loads(ws.receive_text())
            assert saved_msg["type"] == "saved"
            saved_id = saved_msg["transcription_id"]

            closed_msg = json.loads(ws.receive_text())
            assert closed_msg["type"] == "closed"

        # Verify persisted via REST endpoint
        get_res = sync_client.get(f"/api/v1/transcriptions/{saved_id}")
        assert get_res.status_code == 200
        record = get_res.json()
        assert record["title"] == "WS Hinglish Test"
        assert record["provider"] == "mock"
        assert len(record["segments"]) >= 1
