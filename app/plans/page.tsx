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
      if (r.status === 401) { setMsg('Pehle login karo, phir pack lo — credit sahi account mein milega.'); window.location.href = '/login?next=/plans'; return }
      if (!r.ok || !d.orderId) { setMsg(d.error || 'Payment abhi nahi ho paya. Paisa kata nahi hai, thodi der baad dobara try karo.'); return }
      const w = window as any
      if (!w.Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const sc = document.createElement('script')
          sc.src = 'https://checkout.razorpay.com/v1/checkout.js'
          sc.onload = () => resolve(); sc.onerror = () => reject(new Error('checkout load fail'))
          document.body.appendChild(sc)
        })
      }
      const rzp = new w.Razorpay({
        key: d.keyId,
        order_id: d.orderId,
        amount: d.amount,
        currency: 'INR',
        name: 'Mugtee',
        description: `${d.planName} pack — 30 din, auto-renew nahi`,
        prefill: { email: d.email || '' },
        theme: { color: '#d4af37' },
        handler: async (resp: any) => {
          setMsg('Payment mil gaya, jaanch ho rahi hai…')
          const v = await fetch('/api/billing/razorpay', {
            method: 'PUT', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId: resp.razorpay_order_id, paymentId: resp.razorpay_payment_id, signature: resp.razorpay_signature }),
          })
          const vd = await v.json().catch(() => ({}))
          setMsg(v.ok && vd.activated
            ? `Ho gaya! ${d.planName} pack chalu hai — ${vd.credits} credit mil gaye, 30 din ke liye. Auto-renew nahi hoga.`
            : (vd.error || 'Payment ki jaanch mein dikkat hai. Paisa kata hai to support ko payment id bhejo, plan chalu kar denge.'))
        },
        modal: { ondismiss: () => setMsg('Payment band kar diya, paisa kata nahi hai. Jab man kare tab lo.') },
      })
      rzp.on('payment.failed', () => setMsg('Payment fail ho gaya, plan chalu nahi hua. Paisa kata ho to bank se wapas aayega. Dobara try karo.'))
      rzp.open()
    } catch {
      setMsg('Net ki dikkat hai, payment shuru nahi hua. Paisa kata nahi hai. Dobara try karo.')
    }
  }
  return (
    <main style={{ background: '#0a0a0a', color: '#f5f0e1', minHeight: '100vh', fontFamily: 'system-ui' }}><MugteeNav /><div style={{ padding: 20 }}>
      <h1 style={{ color: '#d4af37', textAlign: 'center' }}>Mugtee Plans</h1>
      <p style={{ textAlign: 'center' }}>Pehla video free. Paid pack ek baar ka hai — <b>30 din, auto-renew nahi</b>. Credits rollover hote hain, barbaad nahi.</p>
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
            <h2>{p.name}</h2><div style={{ fontSize: 36, fontWeight: 900 }}>₹{p.price}<small style={{ fontSize: 14 }}>/30 din</small></div>
            <p>{p.tagline}</p>
            <div style={{ background: '#d4af37', color: '#111', borderRadius: 12, padding: 14, margin: '12px 0' }}>
              <div style={{ fontSize: 24, fontWeight: 900 }}>{p.total}</div>
              <div style={{ fontWeight: 800 }}>{p.mix}</div>
              <div style={{ fontSize: 14 }}>{p.alt}</div>
            </div>
            <ul>{p.features.map(f => <li key={f}>{f}</li>)}</ul>
            {p.price > 0
              ? <button onClick={() => buy(p.id)} style={{ background: '#d4af37', color: '#111', border: 0, borderRadius: 12, padding: 14, width: '100%', fontWeight: 800 }}>UPI / Card se lo</button>
              : <a href="/director" style={{ color: '#d4af37', fontWeight: 800 }}>Free shuru karo →</a>}
          </section>))}
      </div>
      <p style={{ textAlign: 'center', color: '#cfc8b4', maxWidth: 820, margin: '8px auto 32px', lineHeight: 1.6 }}>
        Hisaab saaf hai: 1 video matlab lagbhag 35 second ka ek video. Animation video = 270 credit,
        storyboard-motion video = 35 credit. Creator aur Studio mein bache hue credit rollover hote hain. Pack 30 din ka hai, auto-renew nahi hota — 30 din baad phir lena ho to khud lena hoga.
        Free plan mein kul 1 video milta hai — Wan quota ho to animation, quota na ho to storyboard-motion, watermark ke saath.
      </p>
      <p style={{ textAlign: 'center', color: '#d4af37', maxWidth: 820, margin: '8px auto 32px', lineHeight: 1.6, fontWeight: 700 }}>
        Credit wapas ka vaada: video fail ho, awaaz proper na aaye, ya video achha na lage — credit wapas mil jayega aur dobara video muft banega. Animation aadha bane to sirf bane hisse ka credit katega, baaki wapas.
      </p>
    </div></main>
  )
}
