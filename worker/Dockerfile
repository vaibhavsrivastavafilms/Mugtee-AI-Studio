# Mugtee free tool worker — Hugging Face Space (CPU basic, free) par chalega.
# Port 7860 HF Space ka niyam hai. Koi paid cheez nahi.
FROM python:3.11-slim
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg blender nodejs npm libcairo2-dev libpango1.0-dev pkg-config \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY requirements.txt requirements-film.txt ./
RUN pip install --no-cache-dir -r requirements.txt moviepy manim
COPY main.py ./
ENV PIPER_MODEL_DIR=/app/piper-voices
RUN mkdir -p /app/piper-voices && python3 -m piper.download_voices hi_IN-pratham-medium --download-dir /app/piper-voices || true
EXPOSE 7860
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "7860"]
