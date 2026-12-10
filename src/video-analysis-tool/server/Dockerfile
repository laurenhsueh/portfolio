FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
# faster-whisper is left out: transcription is off here (see below), and a smaller image starts faster
RUN grep -v faster-whisper requirements.txt > req.txt && pip install --no-cache-dir -r req.txt
COPY *.py .
# No audio transcription by default: Whisper needs ~250MB, too much for Render's 512MB plans.
# On a server with 1GB+ of memory, install faster-whisper too and set WHISPER_MODEL=tiny (or base).
ENV WHISPER_MODEL=none
# One video at a time: two at once can run past 512MB, and Render restarts the server when that happens
ENV MAX_PARALLEL=1
CMD uvicorn app:app --host 0.0.0.0 --port ${PORT:-8000}
