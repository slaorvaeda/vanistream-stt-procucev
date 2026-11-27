import json
from typing import Literal

from app.schemas.transcription import TranscriptionOut

ExportFormat = Literal["txt", "json", "srt"]


def _format_srt_timestamp(ms: int) -> str:
    total_ms = max(0, ms)
    hours, rem = divmod(total_ms, 3_600_000)
    minutes, rem = divmod(rem, 60_000)
    seconds, millis = divmod(rem, 1_000)
    return f"{hours:02d}:{minutes:02d}:{seconds:02d},{millis:03d}"


class ExportService:
    """Serializes persisted transcriptions into downloadable formats."""

    @staticmethod
    def export(transcription: TranscriptionOut, fmt: ExportFormat) -> tuple[str, str, str]:
        """Return (content, media_type, file_extension) for the requested format."""
        if fmt == "json":
            return (
                json.dumps(transcription.model_dump(mode="json"), indent=2, ensure_ascii=False),
                "application/json; charset=utf-8",
                "json",
            )

        if fmt == "srt":
            lines = []
            if transcription.segments:
                for idx, seg in enumerate(transcription.segments, start=1):
                    start = _format_srt_timestamp(seg.start_ms)
                    end_val = seg.end_ms if seg.end_ms > seg.start_ms else seg.start_ms + 2000
                    end = _format_srt_timestamp(end_val)
                    lines.append(f"{idx}\n{start} --> {end}\n{seg.text.strip()}\n")
            else:
                duration_ms = max(2000, int(transcription.duration_seconds * 1000))
                lines.append(
                    f"1\n00:00:00,000 --> {_format_srt_timestamp(duration_ms)}\n"
                    f"{transcription.full_text.strip()}\n"
                )
            return "\n".join(lines), "application/x-subrip; charset=utf-8", "srt"

        # Default: plain text with header metadata
        header = (
            f"Title: {transcription.title}\n"
            f"Provider: {transcription.provider}\n"
            f"Language Mode: {transcription.language_mode}\n"
            f"Created: {transcription.created_at.isoformat()}\n"
            f"{'-' * 48}\n\n"
        )
        return header + transcription.full_text, "text/plain; charset=utf-8", "txt"
