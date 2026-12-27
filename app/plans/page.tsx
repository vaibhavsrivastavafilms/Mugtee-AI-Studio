'use client'
import { useState } from 'react'
import MugteeNav from '@/components/mugtee-nav'
import { PLANS } from '@/lib/mugtee-studio/pipeline'
export default function PlansPage() {
  const [msg, setMsg] = useState('')
  async function buy(id: string) {
    setMsg('Payment shuru ho raha hai…')
    try {
      const r = await fetch('/api/billing/razorpay', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ planId: id }) })
      const d = await r.json().catch(() => ({}))
      setMsg(r.ok
        ? `Order ban gaya: ${d.orderId}. UPI payment khul raha hai…`
        : (d.error || 'Payment abhi nahi ho paya. Paisa kata nahi hai, thodi der baad dobara try karo.'))
    } catch {
      setMsg('Net ki dikkat hai, payment shuru nahi hua. Paisa kata nahi hai. Dobara try karo.')
    }
  }
  return (
    <main style={{ background: '#0a0a0a', color: '#f5f0e1', minHeight: '100vh', fontFamily: 'system-ui' }}><MugteeNav /><div style={{ padding: 20 }}>
      <h1 style={{ color: '#d4af37', textAlign: 'center' }}>Mugtee Plans</h1>
      <p style={{ textAlign: 'center' }}>Pehla video free. Credits rollover hote hain, barbaad nahi.</p>
      <div style={{ maxWidth: 820, margin: '16px auto', background: '#121212', border: '1px solid #3a3220', borderRadius: 16, padding: 18, lineHeight: 1.7 }}>
        <b style={{ color: '#d4af37' }}>Har video ka matlab, saaf shabdon mein:</b>
        <ul style={{ margin: '8px 0 0', paddingLeft: 20 }}>
          <li><b>Samay:</b> 8, 16, 24 ya 32 second — Director mein chuno.</li>
          <li><b>Format:</b> Vertical 9:16 (720×1280, Shorts/Reel) ya Landscape 16:9 (1280×720, YouTube).</li>
          <li><b>Animation video (270 credit):</b> Wan (Hugging Face) se character asal mein move karta hai.</li>
          <li><b>Storyboard-motion video (35 credit):</b> storyboard tasveeron par zoom/pan, caption, Hindi awaaz aur music.</li>
          <li><b>Awaaz:</b> Open-source free (VoiceStudio / Kokoro / Piper, apna server + key bhi chalega), ya ElevenLabs (server key ya apni API key se).</li>
        </ul>
      </div>
      {msg && <p style={{ textAlign: 'center', color: '#d4af37' }}>{msg}</p>}
      <div style={{ display: 'grid', gap: 16, maxWidth: 1000, margin: '20px auto', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))' }}>
        {PLANS.map(p => (
          <section key={p.id} style={{ background: '#141414', border: '1px solid #d4af37', borderRadius: 16, padding: 20 }}>
            <h2>{p.name}</h2><div style={{ fontSize: 36, fontWeight: 900 }}>₹{p.price}<small style={{ fontSize: 14 }}>/mahina</small></div>
            <p>{p.tagline}</p>
            <div style={{ background: '#d4af37', color: '#111', borderRadius: 12, padding: 14, margin: '12px 0' }}>
              <div style={{ fontSize: 24, fontWeight: 900 }}>{p.total}</div>
              <div style={{ fontWeight: 800 }}>{p.mix}</div>
              <div style={{ fontSize: 14 }}>{p.alt}</div>
            </div>
            <ul>{p.features.map(f => <li key={f}>{f}</li>)}</ul>
            {p.price > 0
              ? <button onClick={() => buy(p.id)} style={{ background: '#d4af37', color: '#111', border: 0, borderRadius: 12, padding: 14, width: '100%', fontWeight: 800 }}>UPI se lo</button>
              : <a href="/director" style={{ color: '#d4af37', fontWeight: 800 }}>Free shuru karo →</a>}
          </section>))}
      </div>
      <p style={{ textAlign: 'center', color: '#cfc8b4', maxWidth: 820, margin: '8px auto 32px', lineHeight: 1.6 }}>
        Hisaab saaf hai: 1 video matlab lagbhag 35 second ka ek video. Animation video = 270 credit,
        storyboard-motion video = 35 credit. Creator aur Studio mein bache hue credit agle mahine rollover hote hain.
        Free plan mein kul 1 video milta hai — Wan quota ho to animation, quota na ho to storyboard-motion, watermark ke saath.
      </p>
    </div></main>
  )
}
