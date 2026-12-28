'use client'
import { useEffect, useState } from 'react'
import MugteeNav from '@/components/mugtee-nav'
import { PLANS } from '@/lib/mugtee-studio/pipeline'
export default function PlansPage() {
  const [msg, setMsg] = useState('')
  const [coupon, setCoupon] = useState('')
  const [couponBusy, setCouponBusy] = useState(false)
  // Code wala system: hafte ka quota + referral (28 Dec 2026)
  const [quota, setQuota] = useState<any>(null)
  const [quotaBusy, setQuotaBusy] = useState(false)
  const [dostCode, setDostCode] = useState('')
  useEffect(() => {
    fetch('/api/billing/weekly-quota').then(r => r.ok ? r.json() : null).then(d => { if (d?.ok) setQuota(d) }).catch(() => {})
  }, [])
  async function claimQuota() {
    if (quotaBusy) return
    setQuotaBusy(true)
    try {
      const r = await fetch('/api/billing/weekly-quota', { method: 'POST' })
      const d = await r.json().catch(() => ({}))
      if (r.status === 401) { setMsg('Pehle login karo, phir hafte ka quota lo.'); window.location.href = '/login?next=/plans'; return }
      if (!r.ok || !d.ok) { setMsg(d.error || 'Quota nahi mila. Dobara try karo.'); return }
      addLocalCredits(Number(d.credits) || 0)
      setQuota((q: any) => q ? { ...q, claimed_this_week: true } : q)
      setMsg(`Ho gaya! Is hafte ke ${d.credits} quota credit mil gaye.`)
    } catch { setMsg('Net ki dikkat hai, quota nahi mila. Dobara try karo.') }
    finally { setQuotaBusy(false) }
  }
  async function useDostCode() {
    if (!dostCode.trim() || quotaBusy) return
    setQuotaBusy(true)
    try {
      const r = await fetch('/api/referral/claim', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: dostCode.trim() }) })
      const d = await r.json().catch(() => ({}))
      if (r.status === 401) { setMsg('Pehle login karo, phir dost ka code lagao.'); window.location.href = '/login?next=/plans'; return }
      if (d.claimed) {
        if (d.invitee_credits) addLocalCredits(Number(d.invitee_credits))
        setDostCode('')
        setMsg(`Ho gaya! Dost ke code se aapko ${d.invitee_credits || 0} extra credit mile, dost ko bhi ${d.referrer_credits || 0} mile.`)
      } else if (d.reason === 'already_attributed') setMsg('Is account par dost ka code pehle lag chuka hai — ek account ek hi baar.')
      else if (d.reason === 'self_referral') setMsg('Apna code khud par nahi chalega — dost ko bhejo, dono ko credit milega.')
      else setMsg('Ye code sahi nahi hai. Code jaanch kar dobara daalo.')
    } catch { setMsg('Net ki dikkat hai, code nahi laga. Dobara try karo.') }
    finally { setQuotaBusy(false) }
  }
  // Credit balance abhi browser mein rehta hai — coupon/payment se mile
  // credit yahin judte hain, server ledger mein asal record rehta hai.
  function addLocalCredits(n: number) {
    try {
      const cur = Number(localStorage.getItem('mugtee-credits'))
      localStorage.setItem('mugtee-credits', String((Number.isFinite(cur) && cur > 0 ? cur : 35) + n))
    } catch {}
  }
  async function redeemCoupon() {
    if (!coupon.trim() || couponBusy) return
    setCouponBusy(true); setMsg('Coupon jaanch ho rahi hai…')
    try {
      const r = await fetch('/api/billing/free-test-coupon', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: coupon.trim() }) })
      const d = await r.json().catch(() => ({}))
      if (r.status === 401) { setMsg('Pehle login karo, phir coupon lagao — credit sahi account mein milega.'); window.location.href = '/login?next=/plans'; return }
      if (!r.ok || !d.ok) { setMsg(d.error || 'Coupon nahi laga. Code jaanch kar dobara try karo.'); return }
      addLocalCredits(Number(d.credits) || 0)
      setCoupon('')
      setMsg(`Ho gaya! Free test ke ${d.credits} credit mil gaye. Director mein jaakar video banao — pehle storyboard dikhega, OK ke baad hi credit katega.`)
    } catch { setMsg('Net ki dikkat hai, coupon nahi laga. Dobara try karo.') }
    finally { setCouponBusy(false) }
  }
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
          if (v.ok && vd.activated && !vd.already) addLocalCredits(Number(vd.credits) || 0)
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
          <li><b>Format:</b> Vertical 9:16 (Shorts/Reel) ya Landscape 16:9 (YouTube) — dono ka credit barabar.</li>
          <li><b>Quality:</b> 360p (aadha credit), 720p (poora credit) ya 1080p (720 se dugna credit) — Director mein video banne se pehle poora credit hisaab dikhta hai. 1080p file asal 1080 size ki banti hai, safaai source tasveer par nirbhar hai.</li>
          <li><b>Animation video (35 second · 720p par 270 credit, chhota samay ya 360p par kam — 32 second par 247, 16 par 124, 8 par 62):</b> Wan (Hugging Face) se character asal mein move karta hai.</li>
          <li><b>Storyboard-motion video (35 second · 720p par 35 credit, chhota samay ya 360p par kam — 32 second par 32, 16 par 16, 8 par 8):</b> storyboard tasveeron par zoom/pan, caption, Hindi awaaz aur music.</li>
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
      <div style={{ maxWidth: 560, margin: '8px auto 24px', background: '#121212', border: '1px solid #3a3220', borderRadius: 16, padding: 18, textAlign: 'center' }}>
        <b style={{ color: '#d4af37' }}>Hafte ka quota + dost ko bulao, dono ko extra credit</b>
        {quota ? (<>
          <p style={{ color: '#cfc8b4', lineHeight: 1.6, margin: '8px 0 12px' }}>
            Har hafte <b>{quota.quota_credits} credit</b> quota milta hai. {quota.claimed_this_week
              ? <>Is hafte ka quota mil chuka hai — naya quota <b>{quota.reset_label}</b> ko milega.</>
              : <>Is hafte ka quota abhi baaki hai — naya quota {quota.reset_label} ko aayega.</>}
          </p>
          {!quota.claimed_this_week && (
            <button onClick={claimQuota} disabled={quotaBusy}
              style={{ background: '#d4af37', color: '#111', border: 0, borderRadius: 12, padding: '12px 20px', fontWeight: 800, opacity: quotaBusy ? 0.5 : 1 }}>
              {quotaBusy ? 'Jaanch ho rahi hai…' : `Is hafte ke ${quota.quota_credits} credit lo`}
            </button>
          )}
          {quota.referral?.code && (
            <p style={{ color: '#cfc8b4', lineHeight: 1.6, margin: '14px 0 4px' }}>
              Aapka code: <b style={{ color: '#d4af37', letterSpacing: 1 }}>{quota.referral.code}</b><br />
              Link: <span style={{ wordBreak: 'break-all' }}>{quota.referral.link}</span><br />
              Dost ye code use kare to <b>dono ko {quota.referral_bonus_credits} extra credit</b> milenge
              (ek hafte mein {quota.referral_weekly_cap} dost tak; is hafte {quota.referral_earned_this_week} dost se credit mila).
            </p>
          )}
        </>) : (
          <p style={{ color: '#cfc8b4', lineHeight: 1.6, margin: '8px 0 12px' }}>Login karke har hafte quota credit lo. Dost ko apna code bhejo — dost use kare to dono ko extra credit milega.</p>
        )}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginTop: 12 }}>
          <input value={dostCode} onChange={e => setDostCode(e.target.value)} placeholder="Dost ka code" autoCapitalize="characters"
            style={{ background: '#0a0a0a', color: '#f5f0e1', border: '1px solid #d4af37', borderRadius: 12, padding: '12px 14px', minWidth: 200, textTransform: 'uppercase' }} />
          <button onClick={useDostCode} disabled={quotaBusy || !dostCode.trim()}
            style={{ background: '#d4af37', color: '#111', border: 0, borderRadius: 12, padding: '12px 20px', fontWeight: 800, opacity: quotaBusy || !dostCode.trim() ? 0.5 : 1 }}>
            Code lagao
          </button>
        </div>
        <p style={{ color: '#8f8875', fontSize: 13, margin: '10px 0 0' }}>Ek account par dost ka code ek hi baar chalega, apna code khud par nahi chalega.</p>
      </div>
      <div style={{ maxWidth: 560, margin: '8px auto 24px', background: '#121212', border: '1px solid #3a3220', borderRadius: 16, padding: 18, textAlign: 'center' }}>
        <b style={{ color: '#d4af37' }}>Free test coupon mila hai?</b>
        <p style={{ color: '#cfc8b4', lineHeight: 1.6, margin: '8px 0 12px' }}>Login karke code yahan daalo — free test credit isi account mein jud jayega. Ek account par ek hi baar chalega.</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          <input value={coupon} onChange={e => setCoupon(e.target.value)} placeholder="Coupon code" autoCapitalize="characters"
            style={{ background: '#0a0a0a', color: '#f5f0e1', border: '1px solid #d4af37', borderRadius: 12, padding: '12px 14px', minWidth: 200, textTransform: 'uppercase' }} />
          <button onClick={redeemCoupon} disabled={couponBusy || !coupon.trim()}
            style={{ background: '#d4af37', color: '#111', border: 0, borderRadius: 12, padding: '12px 20px', fontWeight: 800, opacity: couponBusy || !coupon.trim() ? 0.5 : 1 }}>
            {couponBusy ? 'Jaanch ho rahi hai…' : 'Credit lo'}
          </button>
        </div>
      </div>
      <p style={{ textAlign: 'center', color: '#cfc8b4', maxWidth: 820, margin: '8px auto 32px', lineHeight: 1.6 }}>
        Hisaab saaf hai: 35 second · 720p par animation video = 270 credit, storyboard-motion video = 35 credit. Director mein bhi bilkul yahi hisaab dikhta hai.
        Chhota samay ya 360p quality chuno to credit kam, 1080p chuno to dugna lagega — Director mein hisaab video banne se pehle dikhta hai. Creator aur Studio mein bache hue credit rollover hote hain. Pack 30 din ka hai, auto-renew nahi hota — 30 din baad phir lena ho to khud lena hoga.
        Free plan mein kul 1 video milta hai — Wan quota ho to animation, quota na ho to storyboard-motion, watermark ke saath.
      </p>
      <p style={{ textAlign: 'center', color: '#d4af37', maxWidth: 820, margin: '8px auto 32px', lineHeight: 1.6, fontWeight: 700 }}>
        Credit wapas ka vaada: video fail ho, awaaz proper na aaye, ya video achha na lage — credit wapas mil jayega aur dobara video muft banega. Animation aadha bane to sirf bane hisse ka credit katega, baaki wapas.
      </p>
    </div></main>
  )
}
