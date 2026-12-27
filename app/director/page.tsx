'use client'
import { useEffect, useState } from 'react'
import { PLANS, toSrt, VIDEO_CREDIT_COST, type Mode, type Plan, type RenderMode } from '@/lib/mugtee-studio/pipeline'
const gold = '#d4af37'
export default function DirectorPage() {
  const [idea, setIdea] = useState('')
  const [mode, setMode] = useState<Mode>('video')
  const [aspect, setAspect] = useState<'9:16' | '16:9'>('9:16')
  const [charCustom, setCharCustom] = useState(false)
  const [char, setChar] = useState({ name: 'Mugtee', look: 'black-gold hooded robot, gold cat ears, funny', voice: 'Hindi, dost jaisi' })
  const [plan, setPlan] = useState<Plan | null>(null)
  const [credits, setCredits] = useState(500)
  const [progress, setProgress] = useState<number | null>(null)
  const [msg, setMsg] = useState('Namaste! Ek line mein idea likho, main poori film ka plan banata hoon.')
  const [videoUrl, setVideoUrl] = useState('')
  const [videoBlob, setVideoBlob] = useState<Blob | null>(null)
  // Render plan: Free = storyboard-motion (35 credit), Creator ₹499
  // = credit se animation (270 credit). Server asal plan check karta
  // hai — paid plan na ho to animation storyboard-motion banega aur
  // credit ka farak wapas milega.
  const [renderMode, setRenderMode] = useState<RenderMode>('storyboard-motion')
  useEffect(() => {
    const c = localStorage.getItem('mugtee-credits'); if (c) setCredits(+c)
    const p = localStorage.getItem('mugtee-plan'); if (p) setPlan(JSON.parse(p))
    const ch = localStorage.getItem('mugtee-character'); if (ch) setChar(JSON.parse(ch))
  }, [])
  async function make() {
    setMsg('Plan ban raha hai…')
    const r = await fetch('/api/director/plan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idea, mode, aspect, character: char, characterCustom: charCustom }) })
    const d = await r.json()
    if (!r.ok) { setMsg(d.error || 'Kuch gadbad hui.'); return }
    setPlan(d.plan); localStorage.setItem('mugtee-plan', JSON.stringify(d.plan))
    // Project persistence: login ho to server (Supabase projects) par
    // save, guest ho to browser mein — refresh par plan wapas milega.
    fetch('/api/director/project-save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: idea.slice(0, 120), prompt: idea, plan: d.plan }) })
      .then(r => r.json()).then(sv => { if (sv?.projectId) localStorage.setItem('mugtee-project-id', sv.projectId) }).catch(() => {})
    if (d.plan.character) { setChar(d.plan.character); setCharCustom(false); localStorage.setItem('mugtee-character', JSON.stringify(d.plan.character)) }
    setMsg(`Plan taiyaar: ${d.plan.scenes.length} scene, ${d.plan.totalSec} second, ${d.plan.credits} credits lagenge. OK ho to Generate dabao.`)
  }
  function generate() {
    if (!plan) return
    // Storyboard taiyaar karna free hai — credit sirf MP4 render par
    // ek baar katega (35 storyboard-motion / 270 animation).
    setProgress(0)
    const iv = setInterval(() => setProgress(p => {
      if (p === null || p >= 100) { clearInterval(iv); setMsg('Storyboard + script + captions taiyaar. Neeche se download karo. Video render queue mein hai.'); return 100 }
      return p + 10
    }), 400)
  }
  async function renderMp4() {
    if (!plan) return
    const cost = renderMode === 'animation' ? VIDEO_CREDIT_COST.animation : VIDEO_CREDIT_COST.storyboardMotion
    if (credits < cost) { setMsg(`Credits kam hain — is video ke ${cost} credit chahiye. Plan page se bada pack lo.`); return }
    const afterReserve = credits - cost
    setCredits(afterReserve); localStorage.setItem('mugtee-credits', String(afterReserve))
    // Job queue: har scene alag render (storyboard -> animate -> caption+voice),
    // phir assemble. Progress asli hai, timeout poori film ko nahi maarta.
    const clips: Blob[] = []
    let animated = 0
    let reason = ''
    try {
      for (let i = 0; i < plan.scenes.length; i++) {
        setMsg(`Scene ${i + 1}/${plan.scenes.length} ban raha hai — storyboard, animation, awaaz…`)
        setProgress(Math.round((i / plan.scenes.length) * 85))
        const r = await fetch('/api/director/render-scene', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ scene: plan.scenes[i], renderMode, aspect, character: char, totalSec: plan.totalSec }),
        })
        if (!r.ok) {
          const d = await r.json().catch(() => ({}))
          setCredits(credits); localStorage.setItem('mugtee-credits', String(credits))
          setMsg((d.error || 'Scene render fail hua.') + ' Credit wapas mil gaye.')
          return
        }
        if (r.headers.get('X-Mugtee-Animated') === 'yes') animated++
        else reason = decodeURIComponent(r.headers.get('X-Mugtee-Reason') || '')
        clips.push(await r.blob())
      }
      setMsg('Aakhri jod lag raha hai…'); setProgress(92)
      // Vercel payload seema 4.5MB: clips zyada bade hon to pehle
      // chhote samooh jodo, phir unhe jodo — 7-scene video isi par
      // 413 se fail hua tha (27 Dec raat).
      const assembleOnce = async (parts: Blob[]): Promise<Blob> => {
        const form = new FormData()
        parts.forEach((c, i) => form.append('clips', c, `scene-${i}.mp4`))
        const rr = await fetch('/api/director/assemble', { method: 'POST', body: form })
        if (!rr.ok) {
          const d = await rr.json().catch(() => ({} as any))
          throw new Error(d.error || (rr.status === 413 ? 'Video file bahut badi ho gayi thi.' : 'Jod fail hua.'))
        }
        return rr.blob()
      }
      const assembleAll = async (parts: Blob[]): Promise<Blob> => {
        const total = parts.reduce((a, c) => a + c.size, 0)
        if (parts.length === 1 || total < 3_800_000) return assembleOnce(parts)
        const groups: Blob[][] = []
        let cur: Blob[] = []; let curSize = 0
        for (const c of parts) {
          if (cur.length && curSize + c.size > 3_800_000) { groups.push(cur); cur = []; curSize = 0 }
          cur.push(c); curSize += c.size
        }
        if (cur.length) groups.push(cur)
        const joinedParts: Blob[] = []
        for (const g of groups) joinedParts.push(g.length === 1 ? g[0] : await assembleOnce(g))
        return assembleAll(joinedParts)
      }
      let blob: Blob
      try {
        blob = await assembleAll(clips)
      } catch (e: any) {
        setCredits(credits); localStorage.setItem('mugtee-credits', String(credits))
        setMsg((e?.message || 'Jod fail hua.') + ' Credit wapas mil gaye.'); return
      }
      if (!blob.size || !blob.type.includes('video')) { setCredits(credits); localStorage.setItem('mugtee-credits', String(credits)); setMsg('Video file khaali aayi. Credit wapas mil gaye, dobara try karo.'); return }
      const url = URL.createObjectURL(blob)
      setVideoBlob(blob); setVideoUrl(url)
      // iPhone Safari async auto-download rok deta hai, isliye neeche bada
      // download button + video preview dikhta hai. Desktop par auto bhi chalega.
      const a = document.createElement('a')
      a.href = url; a.download = 'mugtee-video.mp4'; document.body.appendChild(a); a.click(); a.remove()
      setProgress(100)
      if (renderMode === 'animation' && animated === 0) {
        // Animation nahi bana to sirf storyboard-motion ka credit kata,
        // farak (270-35=235) wapas.
        const refunded = afterReserve + (VIDEO_CREDIT_COST.animation - VIDEO_CREDIT_COST.storyboardMotion)
        setCredits(refunded); localStorage.setItem('mugtee-credits', String(refunded))
      }
      setMsg(animated > 0
        ? `MP4 taiyaar — ${animated}/${plan.scenes.length} scene animated (${cost} credit), download ho gaya.`
        : renderMode === 'animation'
          ? `MP4 taiyaar hai storyboard-motion mein, neeche se download karo. Animation nahi bana isliye sirf ${VIDEO_CREDIT_COST.storyboardMotion} credit kate, baaki wapas. Wajah: ${reason || 'animation quota/API band hai'}`
          : `MP4 taiyaar hai storyboard-motion mein (${cost} credit), neeche se download karo.`)
    } catch {
      setCredits(credits); localStorage.setItem('mugtee-credits', String(credits))
      setMsg('Render mein dikkat aayi. Credit wapas mil gaye, dobara try karo.')
    }
  }
  function download(name: string, text: string) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = name; a.click()
  }
  const box: React.CSSProperties = { background: '#141414', border: '1px solid #2a2a2a', borderRadius: 16, padding: 16 }
  const btn: React.CSSProperties = { background: gold, color: '#111', border: 0, borderRadius: 12, padding: '14px 18px', fontWeight: 800, width: '100%', fontSize: 16 }
  const inp: React.CSSProperties = { width: '100%', background: '#0d0d0d', color: '#fff', border: '1px solid #333', borderRadius: 12, padding: 12, marginBottom: 8 }
  return (
    <main style={{ background: '#0a0a0a', color: '#f5f0e1', minHeight: '100vh', padding: 16, fontFamily: 'system-ui' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: 1200, margin: '0 auto 16px' }}>
        <h1 style={{ color: gold, margin: 0 }}>Mugtee Director</h1>
        <div>{credits} credits · <a href="/plans" style={{ color: gold }}>Plan lo</a></div>
      </header>
      <div style={{ display: 'grid', gap: 16, maxWidth: 1200, margin: '0 auto', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))' }}>
        <section style={box}>
          <h2>Director se baat karo</h2><p>{msg}</p>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
            {(['video', 'series', 'ad', 'trend'] as Mode[]).map(m => (
              <button key={m} onClick={() => setMode(m)} style={{ padding: '8px 12px', borderRadius: 999, border: `1px solid ${gold}`, background: mode === m ? gold : 'transparent', color: mode === m ? '#111' : gold, fontWeight: 700 }}>
                {{ video: 'Video', series: 'Series 7 din', ad: 'Ad 15s', trend: 'Trend topic' }[m]}
              </button>))}
          </div>
          <textarea style={inp} rows={3} placeholder="Ek line mein idea… jaise: Dadi ke haath ki chai" value={idea} onChange={e => setIdea(e.target.value)} />
          <select style={inp} value={aspect} onChange={e => setAspect(e.target.value as '9:16' | '16:9')}>
            <option value="9:16">Vertical 9:16 (Shorts/Reel)</option><option value="16:9">Landscape 16:9 (YouTube)</option>
          </select>
          <h3>Character Lock</h3>
          <input style={inp} value={char.name} onChange={e => { setChar({ ...char, name: e.target.value }); setCharCustom(true) }} placeholder="Character naam" />
          <input style={inp} value={char.look} onChange={e => { setChar({ ...char, look: e.target.value }); setCharCustom(true) }} placeholder="Dikhna kaisa hai" />
          <input style={inp} value={char.voice} onChange={e => { setChar({ ...char, voice: e.target.value }); setCharCustom(true) }} placeholder="Awaaz" />
          <button style={btn} onClick={make}>Plan banao (free)</button>
          {plan && <button style={{ ...btn, marginTop: 8 }} onClick={generate}>Storyboard taiyaar karo (free) — render par {plan.credits} credits</button>}
          {progress !== null && <div style={{ marginTop: 12, background: '#222', borderRadius: 8 }}><div style={{ width: `${progress}%`, background: gold, height: 12, borderRadius: 8 }} /></div>}
        </section>
        <section style={box}>
          <h2>Canvas — Storyboard</h2>
          {!plan && <p>Idea likho, scene yahan dikhenge. Har scene mein wahi locked character rahega.</p>}
          {plan?.seriesDays && <ul>{plan.seriesDays.map(d => <li key={d}>{d}</li>)}</ul>}
          <div style={{ display: 'grid', gap: 10 }}>
            {plan?.scenes.map(s => (
              <article key={s.id} style={{ background: '#0d0d0d', border: '1px solid #2a2a2a', borderRadius: 12, padding: 12 }}>
                <b style={{ color: gold }}>Scene {s.id} · {s.title} · {s.durationSec}s</b>
                <p>🎙 {s.voiceLine}</p><p style={{ color: '#bbb' }}>{s.visual}</p>
                <button onClick={() => setPlan({ ...plan, scenes: plan.scenes.map(x => x.id === s.id ? { ...x, status: 'redo' } : x) })}>Is scene ko redo karo</button>
                {s.status === 'redo' && <span style={{ color: gold }}> redo queue mein</span>}
              </article>))}
          </div>
        </section>
      </div>
      {plan && (
        <section style={{ ...box, maxWidth: 1200, margin: '16px auto 0' }}>
          <h2>Timeline — {plan.totalSec} second</h2>
          <div style={{ display: 'flex', gap: 4 }}>{plan.scenes.map(s => <div key={s.id} style={{ flex: s.durationSec, background: gold, color: '#111', borderRadius: 6, padding: 6, fontSize: 12, fontWeight: 700 }}>{s.id}</div>)}</div>
          <p>{plan.caption}<br />{plan.hashtags.join(' ')}</p>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '8px 0' }}>
            <button onClick={() => setRenderMode('storyboard-motion')} style={{ padding: '10px 14px', borderRadius: 999, border: `1px solid ${gold}`, background: renderMode === 'storyboard-motion' ? gold : 'transparent', color: renderMode === 'storyboard-motion' ? '#111' : gold, fontWeight: 700 }}>
              Storyboard-motion · {VIDEO_CREDIT_COST.storyboardMotion} credit · Free
            </button>
            <button onClick={() => setRenderMode('animation')} style={{ padding: '10px 14px', borderRadius: 999, border: `1px solid ${gold}`, background: renderMode === 'animation' ? gold : 'transparent', color: renderMode === 'animation' ? '#111' : gold, fontWeight: 700 }}>
              Animation · {VIDEO_CREDIT_COST.animation} credit · Creator ₹499
            </button>
          </div>
          <p style={{ color: '#bbb', marginTop: 0 }}>
            Free plan mein storyboard-motion video banta hai. Animation Creator ₹499 plan ke credit se banta hai —
            animation na bane to sirf {VIDEO_CREDIT_COST.storyboardMotion} credit katega, baaki wapas.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button style={{ ...btn, width: 'auto' }} onClick={() => download('mugtee-plan.json', JSON.stringify(plan, null, 2))}>Plan download</button>
            <button style={{ ...btn, width: 'auto' }} onClick={() => download('captions.srt', toSrt(plan))}>Captions download</button>
            <button style={{ ...btn, width: 'auto' }} onClick={renderMp4}>MP4 video banao — {renderMode === 'animation' ? VIDEO_CREDIT_COST.animation : VIDEO_CREDIT_COST.storyboardMotion} credit</button>
          </div>
          {videoUrl && (
            <div style={{ marginTop: 16 }}>
              <video src={videoUrl} controls playsInline style={{ width: '100%', maxWidth: 360, borderRadius: 12, display: 'block' }} />
              <a href={videoUrl} download="mugtee-video.mp4" style={{ ...btn, display: 'block', textAlign: 'center', textDecoration: 'none', marginTop: 12, boxSizing: 'border-box' }}>
                Video download karo
              </a>
              <button style={{ ...btn, marginTop: 8, background: '#222', color: gold, border: `1px solid ${gold}` }} onClick={async () => {
                if (!videoBlob) return
                const file = new File([videoBlob], 'mugtee-video.mp4', { type: 'video/mp4' })
                if ((navigator as any).canShare?.({ files: [file] })) await (navigator as any).share({ files: [file], title: 'Mugtee video' }).catch(() => {})
                else setMsg('Share nahi khula. Upar wale download button ko dabao, ya video ko dabakar rakho aur Save Video chuno.')
              }}>Phone mein save / share karo</button>
              <p style={{ color: '#bbb' }}>iPhone par download na ho to video ko dabakar rakho, phir Save Video chuno.</p>
            </div>
          )}
        </section>)}
      <footer style={{ maxWidth: 1200, margin: '16px auto', color: '#999' }}>
        Plans: {PLANS.map(p => `${p.name} ₹${p.price}`).join(' · ')} — pehla video free.
      </footer>
    </main>
  )
}
