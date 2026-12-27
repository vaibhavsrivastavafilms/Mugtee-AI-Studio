# 6 Tool Implementation — FFmpeg, HyperFrames, Remotion, GSAP, Piper, Faster-Whisper, Auto-Editor

Vaibhav ke kehne par (28 Dec 2026) ye tool Mugtee pipeline mein jude.

| Tool | Kaam | Kahan chalta hai | Sthiti |
|---|---|---|---|
| FFmpeg | Scene jodna, caption, audio mix, silence pehchanna | Vercel (pehle se) | Chalu |
| Remotion | React composition render, reel/thumbnail | Vercel (pehle se) | Chalu |
| GSAP | Caption shabd-shabd animation timeline | Vercel/browser (naya, `gsap` package) | Chalu |
| HyperFrames | HTML composition → motion-graphics MP4 | Composition yahi banta hai; render worker par | Composition chalu, render worker baaki |
| Piper | Offline Hindi TTS | Worker (`worker/main.py`) | Worker baaki, fallback VoiceStudio/free TTS |
| Faster-Whisper | Shabd-shabd caption timing | Worker | Worker baaki, fallback script timing |
| Auto-Editor | Chuppi kaatna | Worker; fallback FFmpeg silencedetect yahi | Fallback chalu, worker baaki |

## Sach ye hai
Piper, Faster-Whisper, Auto-Editor Python tool hain aur HyperFrames
render ko headless Chrome chahiye — ye Vercel function mein nahi aate.
Isliye `worker/` mein ek chhoti FastAPI service taiyaar hai. Use kisi
free/ saste server ya Hugging Face Space par chalao, phir Vercel env
mein URL do (`PIPER_WORKER_URL` aadi, `.env.example` dekho). Tab tak
fallback chalega aur health mein saaf dikhega — jhootha label nahi.

## Code
- `lib/mugtee-studio/tools/registry.ts` — 7 tool ki sthiti (`/api/health` → `checks.tools`)
- `lib/mugtee-studio/tools/hyperframes.ts` — scene → HyperFrames `index.html`
- `lib/mugtee-studio/tools/gsap-timeline.ts` — GSAP caption timeline
- `lib/mugtee-studio/tools/captions.ts` — Whisper shabd → SRT/VTT cue
- `lib/mugtee-studio/tools/auto-editor.ts` — silence plan, FFmpeg trim filter, auto-editor args
- `lib/mugtee-studio/tools/piper.ts` — Piper request
- `lib/mugtee-studio/tools/worker.server.ts` — worker client (env URL, token)
- `app/api/director/tools/route.ts` — GET sthiti, POST hisaab
- `worker/main.py` — Piper/Whisper/Auto-Editor/HyperFrames worker
- Test: `node scripts/test-tools.mjs`
