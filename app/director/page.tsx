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

type VoiceProvider = 'opensource' | 'elevenlabs' | 'gemini'

export default function DirectorPage() {
  const [idea, setIdea] = useState('')
  const [mode, setMode] = useState<Mode>('video')
  const [aspect, setAspect] = useState<'9:16' | '16:9'>('9:16')
  const [duration, setDuration] = useState(32)
  // Default proper awaaz (28 Dec 2026 complaint): open-source worker
  // live par laga hi nahi tha, awaaz robotic free Hindi par gir jaati
  // thi. Default ElevenLabs, fail ho to Gemini, robotic sabse aakhri.
  const [voiceProvider, setVoiceProvider] = useState<VoiceProvider>('elevenlabs')
  const [lastCharge, setLastCharge] = useState(0)
  const [refundDone, setRefundDone] = useState(false)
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
  const [docChapter, setDocChapter] = useState(1)
  // Character image upload (Vaibhav, 28 Dec 2026): user ke paas apne
  // character ki image ho to upload kare, animation usi image se ho.
  // Image sirf is page ki memory mein rehti hai — save/share nahi hoti,
  // sirf video banane ke liye server ko jaati hai.
  const [charImage, setCharImage] = useState('')
  const [charImageName, setCharImageName] = useState('')

  function onCharImage(file: File | undefined) {
    if (!file) return
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { setMsg('Sirf PNG, JPG ya WebP image chalegi.'); return }
    if (file.size > 8_000_000) { setMsg('Image 8MB se badi hai — chhoti image do.'); return }
    const img = new Image()
    img.onload = () => {
      // Badi image ko 1024px tak chhota karke bhejo — upload tez,
      // character saaf. Asal file kahin save nahi hoti.
      const scale = Math.min(1, 1024 / Math.max(img.width, img.height))
      const cv = document.createElement('canvas')
      cv.width = Math.max(1, Math.round(img.width * scale))
      cv.height = Math.max(1, Math.round(img.height * scale))
      cv.getContext('2d')?.drawImage(img, 0, 0, cv.width, cv.height)
      setCharImage(cv.toDataURL('image/jpeg', 0.88))
      setCharImageName(file.name)
      setMsg('Character image lag gayi — har scene mein yahi character rahega, animation isi image se hoga.')
      URL.revokeObjectURL(img.src)
    }
    img.onerror = () => setMsg('Image padhi nahi gayi — doosri image try karo.')
    img.src = URL.createObjectURL(file)
  }
  const isDoc = mode === 'documentary'
  const docDurations = [120, 300, 480, 660]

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
    if (q.get('mode') === 'documentary') { setMode('documentary'); setAspect('16:9'); setDuration(660); setRenderMode('storyboard-motion') }
    if (q.get('voice') === 'gemini') setVoiceProvider('gemini')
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
    setDocChapter(1)
    setMsg(d.plan.documentary
      ? `Documentary plan taiyaar: ${d.plan.documentary.chapters.length} chapter, ${d.plan.scenes.length} scene, ${Math.round(d.plan.totalSec / 60)} minute, Landscape 16:9. Pehle research checklist se tathya verify karo, phir chapter-wise MP4 banao.`
      : `Plan taiyaar${d.plan.brain === 'gemini' ? ' (script Gemini ne likhi)' : ''}: ${d.plan.scenes.length} scene, ${d.plan.totalSec} second, ${aspect === '9:16' ? 'Vertical 9:16' : 'Landscape 16:9'}. OK ho to neeche MP4 banao.`)
  }

  const docCh = plan?.documentary?.chapters.find(c => c.id === docChapter)
  const renderScenes = plan && plan.documentary && docCh
    ? plan.scenes.filter(sc => sc.id >= docCh.sceneFrom && sc.id <= docCh.sceneTo)
    : plan?.scenes ?? []
  const renderCost = plan?.documentary && docCh
    ? Math.ceil(docCh.durationSec * (renderMode === 'animation' ? VIDEO_CREDIT_COST.animation / 35 : VIDEO_CREDIT_COST.storyboardMotion / 35))
    : renderMode === 'animation' ? VIDEO_CREDIT_COST.animation : VIDEO_CREDIT_COST.storyboardMotion

  async function renderMp4() {
    if (!plan) return
    const cost = renderCost
    if (credits < cost) { setMsg(`Credits kam hain — is video ke ${cost} credit chahiye. Plan page se bada pack lo.`); return }
    const afterReserve = credits - cost
    setCredits(afterReserve); localStorage.setItem('mugtee-credits', String(afterReserve))
    const clips: Blob[] = []
    let animated = 0
    let reason = ''
    let voiceRoute = ''
    const voiceRoutes: string[] = []
    try {
      for (let i = 0; i < renderScenes.length; i++) {
        setMsg(`Scene ${i + 1}/${renderScenes.length} ban raha hai — storyboard, ${renderMode === 'animation' ? 'animation' : 'motion'}, awaaz…`)
        setProgress(Math.round((i / renderScenes.length) * 85))
        const r = await fetch('/api/director/render-scene', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            scene: renderScenes[i], renderMode, aspect: plan.documentary ? '16:9' : aspect, character: char, totalSec: plan.totalSec, voiceProvider,
            characterImage: charImage || undefined,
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
        voiceRoutes.push(r.headers.get('X-Mugtee-Voice-Route') || '')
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
      a.href = url; a.download = plan.documentary ? `mugtee-documentary-chapter-${docChapter}.mp4` : 'mugtee-video.mp4'; document.body.appendChild(a); a.click(); a.remove()
      setProgress(100)
      // Kharab video par credit wapas (28 Dec 2026 complaint):
      // 1) Awaaz robotic free Hindi / caption-only aayi to poora
      //    credit wapas, video phir bhi tumhara, dobara muft banao.
      // 2) Animation aadha bana to sirf bane hisse ka credit, baaki
      //    wapas. Pehle 1 scene animated par bhi poora 270 kat-ta tha.
      const voiceDegraded = voiceRoutes.some(v => v === 'hindi-tts-free' || v === 'caption-only')
      const storyboardCost = plan.documentary && docCh ? Math.ceil(docCh.durationSec * VIDEO_CREDIT_COST.storyboardMotion / 35) : VIDEO_CREDIT_COST.storyboardMotion
      let charged = cost
      if (voiceDegraded) charged = 0
      else if (renderMode === 'animation' && animated < renderScenes.length) {
        charged = Math.round(storyboardCost + (cost - storyboardCost) * (animated / Math.max(1, renderScenes.length)))
      }
      if (charged < cost) {
        const refunded = afterReserve + (cost - charged)
        setCredits(refunded); localStorage.setItem('mugtee-credits', String(refunded))
      }
      setLastCharge(charged); setRefundDone(false)
      const voiceNote = voiceRoute === 'gemini-tts' ? ' Awaaz Gemini ki hai.'
        : voiceRoute.startsWith('elevenlabs') ? ' Awaaz ElevenLabs ki hai.'
        : voiceRoute === 'opensource-user-server' ? ' Awaaz tumhare open-source server ki hai.'
        : voiceRoute === 'voicestudio' || voiceRoute === 'kokoro' || voiceRoute === 'piper'
          ? ` Awaaz open-source (${voiceRoute}) ki hai.`
          : ' Awaaz free Hindi wali lagi hai (chuna raasta nahi chala).'
      setMsg((voiceDegraded
        ? `Awaaz proper nahi aayi, isliye poora ${cost} credit wapas mil gaya. Video download ho gaya hai, dobara muft banao — awaaz ElevenLabs/Gemini se proper aayegi.`
        : animated > 0
          ? `MP4 taiyaar — ${animated}/${renderScenes.length} scene animated (${charged} credit kata${charged < cost ? `, ${cost - charged} wapas` : ''}), download ho gaya. Video achha na lage to neeche credit wapas wala button hai.`
          : renderMode === 'animation'
            ? `MP4 taiyaar hai storyboard-motion mein, neeche se download karo. Animation nahi bana isliye sirf storyboard wala credit kata, baaki wapas. Wajah: ${reason || 'animation quota/API band hai'}`
            : `MP4 taiyaar hai storyboard-motion mein (${charged} credit), neeche se download karo.`) + voiceNote)
    } catch {
      setCredits(credits); localStorage.setItem('mugtee-credits', String(credits))
      setMsg('Render mein dikkat aayi. Credit wapas mil gaye, dobara try karo.')
    }
  }

  function download(name: string, text: string) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = name; a.click()
  }

  const cost = renderCost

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
            {(['video', 'documentary', 'series', 'ad', 'trend'] as Mode[]).map(m => (
              <button key={m} onClick={() => {
                setMode(m)
                if (m === 'documentary') { setAspect('16:9'); setDuration(660); setRenderMode('storyboard-motion') }
                else if (duration > 32) setDuration(32)
              }} style={pill(mode === m)}>
                {{ video: '🎬 Video', documentary: '🎥 Documentary · lamba', series: '📺 Series 7 din', ad: '🛍️ Ad', trend: '🔥 Trend topic' }[m]}
              </button>))}
            {isDoc && <p style={{ color: '#cfc8b4', width: '100%', margin: '4px 0 0' }}>
              Ek line do, Mugtee chapter-wise documentary script banayega — map, timeline, chart aur archival B-roll ke saath.
              Hamesha Landscape 16:9. Tathya research checklist se verify karke hi bolna hai, invent nahi honge.
            </p>}
          </div>
          <textarea rows={3} placeholder={isDoc ? "Documentary ka topic… jaise: Gujarat kaise business hub bana" : "Ek line mein idea… jaise: Dadi ke haath ki chai, subah ki roshni mein"}
            value={idea} onChange={e => setIdea(e.target.value)} aria-label="Video ka idea"
            style={{ width: '100%', boxSizing: 'border-box', background: '#0d0d0d', color: '#fff', border: '1px solid #333', borderRadius: 14, padding: 14, fontSize: 16, lineHeight: 1.5, resize: 'vertical', fontFamily: 'inherit' }} />

          <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', marginTop: 14 }}>
            <div>
              <div style={label}>FORMAT</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button style={pill(aspect === '9:16')} onClick={() => { if (!isDoc) setAspect('9:16') }}>📱 Vertical 9:16</button>
                <button style={pill(aspect === '16:9')} onClick={() => setAspect('16:9')}>🖥️ Landscape 16:9</button>
              </div>
              <p style={{ color: '#9a937e', fontSize: 12, margin: '8px 0 0' }}>{isDoc ? 'Documentary hamesha Landscape 1280×720 · YouTube lamba video' : aspect === '9:16' ? '720×1280 · Shorts / Reel' : '1280×720 · YouTube video'}</p>
            </div>
            <div>
              <div style={label}>{isDoc ? 'SAMAY (MINUTE)' : 'SAMAY (SECOND)'}</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(isDoc ? docDurations : [8, 16, 24, 32]).map(d => (
                  <button key={d} style={pill(duration === d)} onClick={() => setDuration(d)}>{isDoc ? `${d / 60} min` : `${d}s`}</button>
                ))}
              </div>
              <p style={{ color: '#9a937e', fontSize: 12, margin: '8px 0 0' }}>
                {isDoc ? `${duration / 60} minute = ${duration / 10} scene, chapter-wise render hoga` : `${duration} second = ${duration / 4} scene`}
              </p>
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
                <button style={pill(voiceProvider === 'gemini')} onClick={() => setVoiceProvider('gemini')}>♊ Gemini Awaaz</button>
              </div>
              <p style={{ color: '#9a937e', fontSize: 12, margin: '8px 0 0' }}>
                {voiceProvider === 'opensource'
                  ? 'VoiceStudio / Kokoro / Piper — free, ya apna server jodo'
                  : voiceProvider === 'gemini' ? 'Gemini ki natural Hindi awaaz, key na ho to free awaaz — jhootha label nahi'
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
              <div style={{ marginTop: 12, background: '#0d0d0d', border: '1px dashed #3a3220', borderRadius: 12, padding: 12 }}>
                <b style={{ color: gold }}>🖼️ Apne character ki image hai?</b>
                <p style={{ color: '#cfc8b4', fontSize: 13, margin: '6px 0' }}>
                  Image upload karo, animation usi image se hoga — har scene mein wahi character, wahi chehra.
                  Sirf PNG, JPG ya WebP, 8MB tak.
                </p>
                {!charImage && (
                  <label style={{ ...btn, display: 'inline-block', padding: '11px 16px', fontSize: 14 }}>
                    Character image upload karo
                    <input type="file" accept="image/png,image/jpeg,image/webp" style={{ display: 'none' }}
                      aria-label="Character image upload"
                      onChange={e => onCharImage(e.target.files?.[0])} />
                  </label>
                )}
                {charImage && (
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={charImage} alt="Upload kiya character" style={{ width: 72, height: 96, objectFit: 'cover', borderRadius: 10, border: `1px solid ${gold}` }} />
                    <div>
                      <b>{charImageName || 'Character image'}</b>
                      <p style={{ color: '#9a937e', fontSize: 12, margin: '4px 0 8px' }}>Yahi character har scene mein rahega.</p>
                      <button onClick={() => { setCharImage(''); setCharImageName(''); setMsg('Character image hata di — ab Mugtee khud character banayega.') }}
                        style={{ background: '#1a1a1a', color: gold, border: `1px solid ${gold}`, borderRadius: 999, padding: '7px 12px', fontWeight: 800, cursor: 'pointer' }}>
                        Image hatao
                      </button>
                    </div>
                  </div>
                )}
                <p style={{ color: '#9a937e', fontSize: 12, margin: '8px 0 0' }}>
                  Privacy: tumhari image sirf is video ko banane ke liye use hogi. Mugtee use save ya share nahi karta.
                </p>
              </div>
            </div>
          </details>

          <button style={{ ...btn, width: '100%', marginTop: 16 }} onClick={make}>
            Plan banao (free) — {isDoc ? `${duration / 60} minute Documentary · Landscape` : `${duration}s · ${aspect === '9:16' ? 'Vertical' : 'Landscape'}`}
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
          {plan?.documentary && (
            <div style={{ marginBottom: 14 }}>
              <p style={{ color: '#cfc8b4', marginTop: 0 }}>{plan.documentary.renderNote}</p>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {plan.documentary.chapters.map(c => (
                  <button key={c.id} style={pill(docChapter === c.id)} onClick={() => setDocChapter(c.id)}>
                    Chapter {c.id} · {c.title} · {Math.round(c.durationSec / 60 * 10) / 10} min
                  </button>
                ))}
              </div>
              {docCh && (
                <div style={{ background: '#0d0d0d', border: '1px solid #3a3220', borderRadius: 12, padding: 12, marginTop: 10 }}>
                  <b style={{ color: gold }}>Research checklist — Chapter {docCh.id}</b>
                  <ul style={{ margin: '8px 0 0', paddingLeft: 18, color: '#cfc8b4' }}>
                    {docCh.research.map(r => <li key={r}>{r}</li>)}
                    {plan.documentary.researchChecklist.map(r => <li key={r}>{r}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: `repeat(auto-fill,minmax(${aspect === '9:16' ? 170 : 260}px,1fr))` }}>
            {(plan?.documentary ? renderScenes : plan?.scenes ?? []).map(s => (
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
                  <button onClick={() => plan && setPlan({ ...plan, scenes: plan.scenes.map(x => x.id === s.id ? { ...x, status: 'redo' as const } : x) })}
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
            {plan.documentary && docCh && (
              <p style={{ color: '#cfc8b4' }}>
                Poori documentary credit: storyboard-motion <b style={{ color: gold }}>{plan.documentary.creditsStoryboard}</b>,
                animation <b style={{ color: gold }}>{plan.documentary.creditsAnimation}</b> (35 second = 35 / 270 credit wala hisaab).
                Abhi sirf Chapter {docCh.id} banege — {renderScenes.length} scene, {cost} credit. Baaki chapter ek-ek karke banao, phir jodo.
              </p>
            )}
            <p style={{ color: '#9a937e' }}>
              Chuna hua: <b style={{ color: '#f5f0e1' }}>{renderMode === 'animation' ? 'Animation · HF Wan' : 'Storyboard-motion · Free'}</b>
              {' · '}<b style={{ color: '#f5f0e1' }}>{voiceProvider === 'elevenlabs' ? 'ElevenLabs awaaz' : voiceProvider === 'gemini' ? 'Gemini awaaz' : 'Open-source awaaz (free)'}</b>
              {' · '}{cost} credit lagega. Storyboard free hai, credit sirf MP4 render par ek baar katega.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button style={{ ...btn, flex: '1 1 240px' }} onClick={renderMp4}>
                {plan.documentary ? `Chapter ${docChapter} ka MP4 banao — ${cost} credit` : `MP4 video banao — ${cost} credit`}
              </button>
              {plan.documentary && (
                <button style={{ ...btn, background: '#1a1a1a', color: gold, border: `1px solid ${gold}` }} onClick={() => download('mugtee-documentary-script.txt',
                  plan.documentary!.chapters.map(c =>
                    `\n=== Chapter ${c.id}: ${c.title} (${c.durationSec} second) ===\n` +
                    `Research: ${c.research.join(' | ')}\n` +
                    plan.scenes.filter(sc => sc.id >= c.sceneFrom && sc.id <= c.sceneTo)
                      .map(sc => `[Scene ${sc.id} · ${sc.visualType}] ${sc.voiceLine}\n  Visual: ${sc.visual}`).join('\n')
                  ).join('\n') + `\n\nResearch checklist:\n- ${plan.documentary!.researchChecklist.join('\n- ')}\n`
                )}>Poori script download</button>
              )}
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
                {lastCharge > 0 && !refundDone && (
                  <button style={{ ...btn, width: '100%', marginTop: 8, background: '#1a1a1a', color: '#f5f0e1', border: '1px solid #3a3a3a' }} onClick={() => {
                    const back = credits + lastCharge
                    setCredits(back); localStorage.setItem('mugtee-credits', String(back))
                    setRefundDone(true); setLastCharge(0)
                    setMsg('Credit wapas mil gaya. Video tumhara hi hai, dobara muft banao — is baar awaaz aur motion proper aayega.')
                  }}>Video achha nahi laga — credit wapas karo</button>
                )}
                {refundDone && <p style={{ color: gold, fontWeight: 800 }}>Credit wapas mil gaya hai. Dobara video muft banao.</p>}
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
