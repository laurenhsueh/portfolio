FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY *.py .
# No audio transcription by default: Whisper needs ~250MB, too much for Render's 512MB plans.
# On a server with 1GB+ of memory, set WHISPER_MODEL=tiny (or base) to turn it back on.
ENV WHISPER_MODEL=none
CMD uvicorn app:app --host 0.0.0.0 --port ${PORT:-8000}
