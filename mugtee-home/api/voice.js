// Mugtee Studio awaaz — FREE route, koi key nahi, koi paisa nahi.
// Server se awaaz laakar dete hain taaki browser ki rukawat na aaye.
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Sirf POST chalega." });
    return;
  }
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }
  body = body || {};
  const text = String(body.text || "").trim().slice(0, 220);
  const lang = body.lang === "en" ? "en" : "hi";
  if (!text) {
    res.status(400).json({ error: "Bolne wala text likho pehle." });
    return;
  }
  const url =
    "https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=" +
    lang + "&q=" + encodeURIComponent(text);
  try {
    const r = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; MugteeStudio/1.0)" },
    });
    if (!r.ok) {
      res.status(502).json({ error: "Awaaz nahi bani, thodi der baad koshish karo.", status: r.status });
      return;
    }
    const buf = Buffer.from(await r.arrayBuffer());
    if (!buf.length) {
      res.status(502).json({ error: "Awaaz khaali aayi." });
      return;
    }
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "no-store");
    res.status(200).send(buf);
  } catch (e) {
    res.status(502).json({ error: "Awaaz se jud nahi paya." });
  }
};
