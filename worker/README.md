---
title: Mugtee Tool Worker
emoji: 🎬
colorFrom: yellow
colorTo: gray
sdk: docker
app_port: 7860
pinned: false
---

# Mugtee Tool Worker (free)

Piper, Faster-Whisper, Auto-Editor, HyperFrames, Manim, MoviePy, Blender,
LosslessCut ke endpoint. WhisperX/Chatterbox bhaari hain (torch/GPU) — free
CPU Space par nahi lagaye, health mein saaf dikhta hai, fallback chalta hai.
ComfyUI ko alag GPU machine chahiye.

Lagana: Hugging Face par naya Space banao (Docker, CPU basic free), is
folder ki files wahan daalo, Space secret mein `TOOL_WORKER_TOKEN` rakho
(apna banaya hua lamba token, chat mein kabhi nahi). Phir Vercel dono
project mein `TOOL_WORKER_URL=https://<space>.hf.space` aur wahi
`TOOL_WORKER_TOKEN` Sensitive rakho. Ek hi URL sab worker tool par chalega.
