'use client'
import { useState } from 'react'
import MugteeNav from '@/components/mugtee-nav'

const gold = '#d4af37'
const card: React.CSSProperties = { background: '#141414', border: '1px solid #2a2a2a', borderRadius: 16, padding: 20 }
const modes = [
  { name: 'Director', desc: 'Ek line bolo, Mugtee script, scene aur storyboard banaye. Canvas par har scene dikhe, ek scene redo ho.', href: '/director' },
  { name: 'Character Lock', desc: 'Har video mein wahi chehra, wahi kapde, har frame. Character badla to video reject — ye Mugtee ka sabse bada vaada hai.', href: '/director' },
  { name: 'Series Mode', desc: '7 din ka channel plan. Roz ek video taiyaar, channel rukega nahi.', href: '/director' },
  { name: 'Ad Mode', desc: 'Product photo do, 15 second ka ad taiyaar — bolne wala, camera style, sab saath.', href: '/director' },
  { name: 'Trend Mode', desc: 'Trend topic pakdo, ready script ke saath. Jo chal raha hai wahi banao.', href: '/director' },
  { name: 'Highlight Maker', desc: 'Lamba video do, best hisse jodkar 30-60 second ka vertical Short/Reel.', href: '/highlight' },
]
const steps = ['Ek line likho', 'Rapid Brief bharo', 'Script + scene taiyaar', 'Storyboard + Character Lock', 'Animation + awaaz + caption', 'MP4 download, post karo']
const gallery = ['DevpushP — Geeta Gyan', 'Pui Pui Rhymes — baccho ke gaane', 'KhabarCanvas — khabar reel', 'Mugtee AI — host video', 'Fannu Ki Duniya — jungle kahani', 'Sixty & Smart — bado ke liye seekh']

