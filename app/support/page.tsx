'use client'
import { useEffect, useState } from 'react'

type Msg = { from: 'user' | 'agent'; text: string }
type Lang = 'hi' | 'en'

// Rectify (Vaibhav, 28 Dec 2026 21:43 IST): Hindi/English toggle
// sirf agent ke jawab ki bhasha nahi, poore page ki bhasha badlega —
// heading, quick sawal, placeholder, button, sab.
const T = {
  hi: {
    title: 'Madad — Customer Service',
    intro:
      'Sawal ka jawab turant, shikayat ka ticket turant. Credit wapas ke niyam agent jaanta hai. Paisa refund ka faisla sirf founder lete hain, woh baat agent un tak pahuncha deta hai.',
    greeting:
      'Namaste, main Mugtee ka customer service agent hoon. Sawal ho ya shikayat, yahi likh dijiye — jawab turant milega, shikayat ka ticket ban kar team tak jayega.',
    quick: [
      'Credit wapas chahiye',
      'Video kharab bana',
      'Awaaz proper nahi aayi',
      'Payment kiya, credit nahi aaye',
      'Kitna credit lagega?',
      'Plan ke daam batao',
    ],
    writing: 'Agent jawab likh raha hai…',
    placeholder: 'Apna sawal ya shikayat likho',
    send: 'Bhejo',
    footer:
      'Login karke likhoge to ticket aapke account se jud jayega. Bina login ke apna email message mein likh do taki team jawab de sake.',
    noReply: 'Abhi jawab nahi aa paya. Thodi der mein phir try karo, ya Plans page par niyam saaf likhe hain.',
    net: 'Net ki dikkat lagti hai. Thodi der mein phir try karo.',
    ticketHuman: '\n\nTicket ban gaya hai aur founder ke paas gaya hai.',
    ticket: '\n\nTicket ban gaya hai.',
    chatLabel: 'Customer service baat-cheet',
  },
  en: {
    title: 'Help — Customer Service',
    intro:
      'Instant answers to your questions, and an instant ticket for any complaint. The agent knows the credit-refund rules. Money refunds are decided only by the founder — the agent passes your case to them.',
    greeting:
      'Hello, I am the Mugtee customer service agent. Write your question or complaint here — you will get an instant reply, and a complaint becomes a ticket for the team.',
    quick: [
      'I want my credits back',
      'My video came out bad',
      'The voice was not proper',
      'I paid but credits did not arrive',
      'How many credits will it take?',
      'Tell me the plan prices',
    ],
    writing: 'The agent is writing a reply…',
    placeholder: 'Write your question or complaint',
    send: 'Send',
    footer:
      'If you write while logged in, the ticket is linked to your account. Without login, include your email in the message so the team can reply.',
    noReply: 'No reply came through just now. Please try again shortly, or see the rules clearly written on the Plans page.',
    net: 'Looks like a network problem. Please try again shortly.',
    ticketHuman: '\n\nA ticket has been created and sent to the founder.',
    ticket: '\n\nA ticket has been created.',
    chatLabel: 'Customer service conversation',
  },
} as const

export default function SupportPage() {
  const [lang, setLang] = useState<Lang>('hi')
  const t = T[lang]
  const [msgs, setMsgs] = useState<Msg[]>([{ from: 'agent', text: T.hi.greeting }])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  // Chuni bhasha yaad rahe — page dobara khule to wahi bhasha.
  useEffect(() => {
    const saved = localStorage.getItem('mugtee-support-lang')
    if (saved === 'en' || saved === 'hi') {
      setLang(saved)
      setMsgs((m) => (m.length === 1 ? [{ from: 'agent', text: T[saved].greeting }] : m))
    }
  }, [])

  function chooseLang(l: Lang) {
    setLang(l)
    localStorage.setItem('mugtee-support-lang', l)
    // Baat-cheet shuru nahi hui ho to swagat bhi nayi bhasha mein.
    setMsgs((m) => (m.length === 1 ? [{ from: 'agent', text: T[l].greeting }] : m))
  }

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
      const reply = data?.reply || data?.error || t.noReply
      const note = data?.ticketSaved && data?.needsHuman ? t.ticketHuman : data?.ticketSaved ? t.ticket : ''
      setMsgs((m) => [...m, { from: 'agent', text: reply + note }])
    } catch {
      setMsgs((m) => [...m, { from: 'agent', text: t.net }])
    } finally {
      setBusy(false)
    }
  }

  return (
    <main style={{ minHeight: '100vh', background: '#0a0a0a', color: '#f5f0e1', fontFamily: 'system-ui', padding: '24px 16px 48px' }}>
      <div style={{ maxWidth: 680, margin: '0 auto', display: 'grid', gap: 16 }}>
        <header>
          <h1 style={{ color: '#d4af37', margin: '0 0 6px', fontSize: 28 }}>{t.title}</h1>
          <p style={{ margin: 0, color: '#cbbf9d', lineHeight: 1.5 }}>{t.intro}</p>
        </header>

        <div style={{ display: 'flex', gap: 8 }} role="group" aria-label="Language / Bhasha">
          {(['hi', 'en'] as const).map((l) => (
            <button key={l} onClick={() => chooseLang(l)} aria-pressed={lang === l}
              style={{ background: lang === l ? '#d4af37' : '#1e1e1e', color: lang === l ? '#111' : '#f5f0e1', border: '1px solid #d4af37', borderRadius: 999, padding: '8px 16px', fontWeight: 800, cursor: 'pointer' }}>
              {l === 'hi' ? 'Hindi' : 'English'}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {t.quick.map((q) => (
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

        <section aria-label={t.chatLabel} style={{ background: '#111', border: '1px solid #2a2a2a', borderRadius: 18, padding: 16, display: 'grid', gap: 10 }}>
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
          {busy && <div style={{ color: '#cbbf9d' }}>{t.writing}</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
              placeholder={t.placeholder}
              aria-label={t.placeholder}
              style={{ flex: 1, minWidth: 0, background: '#1e1e1e', color: '#fff', border: '1px solid #333', borderRadius: 12, padding: 12, fontSize: 16 }}
            />
            <button
              onClick={() => send()}
              disabled={busy}
              style={{ background: '#d4af37', color: '#111', border: 0, borderRadius: 12, padding: '12px 18px', fontWeight: 900, cursor: 'pointer' }}
            >
              {t.send}
            </button>
          </div>
        </section>

        <p style={{ color: '#8a7f63', fontSize: 14, margin: 0 }}>{t.footer}</p>
      </div>
    </main>
  )
}
