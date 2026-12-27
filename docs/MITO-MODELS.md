# MITO-class Models — Mugtee.in par link (28 Dec 2026)

Vaibhav: "Mito ai ki jitni bhi hai link kar do api"
**Paisa bina Vaibhav ke exact OK nahi lagega.**

## Sach pehle

MITO/Safafy sab model monthly khareedte nahi — API pay-per-use
chalate hain, kharcha user ke credit se nikalta hai. Mugtee mein
bhi wahi kiya hai: saare bade model **registered + adapter se jude**
hain, par har model chalu sirf tab hoga jab uski key Vercel server
env mein Sensitive lagi ho **aur** `PAID_ANIMATION_API_ENABLED=1`
ho. Key na ho to model `key-nahi` dikhega, koi call nahi, paisa zero,
video storyboard-motion fallback se banega aur credit farak wapas.

## Registered model (lib/mugtee-studio/model-registry.ts)

| Kind | Model |
|---|---|
| Video | Wan 2.2, Seedance, Kling, Veo, Runway Gen-4, Luma, Pika, Hailuo (MiniMax), HappyWan, Higgsfield |
| Image | Nano Banana Pro, FLUX, GPT Image, Seedream, Ideogram |
| Audio | ElevenLabs, Lyria, Suno |
| Avatar | HeyGen |

Wan, Seedance, Runway, FLUX, ElevenLabs ke native client repo mein
pehle se the — registry unhi ko jodta hai. Baaki sab ek hi generic
adapter (`model-adapters.server.ts`) se chalte hain:
`POST {model, prompt, imageBase64, durationSec, aspect, characterLock}`
→ `{videoBase64}` ya `{videoUrl}`, `Authorization: Bearer <key>`.

## Kaise chalu hoga (ek-ek karke)

1. Provider chuno, exact kharcha Vaibhav ko batao, OK lo.
2. Key provider dashboard se banao — chat mein kabhi nahi.
3. Vercel dono projects (`mugtee-ai-studio-6k87`, `mugtee-ai-studio`)
   → Environment Variables → us model ka env naam (`.env.example`
   mein sab likhe hain), **Sensitive**, Production + Preview.
4. `PAID_ANIMATION_API_ENABLED=1` lagao, redeploy karo.
5. Director render mein model chuno: `{ "model": "kling" }`, ya
   default pakka karo `MUGTEE_DEFAULT_VIDEO_MODEL=kling`.
6. Ek Creator test scene, frame QC, credit katauti verify karo.

## Jaanch

- `GET /api/director/models` — har model ka naam/kind/status
  (`configured` / `key-nahi`), secret kabhi nahi.
- `GET /api/health` — `checks.models` mein kitne taiyaar hain.

## Credit hisaab (badla nahi)

Free = 1 storyboard-motion (35 credit). Creator ₹499 = 400 credit:
1 animation (270) + 3 storyboard-motion, ya 11 storyboard-motion.
Studio ₹1,499 = 1,200 credit: 3 animation + 11 storyboard-motion,
ya 34 storyboard-motion. Premium model (Seedance/Veo Standard)
₹499 mein ghata dega — woh sirf credit/top-up se chalega, plan
mein free kabhi nahi.
