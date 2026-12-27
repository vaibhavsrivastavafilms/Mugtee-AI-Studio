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

HappyWan pehle sirf evaluate tha; 28 Dec 2026 Vaibhav ne kaha
"Kar do link" — ab `lib/mugtee-studio/happywan.server.ts` adapter
juda hai, par default band hai (neeche HappyWan wala hissa dekho).
Generic adapter ka contract wahi hai:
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

## Wan API link — 28 Dec 2026 (Vaibhav: "Wan acha hai link karo")

Director animation ab Wan native (Alibaba DashScope) se juda hai:
`lib/mugtee-studio/animated-render.server.ts` storyboard tasveer ko
first frame banakar `generateWanSceneVideo` chalata hai. Chalu karne
ke liye Vercel dono projects mein Sensitive env, Production+Preview:

- `WAN_API_KEY` — DashScope key, secure route se, chat mein kabhi nahi
- `PAID_ANIMATION_API_ENABLED=1` — sirf key lagne ke baad
- `WAN_VIDEO_MODEL=wan2.2-i2v-flash` — sasta model pakka karne ke liye
  (khaali chhoda to entitled model khud chunega, mehenga pad sakta hai)

Kharcha (Model Studio international list, 28 Dec 2026 check):
wan2.2-i2v-flash 720p $0.036/sec — 5 sec scene ~$0.18 (~₹17),
35 sec video (7 scene) ~$1.26 (~₹117). 480p $0.015/sec par
35 sec ~$0.53 (~₹49), par Director abhi 720x1280 maangta hai.
₹499 Creator mein 1 animation video (270 credit) is kharche par
bhi ghata nahi, par pehla paid test Vaibhav ke exact kharcha OK
ke baad hi hoga. Key na ho / fail ho to storyboard-motion fallback
aur credit farak wapas — jhootha animated nahi.

## HappyWan link — 28 Dec 2026 (Vaibhav: "Kar do link")

Director animation ab HappyWan se bhi juda hai:
`lib/mugtee-studio/happywan.server.ts`. Storyboard tasveer first
frame banti hai, character lock prompt saath jaata hai. Fail ho to
storyboard-motion fallback aur credit farak (270-35) wapas —
jhootha animated nahi.

**Default band hai, paisa zero.** Chalu karne ke liye Vercel dono
projects (`mugtee-ai-studio-6k87`, `mugtee-ai-studio`) mein
Sensitive env, Production+Preview:

- `ANIMATION_PROVIDER=happywan`
- `HAPPYWAN_API_KEY` — official HappyWan account se, secure route
  se, chat mein kabhi nahi
- `HAPPYWAN_API_URL` — official dashboard/docs se verified
  endpoint, sirf HTTPS. Code mein hardcode nahi hai, taaki
  lookalike site par key/paisa na jaye
- `HAPPYWAN_MODEL` — khaali chhod sakte ho
- `PAID_ANIMATION_API_ENABLED=1` — sabse aakhir mein, key lagne
  aur exact kharcha OK ke baad hi

Kharcha (27 Dec 2026 official site check): Standard $12/mahina
(~₹1,114), 880 credit/mahina, ek 5-sec 720p video ~30 credit
(~₹38), 35-sec video (7 scene) ~210 credit — mahine mein ~4 aise
video. Isliye ₹499 Creator mein animation credit-gated hi rahega
(270 credit/video), free kabhi nahi. Paid membership bina API
nahi chalega; membership khareedna aur pehla paid test Vaibhav ke
exact kharcha OK ke baad hi hoga.

Health mein haalat dikhegi: `paid-animation-api-band-happywan-chuna`
(band), `...-key-nahi-happywan` (key/URL baaki),
`...-configured-happywan` (chalu) — secret kabhi nahi dikhta.
