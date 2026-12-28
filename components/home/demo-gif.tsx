// Demo GIF — side mein hamesha chalta hai, 5 steps khud samjhata hai
// (Vaibhav, 28 Dec 2026): minimalist, self explanatory, mobile par
// prompt ke neeche saaf dikhta hai. Final GIF Vaibhav ne 20:19 IST pakka
// kiya: full-body locked Mugtee top to bottom, apni desk wale environment mein.
export default function DemoGif() {
  return (
    <aside aria-label="Mugtee 5 step demo" className="mugtee-demo-gif">
      <style>{`
        .mugtee-hero-grid{display:grid;grid-template-columns:minmax(0,1fr) 280px;gap:28px;align-items:start}
        .mugtee-demo-gif{position:sticky;top:88px}
        .mugtee-demo-gif img{width:100%;height:auto;display:block;border-radius:18px}
        @media (max-width:900px){
          .mugtee-hero-grid{grid-template-columns:minmax(0,1fr)}
          .mugtee-demo-gif{position:static;max-width:260px;margin:8px auto 0}
        }
      `}</style>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/api/demo-gif"
        alt="Mugtee 5 step: 1 Idea likho, 2 Type chuno, 3 Storyboard dekho, 4 Credit pakka karo, 5 Video haath mein"
        width={240}
        height={427}
        loading="eager"
      />
      <p style={{ color: '#9a937e', fontSize: 13, textAlign: 'center', margin: '10px 0 0' }}>
        Bas 5 step — video haath mein
      </p>
    </aside>
  )
}