export default function MixHomePage() {
  const [idea, setIdea] = useState('')
  const [listening, setListening] = useState(false)
  const [micMsg, setMicMsg] = useState('')
  function mic() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) { setMicMsg('Is browser mein mic nahi chalega. Idea type kar do.'); return }
    const rec = new SR(); rec.lang = 'hi-IN'; rec.interimResults = false
    setListening(true); setMicMsg('Sun raha hoon… bolo kya banana hai.')
    rec.onresult = (e: any) => { setIdea(e.results[0][0].transcript); setMicMsg('') }
    rec.onerror = () => { setListening(false); setMicMsg('Awaaz saaf nahi aayi. Dobara mic dabao ya type kar do.') }
    rec.onend = () => setListening(false)
    rec.start()
  }
  return (
    <main style={{ background: '#0a0a0a', color: '#f5f0e1', minHeight: '100vh', fontFamily: 'system-ui' }}>
      <MugteeNav />
      <section style={{ maxWidth: 960, margin: '0 auto', padding: '48px 20px 24px', textAlign: 'center' }}>
        <p style={{ color: gold, fontWeight: 800, letterSpacing: 2 }}>BHARAT KE CREATOR KE LIYE</p>
        <h1 style={{ fontSize: 'clamp(34px,7vw,64px)', lineHeight: 1.05, margin: '12px 0' }}>Ek line, poori film taiyaar.</h1>
        <p style={{ fontSize: 18, color: '#cfc8b4', maxWidth: 640, margin: '0 auto' }}>
          Mugtee video nahi, channel banata hai. Script, storyboard, animation, awaaz, caption — sab ek jagah, Hindi/Hinglish mein.
        </p>
        <form action="/director" style={{ display: 'flex', gap: 10, maxWidth: 680, margin: '28px auto 10px', flexWrap: 'wrap' }}>
          <input value={idea} onChange={e => setIdea(e.target.value)} placeholder="Jaise: Krishna Geeta Gyan 10 second" aria-label="Video ka idea"
            style={{ flex: '1 1 260px', background: '#141414', color: '#fff', border: `1px solid ${gold}`, borderRadius: 14, padding: 16, fontSize: 16 }} />
          <button type="button" onClick={mic} aria-label="Bolkar idea batao"
            style={{ background: listening ? '#b91c1c' : '#222', color: '#fff', border: `1px solid ${gold}`, borderRadius: 14, padding: '16px 18px', fontWeight: 900, fontSize: 16 }}>
            {listening ? 'Sun raha…' : '🎤 Bolkar batao'}
          </button>
          <button style={{ background: gold, color: '#111', border: 0, borderRadius: 14, padding: '16px 22px', fontWeight: 900, fontSize: 16 }}>Pehla video free banao</button>
        </form>
        {micMsg && <p style={{ color: gold, fontSize: 14 }}>{micMsg}</p>}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginTop: 14 }}>
          {['Krishna Geeta Gyan 10 second','Baccho ka gaana Pui Pui','Meri dukaan ka 15 second ad','Khana banane ki reel','Motivation kahani Hindi mein'].map(c => (
            <button key={c} onClick={() => setIdea(c)} style={{ background: '#1e1e1e', color: '#f5f0e1', border: '1px solid #444', borderRadius: 999, padding: '10px 14px', fontWeight: 700 }}>{c}</button>
          ))}
        </div>
        <p style={{ color: '#9a937e', fontSize: 14 }}>Pehla 1 storyboard-motion video free · watermark ke saath · card nahi chahiye</p>
      </section>

      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 20px' }}>
        <h2 style={{ color: gold }}>Kaise banta hai</h2>
        <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))' }}>
          {steps.map((s, i) => (
            <div key={s} style={card}><div style={{ color: gold, fontWeight: 900, fontSize: 24 }}>{i + 1}</div><p style={{ margin: '6px 0 0' }}>{s}</p></div>
          ))}
        </div>
      </section>

      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 20px' }}>
        <h2 style={{ color: gold }}>Sab mode, ek Mugtee</h2>
        <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))' }}>
          {modes.map(m => (
            <article key={m.name} style={card}>
              <h3 style={{ marginTop: 0 }}>{m.name}</h3><p style={{ color: '#cfc8b4' }}>{m.desc}</p>
              <a href={m.href} style={{ color: gold, fontWeight: 800 }}>Shuru karo →</a>
            </article>
          ))}
        </div>
      </section>

      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 20px' }}>
        <h2 style={{ color: gold }}>Mugtee se bane channel</h2>
        <p style={{ color: '#cfc8b4' }}>100 channel, ek hi system. Ye gallery unhi asli channel ke video ke liye hai.</p>
        <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))' }}>
          {gallery.map(g => (
            <div key={g} style={{ ...card, aspectRatio: '9/12', display: 'flex', alignItems: 'flex-end', background: 'linear-gradient(160deg,#1c1a12,#141414)' }}>
              <strong>{g}</strong>
            </div>
          ))}
        </div>
      </section>

      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 20px 56px' }}>
        <h2 style={{ color: gold }}>Daam saaf hai</h2>
        <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))' }}>
          {[
            ['Free', '₹0', 'Kul 1 video: 1 storyboard-motion, animation 0, watermark ke saath'],
            ['Creator', '₹499/mahina', 'Kul 4 video/mahina: 1 animation + 3 storyboard-motion (sirf storyboard-motion lo to kul 11), bina watermark'],
            ['Studio', '₹1,499/mahina', 'Kul 14 video/mahina: 3 animation + 11 storyboard-motion (sirf storyboard-motion lo to kul 34), pehle number par render'],
          ].map(([n, p, d]) => (
            <div key={n} style={{ ...card, borderColor: n === 'Creator' ? gold : '#2a2a2a' }}>
              <h3 style={{ marginTop: 0 }}>{n}</h3>
              <div style={{ fontSize: 32, fontWeight: 900 }}>{p}</div><p style={{ color: '#cfc8b4' }}>{d}</p>
            </div>
          ))}
        </div>
        <p style={{ textAlign: 'center', marginTop: 24 }}><a href="/plans" style={{ color: gold, fontWeight: 900, fontSize: 18 }}>Poore plans dekho →</a></p>
      </section>
      <a href="/director" style={{ position: 'fixed', left: 16, right: 96, bottom: 16, zIndex: 80, background: '#d4af37', color: '#111', textAlign: 'center', padding: 16, borderRadius: 14, fontWeight: 900, fontSize: 17, textDecoration: 'none', boxShadow: '0 8px 30px rgba(0,0,0,.5)' }}>Pehla video free banao</a>
      <footer style={{ borderTop: '1px solid #2a2a2a', padding: 20, textAlign: 'center', color: '#9a937e' }}>Mugtee · mugtee.in · Ek line, poori film taiyaar</footer>
    </main>
  )
}
