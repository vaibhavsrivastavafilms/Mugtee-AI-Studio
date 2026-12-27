'use client'
// Mugtee Director — Mito jaisa studio layout, apne matte black-gold
// style mein (Vaibhav, 28 Dec 2026): upar prompt composer, usi mein
// format / duration / model / voice ke saaf option, neeche canvas
// storyboard aur timeline. Home se aaye option query se lag jate hain.
import { useEffect, useState } from 'react'
import MugteeNav from '@/components/mugtee-nav'
import { PLANS, toSrt, VIDEO_CREDIT_COST, type Mode, type Plan, type RenderMode } from '@/lib/mugtee-studio/pipeline'

const gold = '#d4af37'
const card: React.CSSProperties = { background: '#121212', border: '1px solid #262626', borderRadius: 18, padding: 18 }
const inp: React.CSSProperties = { width: '100%', boxSizing: 'border-box', background: '#0d0d0d', color: '#fff', border: '1px solid #333', borderRadius: 12, padding: 12, marginBottom: 8, fontFamily: 'inherit' }
const btn: React.CSSProperties = { background: gold, color: '#111', border: 0, borderRadius: 14, padding: '15px 20px', fontWeight: 900, fontSize: 16, cursor: 'pointer' }
const pill = (on: boolean): React.CSSProperties => ({
  padding: '9px 14px', borderRadius: 999, fontWeight: 800, fontSize: 13, cursor: 'pointer',
  border: `1px solid ${on ? gold : '#3a3a3a'}`, background: on ? gold : '#1a1a1a', color: on ? '#111' : '#f5f0e1',
})
const label: React.CSSProperties = { fontSize: 11, letterSpacing: 2, color: '#9a937e', fontWeight: 900, marginBottom: 8 }

type VoiceProvider = 'opensource' | 'elevenlabs'

