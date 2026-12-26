# Animated Scene Render — Mugtee Director

mugtee.in khud video banata hai, jaise Mugtee banata hai: storyboard image,
animation, voice, captions, join — asli animated MP4, caption-motion nahi.
Default ON hai, koi env zaroori nahi.

## Raasta (job queue)
Director page har scene ke liye alag call karta hai, isliye Vercel timeout
poori film ko nahi maarta aur progress asli dikhta hai:

1. `POST /api/director/render-scene` — ek scene:
   - Storyboard image: free Pollinations route (bina key), Character Lock
     prompt ke saath (same face, same clothes, har frame wahi character).
     `STORYBOARD_IMAGE_API_URL` env ho to woh bridge chalega.
   - Animation: free Wan HF Spaces bridge
     (`lib/mugtee-studio/wan-hf-bridge.server.ts`) — Space ka Gradio queue
     API server se seedha: info discovery, image upload, job, SSE result,
     video download. Ek Space quota/down ho to agla Space try hota hai.
     `WAN_API_URL` env ho to custom bridge chalega.
   - Voice: free plan VoiceStudio (env ho to), warna Kokoro, warna
     caption-only. **Paid plan par VoiceStudio kabhi nahi** — Kokoro /
     ElevenLabs licence route.
   - Caption + mugtee.in watermark burn, 720x1280 (ya 1280x720) MP4 clip.
   - Headers: `X-Mugtee-Animated: yes/no`, `X-Mugtee-Reason` (sachchai),
     `X-Mugtee-Voice-Route`.
2. `POST /api/director/assemble` — scene clips (multipart `clips`) jodkar
   ek MP4 download.
3. `POST /api/director/render` — chhoti film ek hi call mein (parallel scenes).

Scene animated na bane to sirf wahi scene caption fallback banta hai aur
wajah user ko saaf dikhti hai — jhootha animated nahi bolte.

## Env (Vercel dono projects mein)
- `HF_TOKEN` — **sabse zaroori.** ZeroGPU quota ke liye. Bina token
  anonymous quota jaldi khatm hota hai (test mein quota exceeded mila).
  Free HF account ka token chalega; PRO account par zyada quota milta hai.
  Token huggingface.co/settings/tokens se banta hai.
- `WAN_HF_SPACES` — optional, comma-separated Space hosts.
  Default: Ridinthatjawn Wan 2.2 I2V 14B, Saravutw Wan2.2 Lightning,
  amisima Wan 2.2 I2V Studio.
- `WAN_DISABLED=1` — animated band, caption fallback.
- `STORYBOARD_IMAGE_API_URL`, `WAN_API_URL`, `WAN_API_TOKEN` — optional
  custom bridges.
- `ANIMATED_RENDER_TIMEOUT_MS` — per-scene timeout, default 240000.
- `VOICESTUDIO_TTS_URL` / `KOKORO_TTS_URL` — voice ke liye (optional).

## Sachchai
- Free HF Spaces ki quota simit hai; user badhe to apna Wan worker ya
  paid model lagana hoga. Tab tak HF_TOKEN se quota sabse zyada milega.
- Storyboard Pollinations free route hai; character consistency prompt se
  aati hai, Flow jitni pakki nahi. Custom image bridge se behtar hogi.
