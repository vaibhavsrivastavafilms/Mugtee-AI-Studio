'use client'
import { useState } from 'react'
import MugteeNav from '@/components/mugtee-nav'
export default function HighlightPage() {
  const [msg, setMsg] = useState('Apna video do, Mugtee best hisse chun kar 30-60 second ka vertical highlight bana dega.')
  const [busy, setBusy] = useState(false)
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMsg('Highlight ban raha hai… scene aur zor ki awaaz dhoondh raha hoon.')
    const r = await fetch('/api/highlight', { method: 'POST', body: new FormData(e.currentTarget) })
    setBusy(false)
    if (!r.ok) { setMsg((await r.json().catch(() => ({}))).error || 'Nahi bana, dobara try karo.'); return }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(await r.blob()); a.download = 'mugtee-highlight.mp4'; a.click()
    setMsg('Highlight taiyaar, download ho gaya. Free plan par mugtee.in watermark hai.')
  }
  const inp: React.CSSProperties = { width: '100%', background: '#0d0d0d', color: '#fff', border: '1px solid #333', borderRadius: 12, padding: 12, marginBottom: 10 }
  return (
    <main style={{ background: '#0a0a0a', color: '#f5f0e1', minHeight: '100vh', fontFamily: 'system-ui' }}><MugteeNav /><div style={{ padding: 20 }}>
      <div style={{ maxWidth: 560, margin: '0 auto', background: '#141414', border: '1px solid #2a2a2a', borderRadius: 16, padding: 20 }}>
        <h1 style={{ color: '#d4af37' }}>Highlight banao</h1><p>{msg}</p>
        <form onSubmit={submit}>
          <input style={inp} type="file" name="video" accept="video/*" required />
          <input style={inp} name="caption" placeholder="Caption likho (jaise: Sabse best moment)" />
          <select style={inp} name="plan"><option value="free">Free (watermark ke saath)</option><option value="paid">Paid (bina watermark)</option></select>
          <button disabled={busy} style={{ background: '#d4af37', color: '#111', border: 0, borderRadius: 12, padding: 16, width: '100%', fontWeight: 900, fontSize: 16 }}>
            {busy ? 'Ban raha hai…' : 'Highlight banao'}
          </button>
        </form>
      </div>
    </div></main>
  )
}