export default function DirectorPage() {
  const [idea, setIdea] = useState('')
  const [mode, setMode] = useState<Mode>('video')
  const [aspect, setAspect] = useState<'9:16' | '16:9'>('9:16')
  const [duration, setDuration] = useState(32)
  const [voiceProvider, setVoiceProvider] = useState<VoiceProvider>('opensource')
  const [charCustom, setCharCustom] = useState(false)
  const [char, setChar] = useState({ name: 'Mugtee', look: 'black-gold hooded robot, gold cat ears, funny', voice: 'Hindi, dost jaisi' })
  const [plan, setPlan] = useState<Plan | null>(null)
  const [credits, setCredits] = useState(500)
  const [progress, setProgress] = useState<number | null>(null)
  const [msg, setMsg] = useState('Namaste! Ek line mein idea likho, format aur samay chuno, main poori film ka plan banata hoon.')
  const [videoUrl, setVideoUrl] = useState('')
  const [videoBlob, setVideoBlob] = useState<Blob | null>(null)
  const [renderMode, setRenderMode] = useState<RenderMode>('animation')
  // BYOK: key sirf is page ki memory mein rehti hai — localStorage,
  // server ya kahin save nahi hoti. Page band = key khatm.
  const [elevenKey, setElevenKey] = useState('')
  const [elevenVoiceId, setElevenVoiceId] = useState('')
  const [osUrl, setOsUrl] = useState('')
  const [osKey, setOsKey] = useState('')
  const [osVoice, setOsVoice] = useState('')

  useEffect(() => {
    const c = localStorage.getItem('mugtee-credits'); if (c) setCredits(+c)
    const p = localStorage.getItem('mugtee-plan'); if (p) setPlan(JSON.parse(p))
    const ch = localStorage.getItem('mugtee-character'); if (ch) setChar(JSON.parse(ch))
    // Home composer se aaye option yahan lag jayein.
    const q = new URLSearchParams(window.location.search)
    if (q.get('idea')) setIdea(q.get('idea')!)
    if (q.get('aspect') === '16:9') setAspect('16:9')
    const d = Number(q.get('duration')); if ([8, 16, 24, 32].includes(d)) setDuration(d)
    if (q.get('model') === 'storyboard-motion') setRenderMode('storyboard-motion')
    if (q.get('voice') === 'elevenlabs') setVoiceProvider('elevenlabs')
  }, [])

  async function make() {
    setMsg('Plan ban raha hai…')
    const r = await fetch('/api/director/plan', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idea, mode, aspect, durationSec: duration, character: char, characterCustom: charCustom }),
    })
    const d = await r.json()
    if (!r.ok) { setMsg(d.error || 'Kuch gadbad hui.'); return }
    setPlan(d.plan); localStorage.setItem('mugtee-plan', JSON.stringify(d.plan))
    fetch('/api/director/project-save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: idea.slice(0, 120), prompt: idea, plan: d.plan }) })
      .then(r => r.json()).then(sv => { if (sv?.projectId) localStorage.setItem('mugtee-project-id', sv.projectId) }).catch(() => {})
    if (d.plan.character) { setChar(d.plan.character); setCharCustom(false); localStorage.setItem('mugtee-character', JSON.stringify(d.plan.character)) }
    setMsg(`Plan taiyaar: ${d.plan.scenes.length} scene, ${d.plan.totalSec} second, ${aspect === '9:16' ? 'Vertical 9:16' : 'Landscape 16:9'}. OK ho to neeche MP4 banao.`)
  }

  async function renderMp4() {
    if (!plan) return
    const cost = renderMode === 'animation' ? VIDEO_CREDIT_COST.animation : VIDEO_CREDIT_COST.storyboardMotion
    if (credits < cost) { setMsg(`Credits kam hain — is video ke ${cost} credit chahiye. Plan page se bada pack lo.`); return }
    const afterReserve = credits - cost
    setCredits(afterReserve); localStorage.setItem('mugtee-credits', String(afterReserve))
    const clips: Blob[] = []
    let animated = 0
    let reason = ''
    let voiceRoute = ''
    try {
      for (let i = 0; i < plan.scenes.length; i++) {
        setMsg(`Scene ${i + 1}/${plan.scenes.length} ban raha hai — storyboard, ${renderMode === 'animation' ? 'animation' : 'motion'}, awaaz…`)
        setProgress(Math.round((i / plan.scenes.length) * 85))
        const r = await fetch('/api/director/render-scene', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            scene: plan.scenes[i], renderMode, aspect, character: char, totalSec: plan.totalSec, voiceProvider,
            voiceConfig: {
              elevenLabsApiKey: elevenKey.trim() || undefined,
              elevenLabsVoiceId: elevenVoiceId.trim() || undefined,
              openSourceUrl: osUrl.trim() || undefined,
              openSourceApiKey: osKey.trim() || undefined,
              openSourceVoice: osVoice.trim() || undefined,
            },
          }),
        })
        if (!r.ok) {
          const d = await r.json().catch(() => ({}))
          setCredits(credits); localStorage.setItem('mugtee-credits', String(credits))
          setMsg((d.error || 'Scene render fail hua.') + ' Credit wapas mil gaye.')
          return
        }
        if (r.headers.get('X-Mugtee-Animated') === 'yes') animated++
        else reason = decodeURIComponent(r.headers.get('X-Mugtee-Reason') || '')
        voiceRoute = r.headers.get('X-Mugtee-Voice-Route') || voiceRoute
        clips.push(await r.blob())
      }
      setMsg('Aakhri jod lag raha hai…'); setProgress(92)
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
      const a = document.createElement('a')
      a.href = url; a.download = 'mugtee-video.mp4'; document.body.appendChild(a); a.click(); a.remove()
      setProgress(100)
      if (renderMode === 'animation' && animated === 0) {
        const refunded = afterReserve + (VIDEO_CREDIT_COST.animation - VIDEO_CREDIT_COST.storyboardMotion)
        setCredits(refunded); localStorage.setItem('mugtee-credits', String(refunded))
      }
      const voiceNote = voiceRoute.startsWith('elevenlabs')
        ? ' Awaaz ElevenLabs ki hai.'
        : voiceRoute === 'opensource-user-server' ? ' Awaaz tumhare open-source server ki hai.'
        : voiceRoute === 'voicestudio' || voiceRoute === 'kokoro' || voiceRoute === 'piper'
          ? ` Awaaz open-source (${voiceRoute}) ki hai.`
          : ' Awaaz free Hindi wali lagi hai (chuna raasta nahi chala).'
      setMsg((animated > 0
        ? `MP4 taiyaar — ${animated}/${plan.scenes.length} scene animated (${cost} credit), download ho gaya.`
        : renderMode === 'animation'
          ? `MP4 taiyaar hai storyboard-motion mein, neeche se download karo. Animation nahi bana isliye sirf ${VIDEO_CREDIT_COST.storyboardMotion} credit kate, baaki wapas. Wajah: ${reason || 'animation quota/API band hai'}`
          : `MP4 taiyaar hai storyboard-motion mein (${cost} credit), neeche se download karo.`) + voiceNote)
    } catch {
      setCredits(credits); localStorage.setItem('mugtee-credits', String(credits))
      setMsg('Render mein dikkat aayi. Credit wapas mil gaye, dobara try karo.')
    }
  }

  function download(name: string, text: string) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = name; a.click()
  }

  const cost = renderMode === 'animation' ? VIDEO_CREDIT_COST.animation : VIDEO_CREDIT_COST.storyboardMotion

  return (
    <main style={{ background: '#0a0a0a', color: '#f5f0e1', minHeight: '100vh', fontFamily: 'system-ui' }}>
      <MugteeNav />
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '20px 16px 64px' }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
          <div>
            <h1 style={{ color: gold, margin: 0, fontSize: 28 }}>Mugtee Director</h1>
            <p style={{ color: '#9a937e', margin: '4px 0 0' }}>Ek line likho, option chuno, film taiyaar.</p>
          </div>
          <div style={{ ...card, padding: '10px 16px' }}>
            <b style={{ color: gold }}>{credits}</b> credits · <a href="/plans" style={{ color: gold, fontWeight: 800 }}>Plan lo</a>
          </div>
        </header>

        {/* COMPOSER */}
        <section style={{ ...card, borderColor: '#3a3220', boxShadow: '0 0 50px rgba(212,175,55,0.10)' }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
            {(['video', 'series', 'ad', 'trend'] as Mode[]).map(m => (
              <button key={m} onClick={() => setMode(m)} style={pill(mode === m)}>
                {{ video: '🎬 Video', series: '📺 Series 7 din', ad: '🛍️ Ad', trend: '🔥 Trend topic' }[m]}
              </button>))}
          </div>
          <textarea rows={3} placeholder="Ek line mein idea… jaise: Dadi ke haath ki chai, subah ki roshni mein"
            value={idea} onChange={e => setIdea(e.target.value)} aria-label="Video ka idea"
            style={{ width: '100%', boxSizing: 'border-box', background: '#0d0d0d', color: '#fff', border: '1px solid #333', borderRadius: 14, padding: 14, fontSize: 16, lineHeight: 1.5, resize: 'vertical', fontFamily: 'inherit' }} />

          <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', marginTop: 14 }}>
            <div>
              <div style={label}>FORMAT</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button style={pill(aspect === '9:16')} onClick={() => setAspect('9:16')}>📱 Vertical 9:16</button>
                <button style={pill(aspect === '16:9')} onClick={() => setAspect('16:9')}>🖥️ Landscape 16:9</button>
              </div>
              <p style={{ color: '#9a937e', fontSize: 12, margin: '8px 0 0' }}>{aspect === '9:16' ? '720×1280 · Shorts / Reel' : '1280×720 · YouTube video'}</p>
            </div>
            <div>
              <div style={label}>SAMAY (SECOND)</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {[8, 16, 24, 32].map(d => (
                  <button key={d} style={pill(duration === d)} onClick={() => setDuration(d)}>{d}s</button>
                ))}
              </div>
              <p style={{ color: '#9a937e', fontSize: 12, margin: '8px 0 0' }}>{duration} second = {duration / 4} scene</p>
            </div>
            <div>
              <div style={label}>MODEL</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button style={pill(renderMode === 'animation')} onClick={() => setRenderMode('animation')}>🎞️ Animation · HF Wan</button>
                <button style={pill(renderMode === 'storyboard-motion')} onClick={() => setRenderMode('storyboard-motion')}>🖼️ Storyboard · Free</button>
              </div>
              <p style={{ color: '#9a937e', fontSize: 12, margin: '8px 0 0' }}>
                {renderMode === 'animation'
                  ? `Asal motion video · ${VIDEO_CREDIT_COST.animation} credit · quota khatm ho to storyboard fallback, farak wapas`
                  : `Tasveer zoom/pan + caption + awaaz · ${VIDEO_CREDIT_COST.storyboardMotion} credit`}
              </p>
            </div>
            <div>
              <div style={label}>AWAAZ</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button style={pill(voiceProvider === 'opensource')} onClick={() => setVoiceProvider('opensource')}>🎙️ Open-source · Free</button>
                <button style={pill(voiceProvider === 'elevenlabs')} onClick={() => setVoiceProvider('elevenlabs')}>✨ ElevenLabs</button>
              </div>
              <p style={{ color: '#9a937e', fontSize: 12, margin: '8px 0 0' }}>
                {voiceProvider === 'opensource'
                  ? 'VoiceStudio / Kokoro / Piper — free, ya apna server jodo'
                  : 'Server key ya apni key — na chale to free awaaz, jhootha label nahi'}
              </p>
              <details style={{ marginTop: 10 }}>
                <summary style={{ cursor: 'pointer', fontWeight: 800, color: gold, fontSize: 13 }}>🔑 Apni API key / apna voice server</summary>
                <div style={{ marginTop: 10 }}>
                  {voiceProvider === 'elevenlabs' ? (<>
                    <input style={inp} type="password" autoComplete="off" value={elevenKey}
                      onChange={e => setElevenKey(e.target.value)} placeholder="ElevenLabs API key (optional)" aria-label="ElevenLabs API key" />
                    <input style={inp} value={elevenVoiceId}
                      onChange={e => setElevenVoiceId(e.target.value)} placeholder="Voice ID (optional)" aria-label="ElevenLabs Voice ID" />
                  </>) : (<>
                    <input style={inp} value={osUrl}
                      onChange={e => setOsUrl(e.target.value)} placeholder="Apna TTS server URL — https://… (optional)" aria-label="Open-source TTS server URL" />
                    <input style={inp} type="password" autoComplete="off" value={osKey}
                      onChange={e => setOsKey(e.target.value)} placeholder="Us server ki API key (optional)" aria-label="Open-source server API key" />
                    <input style={inp} value={osVoice}
                      onChange={e => setOsVoice(e.target.value)} placeholder="Voice naam (optional)" aria-label="Open-source voice naam" />
                  </>)}
                  <p style={{ color: '#9a937e', fontSize: 12, margin: 0 }}>
                    Key sirf is page par rehti hai, save nahi hoti. Khali chhodo to Mugtee ki free awaaz chalegi.
                  </p>
                </div>
              </details>
            </div>
          </div>

          <details style={{ marginTop: 14 }}>
            <summary style={{ cursor: 'pointer', fontWeight: 800, color: gold }}>🔒 Character Lock — {char.name}</summary>
            <div style={{ marginTop: 10 }}>
              <input style={inp} value={char.name} onChange={e => { setChar({ ...char, name: e.target.value }); setCharCustom(true) }} placeholder="Character naam" />
              <input style={inp} value={char.look} onChange={e => { setChar({ ...char, look: e.target.value }); setCharCustom(true) }} placeholder="Dikhna kaisa hai" />
              <input style={inp} value={char.voice} onChange={e => { setChar({ ...char, voice: e.target.value }); setCharCustom(true) }} placeholder="Awaaz kaisi hai" />
              <p style={{ color: '#9a937e', fontSize: 13, margin: 0 }}>Khud na badlo to topic ke hisaab se sahi character khud lagega. Har scene mein wahi chehra, wahi kapde.</p>
            </div>
          </details>

          <button style={{ ...btn, width: '100%', marginTop: 16 }} onClick={make}>
            Plan banao (free) — {duration}s · {aspect === '9:16' ? 'Vertical' : 'Landscape'}
          </button>
          <p style={{ color: '#cfc8b4', marginBottom: 0 }}>{msg}</p>
          {progress !== null && (
            <div style={{ marginTop: 10, background: '#222', borderRadius: 8, overflow: 'hidden' }}>
              <div style={{ width: `${progress}%`, background: gold, height: 12, transition: 'width .4s' }} />
            </div>
          )}
        </section>

        {/* CANVAS */}
        <section style={{ ...card, marginTop: 16 }}>
          <h2 style={{ marginTop: 0 }}>Canvas — Storyboard {plan ? `· ${plan.scenes.length} scene · ${plan.totalSec} second` : ''}</h2>
          {!plan && <p style={{ color: '#9a937e' }}>Idea likho, scene yahan dikhenge. Har scene mein wahi locked character rahega.</p>}
          {plan?.seriesDays && <ul>{plan.seriesDays.map(d => <li key={d}>{d}</li>)}</ul>}
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: `repeat(auto-fill,minmax(${aspect === '9:16' ? 170 : 260}px,1fr))` }}>
            {plan?.scenes.map(s => (
              <article key={s.id} style={{ background: '#0d0d0d', border: '1px solid #262626', borderRadius: 14, overflow: 'hidden' }}>
                <div style={{
                  aspectRatio: aspect === '9:16' ? '9/12' : '16/9', display: 'flex', alignItems: 'flex-end', padding: 12,
                  background: 'linear-gradient(165deg,#1d1a10,#101010)',
                }}>
                  <b style={{ color: gold }}>Scene {s.id} · {s.durationSec}s</b>
                </div>
                <div style={{ padding: 12 }}>
                  <b>{s.title}</b>
                  <p style={{ margin: '6px 0' }}>🎙 {s.voiceLine}</p>
                  <p style={{ color: '#9a937e', fontSize: 13 }}>{s.visual}</p>
                  <button onClick={() => setPlan({ ...plan, scenes: plan.scenes.map(x => x.id === s.id ? { ...x, status: 'redo' } : x) })}
                    style={{ background: '#1a1a1a', color: gold, border: `1px solid ${gold}`, borderRadius: 999, padding: '7px 12px', fontWeight: 800, cursor: 'pointer' }}>
                    Is scene ko redo karo
                  </button>
                  {s.status === 'redo' && <span style={{ color: gold }}> redo queue mein</span>}
                </div>
              </article>))}
          </div>
        </section>

        {/* TIMELINE + RENDER */}
        {plan && (
          <section style={{ ...card, marginTop: 16 }}>
            <h2 style={{ marginTop: 0 }}>Timeline — {plan.totalSec} second · {aspect === '9:16' ? 'Vertical 9:16 (720×1280)' : 'Landscape 16:9 (1280×720)'}</h2>
            <div style={{ display: 'flex', gap: 4 }}>
              {plan.scenes.map(s => (
                <div key={s.id} style={{ flex: s.durationSec, background: gold, color: '#111', borderRadius: 6, padding: 6, fontSize: 12, fontWeight: 800, textAlign: 'center' }}>{s.id}</div>
              ))}
            </div>
            <p style={{ color: '#cfc8b4' }}>{plan.caption}<br />{plan.hashtags.join(' ')}</p>
            <p style={{ color: '#9a937e' }}>
              Chuna hua: <b style={{ color: '#f5f0e1' }}>{renderMode === 'animation' ? 'Animation · HF Wan' : 'Storyboard-motion · Free'}</b>
              {' · '}<b style={{ color: '#f5f0e1' }}>{voiceProvider === 'elevenlabs' ? 'ElevenLabs awaaz' : 'Open-source awaaz (free)'}</b>
              {' · '}{cost} credit lagega. Storyboard free hai, credit sirf MP4 render par ek baar katega.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button style={{ ...btn, flex: '1 1 240px' }} onClick={renderMp4}>MP4 video banao — {cost} credit</button>
              <button style={{ ...btn, background: '#1a1a1a', color: gold, border: `1px solid ${gold}` }} onClick={() => download('mugtee-plan.json', JSON.stringify(plan, null, 2))}>Plan download</button>
              <button style={{ ...btn, background: '#1a1a1a', color: gold, border: `1px solid ${gold}` }} onClick={() => download('captions.srt', toSrt(plan))}>Captions download</button>
            </div>
            {videoUrl && (
              <div style={{ marginTop: 16 }}>
                <video src={videoUrl} controls playsInline style={{ width: '100%', maxWidth: aspect === '9:16' ? 360 : 640, borderRadius: 14, display: 'block' }} />
                <a href={videoUrl} download="mugtee-video.mp4" style={{ ...btn, display: 'block', textAlign: 'center', textDecoration: 'none', marginTop: 12, boxSizing: 'border-box' }}>
                  Video download karo
                </a>
                <button style={{ ...btn, width: '100%', marginTop: 8, background: '#1a1a1a', color: gold, border: `1px solid ${gold}` }} onClick={async () => {
                  if (!videoBlob) return
                  const file = new File([videoBlob], 'mugtee-video.mp4', { type: 'video/mp4' })
                  if ((navigator as any).canShare?.({ files: [file] })) await (navigator as any).share({ files: [file], title: 'Mugtee video' }).catch(() => {})
                  else setMsg('Share nahi khula. Upar wale download button ko dabao, ya video ko dabakar rakho aur Save Video chuno.')
                }}>Phone mein save / share karo</button>
                <p style={{ color: '#9a937e' }}>iPhone par download na ho to video ko dabakar rakho, phir Save Video chuno.</p>
              </div>
            )}
          </section>
        )}

        <footer style={{ marginTop: 20, color: '#9a937e', textAlign: 'center' }}>
          Plans: {PLANS.map(p => `${p.name} ₹${p.price}`).join(' · ')} — pehla video free.
        </footer>
      </div>
    </main>
  )
}
