FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY *.py .
# tiny Whisper model fits in small (512MB) servers; download it at build time so the first request is fast
ENV WHISPER_MODEL=tiny
RUN python -c "from faster_whisper import WhisperModel; WhisperModel('tiny', compute_type='int8')"
CMD uvicorn app:app --host 0.0.0.0 --port ${PORT:-8000}
