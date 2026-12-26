// Mugtee Studio script — OpenRouter FREE model only.
// Key sirf server par (OPENROUTER_API_KEY env), graahak ko kabhi nahi dikhti.
const FREE_MODELS = [
  "google/gemma-4-26b-a4b-it:free",
  "nvidia/nemotron-3.5-lightning:free",
  "liquid/lfm-3-1.7b:free",
  "google/gemma-4-31b-it:free",
  "z-ai/glm-5.3:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "google/gemma-4-26b-a4b-it:free",
  "openrouter/free",
];

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Sirf POST chalega." });
    return;
  }
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) {
    res.status(503).json({ error: "AI abhi taiyaar nahi hai." });
    return;
  }
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }
  body = body || {};
  const idea = String(body.idea || "").trim().slice(0, 160);
  const dost = String(body.dost || "Mugtee").trim().slice(0, 40);
  const bhasha = ["Hindi", "English", "Hinglish"].includes(body.bhasha) ? body.bhasha : "Hindi";
  if (!idea) {
    res.status(400).json({ error: "Ek line likho pehle." });
    return;
  }

  const prompt =
    "Tum Mugtee Studio ke script writer ho. Ek line ke idea se 18 second ke vertical Short ki script aur storyboard banao.\n" +
    "Idea: " + idea + "\n" +
    "Bolne wala character: " + dost + " (locked character, har scene mein wahi)\n" +
    "Bhasha: " + bhasha + (bhasha === "Hindi" ? " (Roman Hindi, Devanagari bilkul nahi)" : bhasha === "Hinglish" ? " (Roman script)" : "") + "\n" +
    "Niyam: kul 6 scene, har scene 3 second. Pehli line hook ho, salaam nahi. Ek video ek sawaal, jawab aakhir mein. " +
    "Har scene mein bolne wali line chhoti ho (3 second mein boli ja sake) aur visual saaf ho: locked character asal jagah mein, real motion. " +
    "Jhootha daava, afwah ya pakki khabar ka jhootha daava mat karo. Aakhri scene mein CTA: comment MUGTEE.\n" +
    'Sirf JSON do, is shakal mein: {"title":"...","scenes":[{"line":"...","visual":"..."}, ...kul 6]}';

  let lastStatus = 0;
  let lastDetail = "";
  for (const model of FREE_MODELS) {
    try {
      const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://mugtee.in",
          "X-Title": "Mugtee Studio",
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.8,
          max_tokens: 900,
        }),
      });
      if (!r.ok) {
        lastStatus = r.status;
        try { const e = await r.json(); lastDetail = String((e && e.error && e.error.message) || "").slice(0, 160); } catch (x) {}
        continue;
      }
      const data = await r.json();
      const msg = data && data.choices && data.choices[0] && data.choices[0].message;
      const text = msg ? String(msg.content || "") : "";
      const match = text.match(/\{[\s\S]*\}/);
      if (!match) continue;
      let parsed;
      try { parsed = JSON.parse(match[0]); } catch (x) { continue; }
      const scenes = Array.isArray(parsed.scenes) ? parsed.scenes.slice(0, 6) : [];
      if (scenes.length < 3) continue;
      res.status(200).json({
        title: String(parsed.title || idea).slice(0, 120),
        scenes: scenes.map((sc) => ({
          line: String((sc && sc.line) || "").slice(0, 220),
          visual: String((sc && sc.visual) || "").slice(0, 220),
        })),
        model: String(data.model || model),
      });
      return;
    } catch (e) {
      lastDetail = String((e && e.message) || "").slice(0, 160);
    }
  }
  res.status(502).json({
    error: "AI se jawab nahi aaya, thodi der baad koshish karo.",
    status: lastStatus,
    detail: lastDetail,
  });
};
