# Mugtee Documentary — lamba video style

Vaibhav, 28 Dec 2026: "Implement it for long videos documenting style in mugtee."

## Kya hai

Director mein naya mode: **🎥 Documentary · lamba**. Ek line topic do,
Mugtee poori documentary ka plan banata hai:

- **Samay:** 2 / 5 / 8 / 11 minute (default 11 minute — Vaibhav ka long lock)
- **Format:** hamesha Landscape 16:9 (1280×720), vertical band
- **Chapter:** 3–6 chapter — Shuruaat (sawal), Peeche ki kahani, Asal
  kahani, Sangharsh, Mod (badlaav), Aaj aur ant
- **Scene:** har scene 10 second, Hindi narration line ke saath
  (11 minute = 66 scene, 6 chapter)
- **Visual:** host (locked character) sirf pehle/aakhri scene mein;
  beech mein documentary B-roll — map, timeline, chart, archival,
  aerial, location, document. B-roll prompt QC alag hai
  (`qcBrollPrompt`): character zabardasti nahi, log door-chhote,
  no text/logo, padhne layak shabd nahi.
- **Research checklist:** har chapter ke saath + global checklist.
  Narration kahani ka dhaancha hai — tareekh, number, naam invent
  nahi hote; verify karke bharne hain. Description mein source link
  aur AI disclosure pakka.

## Render kaise hota hai

Lamba video ek request mein nahi banta. **Chapter-wise render:**
chapter chuno, uska MP4 banao (11 minute wali film ka ek chapter
lagbhag 11 scene — free beta ki roz wali scene seema ke andar),
phir agla chapter, ant mein chapter jodo.

Credit hisaab wahi purana, saaf dikhta hai:
35 second storyboard-motion = 35 credit, animation = 270 credit.
Isliye 11 minute documentary storyboard-motion = 660 credit,
animation = 5,092 credit. Documentary ke liye storyboard-motion
sahi raasta hai; animation chapter-wise bhi ho sakta hai par mehnga.

## Files

- `lib/mugtee-studio/documentary.ts` — generator, chapter, credit
- `lib/mugtee-studio/prompt-qc.ts` — `qcBrollPrompt`
- `lib/mugtee-studio/script-engine.ts` — mode delegation
- `app/api/director/plan/route.ts` — mode/duration/aspect server lock
- `app/director/page.tsx` — tab, minute option, chapter selector,
  research checklist, script download, chapter render
- `components/home/mix-home-page.tsx` — home template card

Home se seedha: `/director?mode=documentary`

## Deploy

Branch `documentary-long-style` par hai. Vaibhav ka niyam: sab kaam
hone ke baad ek saath deploy. Vercel free deploy seema bhi lagi thi,
isliye live daava deploy + live test ke baad hi hoga.
