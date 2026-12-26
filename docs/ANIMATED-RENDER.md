# Animated Scene Render — Mugtee Director

Director plan ka har scene asli animated clip ban sakta hai. Free routes pehle,
env se configure, bina env ke caption-motion fallback (site nahi tootegi).

## Raasta
1. Storyboard image: `STORYBOARD_IMAGE_API_URL` (Flow jaisi free image service ka bridge)
   POST `{prompt, aspect}` -> `{imageUrl}` ya `{imageBase64}`
2. Animation: `WAN_API_URL` (Wan / HF Space image-to-video bridge)
   POST `{prompt, imageUrl, imageBase64, durationSec, aspect, characterLock}`
   -> `{videoUrl}` ya `{videoBase64}`
3. Server clip ko 720x1280 (ya 1280x720) fit karke caption + mugtee.in
   watermark burn karta hai, scene jodkar MP4 download deta hai.
4. Ek scene fail ho to sirf wahi scene caption fallback, poora render nahi rukta.

Character Lock prompt har scene mein jaata hai: same face, same clothes,
har frame wahi character.

## Env (Vercel dono projects mein)
- `WAN_API_URL` — zaroori animated ke liye
- `STORYBOARD_IMAGE_API_URL` — optional, bina iske Wan text-to-video chalega
- `WAN_API_TOKEN` — optional Bearer (HF token)
- `ANIMATED_RENDER_TIMEOUT_MS` — default 120000

## Voice rule (lock)
VoiceStudio sirf free plan. Paid plan par kabhi nahi — ElevenLabs/Kokoro route.

## Sachchai
- Bina `WAN_API_URL` ke live par caption-motion video banta hai (header
  `X-Mugtee-Animated-Configured: no`).
- HF Space free quota simit hai; zyada user aaye to apna Wan worker lagana hoga.
