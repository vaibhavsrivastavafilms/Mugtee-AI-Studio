# Mugtee tool worker — Piper + Faster-Whisper + Auto-Editor +
# HyperFrames render. Ye Vercel par nahi chalta; kisi chhote server /
# Hugging Face Space / apne PC par chalao, URL Vercel env mein do:
#   PIPER_WORKER_URL / FASTER_WHISPER_WORKER_URL /
#   AUTO_EDITOR_WORKER_URL / HYPERFRAMES_WORKER_URL  (ek hi URL chalega)
# Chalana: pip install -r requirements.txt && uvicorn main:app --port 7860
import os, subprocess, tempfile, urllib.request
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel

app = FastAPI(title="Mugtee tool worker")
TOKEN = os.environ.get("TOOL_WORKER_TOKEN", "")

def check(auth: str | None):
    if TOKEN and auth != f"Bearer {TOKEN}":
        raise HTTPException(401, "token galat")

@app.get("/health")
def health():
    return {"ok": True, "tools": ["piper", "faster-whisper", "auto-editor", "hyperframes"]}

class PiperIn(BaseModel):
    text: str; voice: str = "hi_IN-pratham-medium"; length_scale: float = 1.0

@app.post("/piper")
def piper(body: PiperIn, authorization: str | None = Header(None)):
    check(authorization)
    # piper-tts CLI: voice model pehle se download rakho (PIPER_MODEL_DIR)
    model = os.path.join(os.environ.get("PIPER_MODEL_DIR", "."), body.voice + ".onnx")
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        out = f.name
    subprocess.run(["piper", "--model", model, "--length-scale", str(body.length_scale),
                    "--output_file", out], input=body.text.encode(), check=True)
    import base64
    return {"wav_base64": base64.b64encode(open(out, "rb").read()).decode()}

class WhisperIn(BaseModel):
    audio_url: str; language: str = "hi"; model: str = "small"

@app.post("/faster-whisper")
def whisper(body: WhisperIn, authorization: str | None = Header(None)):
    check(authorization)
    from faster_whisper import WhisperModel
    path = tempfile.mktemp(suffix=".audio")
    urllib.request.urlretrieve(body.audio_url, path)
    m = WhisperModel(body.model, device="cpu", compute_type="int8")
    segments, _ = m.transcribe(path, language=body.language,
                               word_timestamps=True, vad_filter=True)
    return {"segments": [{"start": s.start, "end": s.end, "text": s.text,
            "words": [{"word": w.word, "start": w.start, "end": w.end}
                      for w in (s.words or [])]} for s in segments]}

class AutoEditorIn(BaseModel):
    video_url: str; margin_sec: float = 0.2

@app.post("/auto-editor")
def auto_editor(body: AutoEditorIn, authorization: str | None = Header(None)):
    check(authorization)
    src = tempfile.mktemp(suffix=".mp4"); out = tempfile.mktemp(suffix=".mp4")
    urllib.request.urlretrieve(body.video_url, src)
    subprocess.run(["auto-editor", src, "--edit", "audio:threshold=0.04",
                    "--margin", f"{body.margin_sec}s", "--no-open", "-o", out],
                   check=True)
    import base64
    return {"mp4_base64": base64.b64encode(open(out, "rb").read()).decode()}

class HyperframesIn(BaseModel):
    html: str

@app.post("/hyperframes")
def hyperframes(body: HyperframesIn, authorization: str | None = Header(None)):
    check(authorization)
    d = tempfile.mkdtemp()
    open(os.path.join(d, "index.html"), "w").write(body.html)
    subprocess.run(["npx", "-y", "hyperframes", "render", d, "-o",
                    os.path.join(d, "out.mp4")], check=True)
    import base64
    return {"mp4_base64": base64.b64encode(
        open(os.path.join(d, "out.mp4"), "rb").read()).decode()}
