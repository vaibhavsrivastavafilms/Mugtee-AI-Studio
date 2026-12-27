# Mugtee API Animation Plan — 27 Dec 2026

Vaibhav ka faisla: MITO jaisa API model use karo.
Free storyboard-motion, ₹499 credit animation.
**Paisa bina Vaibhav ke exact OK nahi lagega.**

## Plan

| Plan | Daam | Credit | Video |
|---|---|---|---|
| Free | ₹0 | 35 | Kul 1 storyboard-motion, animation 0 |
| Creator | ₹499/mahina | 400 | Kul 4: 1 animation (270) + 3 storyboard-motion (35×3), ya sirf storyboard-motion kul 11 |
| Studio | ₹1,499/mahina | 1,200 | Kul 14: 3 animation + 11 storyboard-motion, ya sirf storyboard-motion kul 34 |

1 video = lagbhag 35 second. Animation na bane to sirf 35 credit
katega, 235 credit farak wapas — jhootha animated nahi bolenge.

## Code mein kya hai

- `lib/mugtee-studio/render-plan.ts` — mode/credit ka ek hi hisaab.
  Free par animation maango to storyboard-motion par downgrade.
- `lib/mugtee-studio/entitlement.server.ts` — server asal login
  profile ka plan check karta hai. Client `planName` bhejkar paid
  animation nahi le sakta. Guest/free/trial = storyboard-motion.
- `lib/mugtee-studio/animated-render.server.ts` — paid animation API
  adapter. **Default band hai.** Enable flag + secure key dono ho
  tabhi call hoga, warna free Wan quota try hoga, paisa zero.
- Director page par Storyboard-motion / Animation toggle, credit
  pehle reserve, fail/animation-na-bane par refund.
- Headers: `X-Mugtee-Render-Mode`, `X-Mugtee-Credit-Cost`,
  `X-Mugtee-Provider`, `X-Mugtee-Paid-Api-Used`, `X-Mugtee-Plan`.
- Health: `checks.renderPlan` — secret kabhi nahi dikhta.

HappyWan hardcode nahi kiya gaya (Vaibhav: abhi sirf evaluate).
Provider jo bhi chuna jaye, adapter wahi generic raasta lega:
`POST {prompt, imageBase64, durationSec, aspect, characterLock}`
→ `{videoBase64}` ya `{videoUrl}`, `Authorization: Bearer <key>`.

## Key secure route se kaise lagegi (jab Vaibhav OK de)

1. Provider chuno aur exact kharcha pehle batao, Vaibhav ka OK lo.
2. Key provider dashboard se banao — chat mein kabhi mat bhejo.
3. Vercel → dono projects (`mugtee-ai-studio-6k87`, `mugtee-ai-studio`)
   → Environment Variables → `ANIMATION_API_URL` aur
   `ANIMATION_API_KEY` **Sensitive**, Production + Preview.
   `NEXT_PUBLIC_` kabhi nahi.
4. `PAID_ANIMATION_API_ENABLED=1` tabhi lagao jab credit ledger
   (server-side katauti + refund) live test ho jaye.
5. Redeploy, phir ek Creator test user se 1 animation video,
   frame QC, credit katauti aur refund dono verify karo.

Tab tak `PAID_ANIMATION_API_ENABLED=0` rahega aur animation free
Wan quota se try hoga; quota khatm ho to storyboard-motion fallback.
