'use client'
import { useState } from 'react'

type Msg = { from: 'user' | 'agent'; text: string }

const QUICK = [
  'Credit wapas chahiye',
  'Video kharab bana',
  'Awaaz proper nahi aayi',
  'Payment kiya, credit nahi aaye',
  'Kitna credit lagega?',
  'Plan ke daam batao',
]

export default function SupportPage() {
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      from: 'agent',
      text: 'Namaste, main Mugtee ka customer service agent hoon. Sawal ho ya shikayat, yahi likh dijiye — jawab turant milega, shikayat ka ticket ban kar team tak jayega.',
    },
  ])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [lang, setLang] = useState<'hi' | 'en'>('hi')

  async function send(value?: string) {
    const q = (value ?? text).trim()
    if (!q || busy) return
    setMsgs((m) => [...m, { from: 'user', text: q }])
    setText('')
    setBusy(true)
    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: q, lang }),
      })
      const data = await res.json().catch(() => null)
      const reply =
        data?.reply ||
        data?.error ||
        'Abhi jawab nahi aa paya. Thodi der mein phir try karo, ya Plans page par niyam saaf likhe hain.'
      const note =
        data?.ticketSaved && data?.needsHuman
          ? '\n\nTicket ban gaya hai aur founder ke paas gaya hai.'
          : data?.ticketSaved
            ? '\n\nTicket ban gaya hai.'
            : ''
      setMsgs((m) => [...m, { from: 'agent', text: reply + note }])
    } catch {
      setMsgs((m) => [
        ...m,
        { from: 'agent', text: 'Net ki dikkat lagti hai. Thodi der mein phir try karo.' },
      ])
    } finally {
      setBusy(false)
    }
  }

  return (
    <main style={{ minHeight: '100vh', background: '#0a0a0a', color: '#f5f0e1', fontFamily: 'system-ui', padding: '24px 16px 48px' }}>
      <div style={{ maxWidth: 680, margin: '0 auto', display: 'grid', gap: 16 }}>
        <header>
          <h1 style={{ color: '#d4af37', margin: '0 0 6px', fontSize: 28 }}>Madad — Customer Service</h1>
          <p style={{ margin: 0, color: '#cbbf9d', lineHeight: 1.5 }}>
            Sawal ka jawab turant, shikayat ka ticket turant. Credit wapas ke niyam agent jaanta hai.
            Paisa refund ka faisla sirf founder lete hain, woh baat agent un tak pahuncha deta hai.
          </p>
        </header>

        <div style={{ display: 'flex', gap: 8 }} role="group" aria-label="Language / Bhasha">
          {(['hi', 'en'] as const).map((l) => (
            <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
              style={{ background: lang === l ? '#d4af37' : '#1e1e1e', color: lang === l ? '#111' : '#f5f0e1', border: '1px solid #d4af37', borderRadius: 999, padding: '8px 16px', fontWeight: 800, cursor: 'pointer' }}>
              {l === 'hi' ? 'Hindi' : 'English'}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {QUICK.map((q) => (
            <button
              key={q}
              onClick={() => send(q)}
              disabled={busy}
              style={{ background: '#1e1e1e', color: '#f5f0e1', border: '1px solid #d4af37', borderRadius: 999, padding: '8px 14px', fontWeight: 700, cursor: 'pointer' }}
            >
              {q}
            </button>
          ))}
        </div>

        <section aria-label="Customer service baat-cheet" style={{ background: '#111', border: '1px solid #2a2a2a', borderRadius: 18, padding: 16, display: 'grid', gap: 10 }}>
          {msgs.map((m, i) => (
            <div
              key={i}
              style={{
                justifySelf: m.from === 'user' ? 'end' : 'start',
                background: m.from === 'user' ? '#d4af37' : '#1e1e1e',
                color: m.from === 'user' ? '#111' : '#f5f0e1',
                borderRadius: 14,
                padding: '10px 12px',
                maxWidth: '90%',
                lineHeight: 1.5,
                whiteSpace: 'pre-wrap',
              }}
            >
              {m.text}
            </div>
          ))}
          {busy && <div style={{ color: '#cbbf9d' }}>Agent jawab likh raha hai…</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
              placeholder="Apna sawal ya shikayat likho"
              aria-label="Sawal ya shikayat likho"
              style={{ flex: 1, minWidth: 0, background: '#1e1e1e', color: '#fff', border: '1px solid #333', borderRadius: 12, padding: 12, fontSize: 16 }}
            />
            <button
              onClick={() => send()}
              disabled={busy}
              style={{ background: '#d4af37', color: '#111', border: 0, borderRadius: 12, padding: '12px 18px', fontWeight: 900, cursor: 'pointer' }}
            >
              Bhejo
            </button>
          </div>
        </section>

        <p style={{ color: '#8a7f63', fontSize: 14, margin: 0 }}>
          Login karke likhoge to ticket aapke account se jud jayega. Bina login ke apna email
          message mein likh do taki team jawab de sake.
        </p>
      </div>
    </main>
  )
}
