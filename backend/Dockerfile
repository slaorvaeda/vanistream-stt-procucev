FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

ARG INSTALL_OPENSOURCE=false

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    ca-certificates \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt requirements-opensource.txt ./

RUN pip install --no-cache-dir -r requirements.txt && \
    if [ "$INSTALL_OPENSOURCE" = "true" ]; then \
        pip install --no-cache-dir -r requirements-opensource.txt; \
    fi

COPY . .

EXPOSE 8000

CMD ["sh", "-c", "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
