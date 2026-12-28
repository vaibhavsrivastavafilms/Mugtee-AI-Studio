'use client'
import { useRef, useState } from 'react'

type Msg = { from: 'user' | 'mugtee'; text: string }
function reply(q: string): string {
  const s = q.toLowerCase()
  if (s.includes('free') || s.includes('paisa') || s.includes('daam') || s.includes('plan'))
    return 'Free mein kul 1 animation video milta hai (Wan quota; na bane to storyboard-motion). Creator ₹499 ke 30-din pack mein (auto-renew nahi) kul 4 video (1 animation + 3 storyboard-motion, sirf storyboard-motion lo to kul 11). Studio ₹1,499 ke 30-din pack mein kul 14 video (3 animation + 11 storyboard-motion, sirf storyboard-motion lo to kul 34). Plans page par sab saaf likha hai.'
  if (s.includes('highlight'))
    return 'Highlight ke liye upar Highlight dabao, apna lamba video do, Mugtee best hisse jodkar 30-60 second ka vertical video de dega.'
  if (s.includes('character') || s.includes('chehra') || s.includes('lock'))
    return 'Character Lock matlab har video mein wahi chehra, wahi kapde. Director mein character ek baar pakka karo, phir har scene mein wahi rahega.'
  if (s.includes('login') || s.includes('sign'))
    return 'Google se login karo, ek click mein ho jayega. Login ke baad aapke video aur credit surakshit rahenge.'
  if (s.includes('video') || s.includes('banao') || s.includes('banana'))
    return 'Bas ek line likho jaise "Krishna Geeta Gyan 10 second", phir bada sunehra button dabao. Mugtee script, scene aur storyboard bana dega.'
  if (s.includes('ad') || s.includes('product'))
    return 'Ad Mode mein product ki photo do, Mugtee 15 second ka ad bana dega.'
  if (s.includes('series') || s.includes('channel'))
    return 'Series Mode mein 7 din ka channel plan banta hai, roz ek video taiyaar. Channel rukega nahi.'
  return 'Main Mugtee hoon, aapka video director. Ek line mein batao kya banana hai, main raasta dikhata hoon. Video ke liye Director, highlight ke liye Highlight, daam ke liye Plans.'
}

export default function MugteeChatbot() {
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState<Msg[]>([{ from: 'mugtee', text: 'Namaste! Main Mugtee. Atak jao to yahi poochho, ya mic dabakar bolkar batao kya banana hai.' }])
  const [text, setText] = useState('')
  const [listening, setListening] = useState(false)
  const [lang, setLang] = useState<'hi' | 'en'>('hi')
  const recRef = useRef<any>(null)

  async function send(value?: string) {
    const q = (value ?? text).trim()
    if (!q) return
    setMsgs(m => [...m, { from: 'user', text: q }])
    setText('')
    // Customer service agent pehle; na chale to purana local jawab.
    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: q, lang }),
      })
      const data = await res.json().catch(() => null)
      if (data?.reply) {
        const note = data.ticketSaved && data.needsHuman ? '\n\nTicket ban gaya hai aur founder ke paas gaya hai.' : ''
        setMsgs(m => [...m, { from: 'mugtee', text: data.reply + note }])
        return
      }
      throw new Error('no_reply')
    } catch {
      setMsgs(m => [...m, { from: 'mugtee', text: reply(q) }])
    }
  }
  function mic() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) { setMsgs(m => [...m, { from: 'mugtee', text: 'Is browser mein bolkar likhna nahi chalta. Koi baat nahi, neeche type karke bhej do.' }]); return }
    const rec = new SR()
    rec.lang = lang === 'en' ? 'en-IN' : 'hi-IN'; rec.interimResults = false
    rec.onresult = (e: any) => { const said = e.results[0][0].transcript; setText(said); send(said) }
    rec.onend = () => setListening(false)
    rec.onerror = () => { setListening(false); setMsgs(m => [...m, { from: 'mugtee', text: 'Awaaz saaf nahi aayi. Dobara mic dabao ya type kar do.' }]) }
    recRef.current = rec; setListening(true); rec.start()
  }

  if (!open) return (
    <button onClick={() => setOpen(true)} aria-label="Mugtee se baat karo"
      style={{ position: 'fixed', right: 16, bottom: 'calc(16px + env(safe-area-inset-bottom))', zIndex: 90, background: '#d4af37', color: '#111', border: 0, borderRadius: 999, padding: '12px 18px', fontWeight: 900, fontSize: 15, boxShadow: '0 8px 30px rgba(0,0,0,.5)' }}>
      Mugtee se poochho
    </button>
  )
  return (
    <section aria-label="Mugtee chatbot" style={{ position: 'fixed', right: 12, bottom: 12, zIndex: 90, width: 'min(380px,calc(100vw - 24px))', background: '#111111', color: '#f5f0e1', border: '1px solid #d4af37', borderRadius: 18, overflow: 'hidden', boxShadow: '0 16px 50px rgba(0,0,0,.6)', fontFamily: 'system-ui' }}>
      <header style={{ background: '#0a0a0a', padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #2a2a2a' }}>
        <strong style={{ color: '#d4af37' }}>Mugtee guide · <a href="/support" style={{ color: '#f5f0e1' }}>Madad / complaint</a></strong>
        <span style={{ display: 'flex', gap: 6 }}>
          {(['hi', 'en'] as const).map((l) => (
            <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l} aria-label={l === 'hi' ? 'Hindi' : 'English'}
              style={{ background: lang === l ? '#d4af37' : '#222', color: lang === l ? '#111' : '#fff', border: 0, borderRadius: 8, padding: '8px 10px', fontWeight: 800, cursor: 'pointer' }}>
              {l === 'hi' ? 'Hindi' : 'English'}
            </button>
          ))}
          <button onClick={() => setOpen(false)} aria-label="Band karo" style={{ background: '#222', color: '#fff', border: 0, borderRadius: 8, padding: '8px 12px', fontWeight: 800 }}>Band</button>
        </span>
      </header>
      <div style={{ maxHeight: 320, overflowY: 'auto', padding: 14, display: 'grid', gap: 10 }}>
        {msgs.map((m, i) => (
          <div key={i} style={{ justifySelf: m.from === 'user' ? 'end' : 'start', background: m.from === 'user' ? '#d4af37' : '#1e1e1e', color: m.from === 'user' ? '#111' : '#f5f0e1', borderRadius: 14, padding: '10px 12px', maxWidth: '88%', lineHeight: 1.45 }}>{m.text}</div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, padding: 12, borderTop: '1px solid #2a2a2a', background: '#0a0a0a' }}>
        <button onClick={mic} aria-label="Bolkar batao" style={{ background: listening ? '#b91c1c' : '#222', color: '#fff', border: 0, borderRadius: 12, padding: '12px 14px', fontWeight: 900 }}>{listening ? 'Sun raha…' : 'Mic'}</button>
        <input value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} placeholder="Yaha likho ya mic dabao" aria-label="Sawaal likho"
          style={{ flex: 1, minWidth: 0, background: '#1e1e1e', color: '#fff', border: '1px solid #333', borderRadius: 12, padding: 12, fontSize: 16 }} />
        <button onClick={() => send()} style={{ background: '#d4af37', color: '#111', border: 0, borderRadius: 12, padding: '12px 16px', fontWeight: 900 }}>Bhejo</button>
      </div>
    </section>
  )
}
