# OpenAI Storyboard — character lock (2 Jan 2027)

Vaibhav order: FLUX character lock nahi rakh pa raha, OpenAI integrate karo.

## Route order (storyboard image)
1. STORYBOARD_IMAGE_API_URL bridge (env ho to)
2. **OpenAI** (`OPENAI_API_KEY` ho to) — reference image ho to
   `/v1/images/edits`, na ho to `/v1/images/generations`
3. Gemini (flag ho to), Pollinations, HF FLUX — purane free fallback

Model: `OPENAI_IMAGE_MODEL` (default `gpt-image-2.6-sunburst`),
quality `OPENAI_IMAGE_QUALITY` (default medium), size 1024x1536 / 1536x1024.
Band karna ho: `OPENAI_IMAGE_ENABLED=0`.

## Character reference lock
User ki upload character image ab har scene ki reference hai — wahi
chehra/outfit, naya scene. OpenAI fail ho to upload image hi storyboard
(purana behaviour), galat character kabhi nahi dikhega. Vision QC
(character-lock.server) waise hi chalega.

## Cost / credit hisaab
OpenAI token pricing (2 Jan 2027 check): image input $8/1M, output
$30/1M, text input $5/1M. Medium portrait ek scene anumaan lagbhag
$0.04–0.06 (Rs 3.5–5.5), reference ke saath thoda zyada.
8 scene storyboard anumaan Rs 30–45.
Creator Rs 499 = 400 credit (1 credit lagbhag Rs 1.25) — hisaab se
ek OpenAI scene lagbhag 4 credit banta hai.
Abhi storyboard par credit nahi kat raha (purana niyam, free beta
limit lagi hai). Credit katna ho to 4 credit/scene rate sujhaav hai —
Vaibhav OK par hi lagega, chup-chaap nahi.

## Deploy ke liye chahiye
Vercel dono project mein `OPENAI_API_KEY` env (Vaibhav khud daale,
key chat mein kabhi nahi). Key na ho to site purane free route par
chalti rahegi — kuch tootega nahi.
