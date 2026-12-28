# Mugtee tool worker — Piper + Faster-Whisper + Auto-Editor +
# HyperFrames render. Ye Vercel par nahi chalta; kisi chhote server /
# Hugging Face Space / apne PC par chalao, URL Vercel env mein do:
#   PIPER_WORKER_URL / FASTER_WHISPER_WORKER_URL /
#   AUTO_EDITOR_WORKER_URL / HYPERFRAMES_WORKER_URL  (ek hi URL chalega)
# Chalana: pip install -r requirements.txt && uvicorn main:app --port 7860
import importlib.util, os, shutil, subprocess, tempfile, urllib.request
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel

app = FastAPI(title="Mugtee tool worker")
TOKEN = os.environ.get("TOOL_WORKER_TOKEN", "")

def check(auth: str | None):
    if TOKEN and auth != f"Bearer {TOKEN}":
        raise HTTPException(401, "token galat")

@app.get("/")
def root():
    return health()

@app.get("/health")
def health():
    # Sach: jo asal mein install hai wahi chalu dikhega.
    def mod(n): return importlib.util.find_spec(n) is not None
    tools = {
        "piper": bool(shutil.which("piper")),
        "faster-whisper": mod("faster_whisper"),
        "auto-editor": bool(shutil.which("auto-editor")),
        "hyperframes": bool(shutil.which("npx")),
        "manim": bool(shutil.which("manim")),
        "moviepy": mod("moviepy"),
        "blender": bool(shutil.which("blender")),
        "losslesscut": bool(shutil.which("ffmpeg")),
        "whisperx": mod("whisperx"),
        "chatterbox": mod("chatterbox"),
        "comfyui": bool(os.environ.get("COMFYUI_BASE_URL")),
    }
    return {"ok": True, "tools": tools,
            "chalu": [k for k, v in tools.items() if v],
            "baaki": [k for k, v in tools.items() if not v]}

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

# --- Horror-film 13 tool ke worker hisse (lazy import: jo install
# nahi, woh saaf error dega, baaki worker chalta rahega) ---
class ScriptIn(BaseModel):
    script: str

def _run_script(body: ScriptIn, cmd: list, out_name: str, auth):
    check(auth)
    d = tempfile.mkdtemp()
    open(os.path.join(d, "scene.py"), "w").write(body.script)
    r = subprocess.run(cmd, cwd=d, capture_output=True, text=True, timeout=600)
    if r.returncode != 0:
        raise HTTPException(500, (r.stderr or r.stdout)[-800:])
    out = os.path.join(d, out_name)
    if not os.path.exists(out):
        return {"ok": True, "note": "script chala, output file nahi mili", "log": r.stdout[-500:]}
    import base64
    return {"file_base64": base64.b64encode(open(out, "rb").read()).decode()}

@app.post("/manim")
def manim(body: ScriptIn, authorization: str | None = Header(None)):
    return _run_script(body, ["manim", "render", "-qm", "--format=mp4",
        "--media_dir", ".", "scene.py", "MugteeChart"], "videos/scene/720p30/MugteeChart.mp4", authorization)

@app.post("/moviepy")
def moviepy(body: ScriptIn, authorization: str | None = Header(None)):
    return _run_script(body, ["python3", "scene.py"], "mugtee-final.mp4", authorization)

@app.post("/blender")
def blender(body: ScriptIn, authorization: str | None = Header(None)):
    return _run_script(body, ["blender", "-b", "--python", "scene.py"], "mugtee-set.png", authorization)

class LosslessIn(BaseModel):
    video_url: str; start_sec: float = 0; end_sec: float = 10

@app.post("/losslesscut")
def losslesscut(body: LosslessIn, authorization: str | None = Header(None)):
    check(authorization)
    src = tempfile.mktemp(suffix=".mp4"); out = tempfile.mktemp(suffix=".mp4")
    urllib.request.urlretrieve(body.video_url, src)
    subprocess.run(["ffmpeg", "-y", "-ss", str(body.start_sec), "-to", str(body.end_sec),
                    "-i", src, "-c", "copy", "-avoid_negative_ts", "make_zero", out], check=True)
    import base64
    return {"mp4_base64": base64.b64encode(open(out, "rb").read()).decode()}

@app.post("/whisperx")
def whisperx(body: WhisperIn, authorization: str | None = Header(None)):
    check(authorization)
    import whisperx as wx  # pip install whisperx (bhaari, GPU behtar)
    path = tempfile.mktemp(suffix=".audio")
    urllib.request.urlretrieve(body.audio_url, path)
    model = wx.load_model("small", "cpu", compute_type="int8")
    result = model.transcribe(path, language=body.language)
    align_model, meta = wx.load_align_model(language_code=body.language, device="cpu")
    result = wx.align(result["segments"], align_model, meta, path, "cpu")
    return {"segments": result["segments"]}

class ChatterboxIn(BaseModel):
    text: str; language: str = "hi"

@app.post("/chatterbox")
def chatterbox(body: ChatterboxIn, authorization: str | None = Header(None)):
    check(authorization)
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS
    import torchaudio
    model = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
    wav = model.generate(body.text, language_id=body.language)
    out = tempfile.mktemp(suffix=".wav")
    torchaudio.save(out, wav, model.sr)
    import base64
    return {"wav_base64": base64.b64encode(open(out, "rb").read()).decode()}

class ComfyIn(BaseModel):
    workflow: dict

@app.post("/comfyui")
def comfyui(body: ComfyIn, authorization: str | None = Header(None)):
    check(authorization)
    # ComfyUI alag GPU machine par chalta hai; yaha sirf usko bhejta hai
    base = os.environ.get("COMFYUI_BASE_URL", "http://127.0.0.1:8188")
    req = urllib.request.Request(base + "/prompt",
        data=__import__("json").dumps({"prompt": body.workflow}).encode(),
        headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return __import__("json").loads(r.read())
