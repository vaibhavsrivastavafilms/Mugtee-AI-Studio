'use client'
// Mugtee home redesign (Vaibhav, 28 Dec 2026 23:21 IST): tasveer wala
// design — locked Mugtee mascot, chatbot grill mode (Mugtee ek-ek
// sawaal poochh kar video pakka karta hai), asal Projects (har card
// editing workspace kholta hai), Features, How it Works, Plans.
// Matte black + gold, mobile-first, Hinglish.
import { useEffect, useRef, useState } from 'react'
import MugteeNav from '@/components/mugtee-nav'
import { VIDEO_TYPES, creditPreview, type VideoTypeId } from '@/lib/mugtee-studio/pipeline'
import DemoGif from '@/components/home/demo-gif'

const gold = '#d4af37'
const card: React.CSSProperties = { background: '#121212', border: '1px solid #262626', borderRadius: 18, padding: 20 }
const pill = (on: boolean): React.CSSProperties => ({
  padding: '9px 14px', borderRadius: 999, fontWeight: 800, fontSize: 13, cursor: 'pointer',
  border: `1px solid ${on ? gold : '#3a3a3a'}`, background: on ? gold : '#1a1a1a', color: on ? '#111' : '#f5f0e1',
})
const label: React.CSSProperties = { fontSize: 11, letterSpacing: 2, color: '#9a937e', fontWeight: 900, marginBottom: 8 }

type ProjectCard = {
  id: string; title: string; prompt: string; created_at?: string
  workspace?: { status?: string; plan?: { scenes?: unknown[]; totalSec?: number; title?: string }; videoType?: string; aspect?: string } | null
}

const gallery = [
  ['DevpushP', 'Geeta Gyan — roz ek shlok'], ['Pui Pui Rhymes', 'Baccho ke gaane'],
  ['KhabarCanvas', 'Khabar reel, seekh ke saath'], ['Mugtee AI', 'Host video, Hinglish'],
  ['Fannu Ki Duniya', 'Jungle kahani, saanp dost'], ['Sixty & Smart', 'Bado ke liye seekh'],
]
const examples = ['Krishna Geeta Gyan 10 second', 'Baccho ka gaana Pui Pui', 'Meri dukaan ka ad', 'Khana banane ki reel', 'Gujarat documentary']
const features = [
  ['📝', 'AI Script Writing', 'Research karke script, scene-wise'],
  ['🎭', 'Characters & Voice', 'Locked character, Hindi awaaz'],
  ['🎬', 'Cinematic Visuals', 'Storyboard pehle, phir animation'],
  ['✂️', 'Auto Editing', 'Scene jod, music, caption apne aap'],
  ['💬', 'Captions', 'Hindi caption har scene par'],
  ['⬇️', 'HD Download', '720p / 1080p MP4, post ke liye taiyaar'],
]
const howSteps = [
  ['Chat mein idea batao', 'Mugtee sawaal poochh kar sab pakka karega'],
  ['Character & style chuno', 'Locked character, 2D / 3D Pixar / Realistic'],
  ['Storyboard dekho', 'Har scene ki image pehle, badlaav free'],
  ['Mugtee banata hai', 'Script, visuals, awaaz, music, edit'],
  ['Download & share', 'Video haath mein, post kar do'],
]

// Grill mode ke sawaal — ek-ek karke, tap wale option.
const AUDIENCE = ['YouTube Shorts', 'Instagram Reel', 'YouTube lamba video', 'Business / dukaan ad', 'Baccho ke liye']
const CHARACTERS = ['Mugtee (locked mascot)', 'Kahani ke character', 'Apna character — image upload karunga', 'Sirf visuals, koi character nahi']
const FORMATS = [
  { label: '16 second · Vertical', duration: 16, aspect: '9:16' as const },
  { label: '32 second · Vertical', duration: 32, aspect: '9:16' as const },
  { label: '32 second · Landscape', duration: 32, aspect: '16:9' as const },
  { label: 'Documentary · lamba', duration: 660, aspect: '16:9' as const },
]

type Msg = { from: 'mugtee' | 'user'; text: string }

export default function MixHomePage() {
  // Grill state: 0 audience, 1 idea, 2 character, 3 style, 4 format, 5 pakka
  const [step, setStep] = useState(0)
  const [audience, setAudience] = useState('')
  const [idea, setIdea] = useState('')
  const [ideaDraft, setIdeaDraft] = useState('')
  const [character, setCharacter] = useState('')
  const [videoType, setVideoType] = useState<VideoTypeId>('3d-pixar')
  const [format, setFormat] = useState(FORMATS[1])
  const [model, setModel] = useState<'animation' | 'storyboard-motion'>('animation')
  const [msgs, setMsgs] = useState<Msg[]>([
    { from: 'mugtee', text: 'Namaste! Main Mugtee. Aaj kya video banana hai? Main ek-ek sawaal poochhunga, aap bas tap karte jao — video pakka ho jayega.' },
    { from: 'mugtee', text: 'Pehla sawaal: ye video kis ke liye hai?' },
  ])
  const [listening, setListening] = useState(false)
  const [micMsg, setMicMsg] = useState('')
  const chatRef = useRef<HTMLDivElement>(null)
  const [projects, setProjects] = useState<ProjectCard[]>([])
  const [loggedIn, setLoggedIn] = useState(false)

  useEffect(() => {
    fetch('/api/projects/panel').then(r => r.json()).then(d => {
      setLoggedIn(!!d.loggedIn)
      setProjects(Array.isArray(d.projects) ? d.projects.slice(0, 4) : [])
    }).catch(() => {})
  }, [])
  useEffect(() => { chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: 'smooth' }) }, [msgs, step])

  function say(userText: string, mugteeText: string, next: number) {
    setMsgs(m => [...m, { from: 'user', text: userText }, { from: 'mugtee', text: mugteeText }])
    setStep(next)
  }
  function pickAudience(a: string) {
    setAudience(a)
    say(a, 'Badhaai ho, pehla pakka. Ab ek line mein idea batao — kya dikhana hai? Neeche likho ya mic se bolo, example bhi tap kar sakte ho.', 1)
  }
  function submitIdea(text: string) {
    const t = text.trim()
    if (!t) { setMicMsg('Idea ek line mein likh do, phir aage badhenge.'); return }
    setIdea(t); setIdeaDraft('')
    say(t, 'Idea mil gaya. Ab character kaun hoga? Locked character har scene mein wahi rahega, chehra nahi badlega.', 2)
  }
  function pickCharacter(c: string) {
    setCharacter(c)
    say(c, c.startsWith('Apna')
      ? 'Theek hai, Director mein apne character ki image upload kar dena — animation usi image se hoga. Ab video kaisa dikhe, style chuno.'
      : 'Character pakka. Ab video kaisa dikhe, style chuno.', 3)
  }
  function pickType(vt: VideoTypeId, lbl: string) {
    setVideoType(vt)
    if (vt === 'documentary') setFormat(FORMATS[3])
    say(lbl, 'Style pakka. Aakhri sawaal: samay aur format kitna rakhein? Credit pehle hi dikha dunga, chhupaya kuch nahi.', 4)
  }
  function pickFormat(f: typeof FORMATS[number]) {
    setFormat(f)
    say(f.label, 'Sab pakka ho gaya! Neeche poora hisaab hai — storyboard free banega, credit sirf video banne par katega. Pakka ho to video banana shuru karo.', 5)
  }
  function restart() {
    setStep(0); setAudience(''); setIdea(''); setCharacter('')
    setMsgs([
      { from: 'mugtee', text: 'Phir se shuru karte hain. Ye video kis ke liye hai?' },
    ])
  }
  function mic() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) { setMicMsg('Is browser mein mic nahi chalega. Idea type kar do.'); return }
    const rec = new SR(); rec.lang = 'hi-IN'; rec.interimResults = false
    setListening(true); setMicMsg('Sun raha hoon… bolo kya banana hai.')
    rec.onresult = (e: any) => { setIdeaDraft(e.results[0][0].transcript); setMicMsg('') }
    rec.onerror = () => { setListening(false); setMicMsg('Awaaz saaf nahi aayi. Dobara mic dabao ya type kar do.') }
    rec.onend = () => setListening(false)
    rec.start()
  }

  const isDoc = videoType === 'documentary' || format.duration > 32
  const preview = creditPreview({ mode: model, durationSec: isDoc ? 660 : format.duration, aspect: format.aspect, quality: 720 })
  const fullIdea = [idea, audience && `(${audience} ke liye)`, character && `Character: ${character}`].filter(Boolean).join(' ')
  const go = `/director?idea=${encodeURIComponent(fullIdea)}&aspect=${encodeURIComponent(format.aspect)}&duration=${isDoc ? 660 : format.duration}&model=${model}&voice=elevenlabs&type=${videoType}${isDoc ? '&mode=documentary' : ''}`
  const statusLabel = (p: ProjectCard) =>
    p.workspace?.status === 'video-ready' ? '✓ Video taiyaar'
    : p.workspace?.status === 'storyboard-ok' ? 'Storyboard OK'
    : p.workspace?.plan ? 'Script taiyaar' : 'Draft'

  return (
    <main style={{ background: '#0a0a0a', color: '#f5f0e1', minHeight: '100vh', fontFamily: 'system-ui' }}>
      <MugteeNav />

      {/* HERO — locked mascot + chatbot grill mode */}
      <section style={{ maxWidth: 1180, margin: '0 auto', padding: '28px 20px 8px', textAlign: 'center' }}>
        <p style={{ display: 'inline-block', border: '1px solid #3a3220', borderRadius: 999, padding: '6px 16px', color: '#cfc8b4', fontSize: 13, fontWeight: 700, margin: 0 }}>
          ✦ AI Production Operating System for Creators
        </p>
        <h1 style={{ fontSize: 'clamp(34px,7vw,64px)', lineHeight: 1.05, margin: '16px 0 8px' }}>
          One Idea. A <span style={{ color: gold }}>Complete Video.</span>
        </h1>
        <p style={{ fontSize: 17, color: '#cfc8b4', maxWidth: 640, margin: '0 auto' }}>
          Mugtee ko idea batao. Script, storyboard, awaaz, music aur edit — sab ek jagah, Hindi/Hinglish mein. Mugtee video nahi, channel banata hai.
        </p>
      </section>

      <section className="mugtee-grill-grid" style={{ maxWidth: 1180, margin: '0 auto', padding: '20px 20px 8px' }}>
        <style>{`
          .mugtee-grill-grid{display:grid;grid-template-columns:minmax(0,380px) minmax(0,1fr);gap:24px;align-items:start}
          @media (max-width:900px){.mugtee-grill-grid{grid-template-columns:minmax(0,1fr)}}
        `}</style>

        {/* Locked Mugtee mascot — wahi character, har jagah */}
        <figure style={{ margin: 0, ...card, padding: 0, overflow: 'hidden', borderColor: '#3a3220', boxShadow: '0 0 60px rgba(212,175,55,0.14)' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/mugtee/mugtee-sidekick.png" alt="Mugtee — black-gold hooded locked mascot, gold cat ears"
            style={{ width: '100%', height: 'auto', display: 'block', aspectRatio: '3/4', objectFit: 'cover' }} />
          <figcaption style={{ padding: '14px 18px', color: '#cfc8b4', fontSize: 14 }}>
            <b style={{ color: gold }}>Mugtee</b> — aapka director dost. Sawaal main poochhunga, video aapka banega.
          </figcaption>
        </figure>

        {/* Chatbot grill mode */}
        <div style={{ ...card, borderColor: '#3a3220', boxShadow: '0 0 60px rgba(212,175,55,0.10)', textAlign: 'left' }} aria-label="Mugtee chatbot — sawaal jawab se video banao">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <b style={{ color: gold, fontSize: 17 }}>💬 Mugtee se baat karo, video banao</b>
            <span style={{ color: '#9a937e', fontSize: 13, fontWeight: 800 }}>Sawaal {Math.min(step + 1, 5)}/5</span>
          </div>
          <div style={{ display: 'flex', gap: 6, margin: '12px 0' }} aria-hidden>
            {[0, 1, 2, 3, 4].map(i => (
              <div key={i} style={{ flex: 1, height: 8, borderRadius: 999, background: i < step || step === 5 ? gold : '#2a2517' }} />
            ))}
          </div>

          <div ref={chatRef} style={{ maxHeight: 340, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, paddingRight: 4 }}>
            {msgs.map((m, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, justifyContent: m.from === 'user' ? 'flex-end' : 'flex-start', alignItems: 'flex-end' }}>
                {m.from === 'mugtee' && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src="/mascot.jpeg" alt="" width={34} height={34} style={{ borderRadius: '50%', border: `1px solid ${gold}`, flexShrink: 0 }} />
                )}
                <div style={{
                  maxWidth: '82%', padding: '11px 15px', fontSize: 15, lineHeight: 1.5,
                  borderRadius: m.from === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                  background: m.from === 'user' ? '#f5f0e1' : '#1d1a10',
                  color: m.from === 'user' ? '#111' : '#f5f0e1',
                  border: m.from === 'user' ? 'none' : '1px solid #3a3220',
                }}>{m.text}</div>
              </div>
            ))}
          </div>

          {/* Sawaal ke option — tap karo, type kam */}
          <div style={{ borderTop: '1px solid #262626', marginTop: 16, paddingTop: 16 }}>
            {step === 0 && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {AUDIENCE.map(a => <button key={a} type="button" style={pill(audience === a)} onClick={() => pickAudience(a)}>{a}</button>)}
              </div>
            )}
            {step === 1 && (
              <div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <input value={ideaDraft} onChange={e => setIdeaDraft(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') submitIdea(ideaDraft) }}
                    placeholder="Ek line mein idea likho…"
                    aria-label="Video ka idea"
                    style={{ flex: '1 1 220px', boxSizing: 'border-box', background: '#0d0d0d', color: '#fff', border: '1px solid #333', borderRadius: 999, padding: '13px 18px', fontSize: 15, fontFamily: 'inherit', outline: 'none' }} />
                  <button type="button" onClick={mic} aria-label="Bolkar idea batao"
                    style={{ background: listening ? '#b91c1c' : '#1a1a1a', color: '#fff', border: `1px solid ${gold}`, borderRadius: 999, padding: '13px 16px', fontWeight: 900, cursor: 'pointer' }}>
                    {listening ? 'Sun raha…' : '🎤'}
                  </button>
                  <button type="button" onClick={() => submitIdea(ideaDraft)}
                    style={{ background: gold, color: '#111', border: 0, borderRadius: 999, padding: '13px 22px', fontWeight: 900, fontSize: 15, cursor: 'pointer' }}>
                    Aage →
                  </button>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                  {examples.map(c => (
                    <button key={c} type="button" onClick={() => submitIdea(c)}
                      style={{ background: '#161616', color: '#f5f0e1', border: '1px solid #333', borderRadius: 999, padding: '8px 13px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>{c}</button>
                  ))}
                </div>
                {micMsg && <p style={{ color: gold, fontSize: 14 }}>{micMsg}</p>}
              </div>
            )}
            {step === 2 && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {CHARACTERS.map(c => <button key={c} type="button" style={pill(character === c)} onClick={() => pickCharacter(c)}>{c}</button>)}
              </div>
            )}
            {step === 3 && (
              <div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {VIDEO_TYPES.map(vt => (
                    <button key={vt.id} type="button" style={pill(videoType === vt.id)} onClick={() => pickType(vt.id, `${vt.emoji} ${vt.label}`)}>
                      {vt.emoji} {vt.label}
                    </button>
                  ))}
                </div>
                <p style={{ color: '#9a937e', fontSize: 12, margin: '8px 0 0' }}>Jo style tap karoge wahi pakka hoga. Realistic bhi AI tasveer hai, asal camera footage nahi.</p>
              </div>
            )}
            {step === 4 && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {FORMATS.map(f => <button key={f.label} type="button" style={pill(format.label === f.label)} onClick={() => pickFormat(f)}>{f.label}</button>)}
              </div>
            )}
            {step === 5 && (
              <div>
                <div style={{ background: '#0d0d0d', border: '1px solid #3a3220', borderRadius: 14, padding: 16, lineHeight: 1.7, fontSize: 15 }}>
                  <b style={{ color: gold }}>Video pakka:</b> {idea}<br />
                  Kis ke liye: <b>{audience}</b> · Character: <b>{character}</b><br />
                  Style: <b>{VIDEO_TYPES.find(v => v.id === videoType)?.label}</b> · {format.label}
                  <div style={{ marginTop: 10 }}>
                    <div style={label}>MODEL — CREDIT PEHLE DIKHA DIYA</div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button type="button" style={pill(model === 'animation')} onClick={() => setModel('animation')}>🎞️ Animation · asal motion</button>
                      <button type="button" style={pill(model === 'storyboard-motion')} onClick={() => setModel('storyboard-motion')}>🖼️ Storyboard-motion · sasta</button>
                    </div>
                    <p style={{ color: '#cfc8b4', margin: '10px 0 0' }}>
                      Is video ke <b style={{ color: gold }}>{preview.cost} credit</b> lagenge.
                      Storyboard aur plan free hain — credit sirf storyboard OK ke baad video banne par katega.
                      Video achha na lage to credit wapas.
                    </p>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
                  <a href={go} style={{ flex: '1 1 240px', textAlign: 'center', background: gold, color: '#111', borderRadius: 999, padding: '15px 22px', fontWeight: 900, fontSize: 16, textDecoration: 'none' }}>
                    Pehla video free banao →
                  </a>
                  <button type="button" onClick={restart}
                    style={{ background: '#1a1a1a', color: '#f5f0e1', border: '1px solid #3a3a3a', borderRadius: 999, padding: '15px 20px', fontWeight: 800, cursor: 'pointer' }}>
                    Phir se shuru
                  </button>
                </div>
              </div>
            )}
            {step > 0 && step < 5 && (
              <button type="button" onClick={restart}
                style={{ background: 'transparent', color: '#9a937e', border: 0, padding: '12px 0 0', fontWeight: 700, cursor: 'pointer', fontSize: 13 }}>
                ↺ Phir se shuru karo
              </button>
            )}
          </div>
          <p style={{ color: '#9a937e', fontSize: 13, margin: '14px 0 0' }}>Pehla video free · watermark ke saath · card nahi chahiye · bina login shuru karo</p>
        </div>
      </section>

      {/* PROJECTS — decorative nahi, har card asal workspace kholta hai */}
      <section id="projects" style={{ maxWidth: 1180, margin: '0 auto', padding: '24px 20px 8px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 28 }}>Tumhare Projects</h2>
            <p style={{ color: '#cfc8b4', margin: '4px 0 0' }}>Jahan chhoda tha wahi se aage badho — script, character, awaaz, storyboard, timeline, export, sab workspace mein.</p>
          </div>
          <a href="/my-projects" style={{ color: gold, fontWeight: 900, textDecoration: 'none' }}>Saare projects dekho →</a>
        </div>
        <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', marginTop: 18 }}>
          <a href="/director" style={{ ...card, textDecoration: 'none', color: '#f5f0e1', borderStyle: 'dashed', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 150, gap: 8 }}>
            <span style={{ fontSize: 34, color: gold }}>＋</span>
            <b>Naya Project</b>
            <span style={{ color: '#9a937e', fontSize: 13 }}>Mugtee ke saath naya video banao</span>
          </a>
          {projects.map(p => (
            <article key={p.id} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ color: gold, fontSize: 20 }}>▶</span>
                <span style={{ background: '#1d2b1d', color: '#9fe8a8', borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 800 }}>{statusLabel(p)}</span>
              </div>
              <b>{p.workspace?.plan?.title || p.title || 'Mugtee video'}</b>
              <span style={{ color: '#9a937e', fontSize: 13 }}>
                {p.workspace?.plan?.scenes?.length ? `${p.workspace.plan.scenes.length} scene · ${p.workspace.plan.totalSec || ''} second` : p.prompt.slice(0, 60)}
                {p.created_at ? ` · ${new Date(p.created_at).toLocaleDateString('en-IN')}` : ''}
              </span>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 'auto' }}>
                <a href={`/director?project=${encodeURIComponent(p.id)}`} style={{ background: gold, color: '#111', borderRadius: 999, padding: '8px 14px', fontWeight: 900, fontSize: 13, textDecoration: 'none' }}>Workspace kholo</a>
                <a href={`/director?project=${encodeURIComponent(p.id)}&tab=timeline`} style={{ border: '1px solid #3a3a3a', color: '#f5f0e1', borderRadius: 999, padding: '8px 12px', fontWeight: 700, fontSize: 13, textDecoration: 'none' }}>Timeline</a>
                <a href={`/director?project=${encodeURIComponent(p.id)}&tab=export`} style={{ border: '1px solid #3a3a3a', color: '#f5f0e1', borderRadius: 999, padding: '8px 12px', fontWeight: 700, fontSize: 13, textDecoration: 'none' }}>Export</a>
              </div>
            </article>
          ))}
          {!loggedIn && (
            <article style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'center' }}>
              <b>Login karo, project yahan dikhenge</b>
              <span style={{ color: '#9a937e', fontSize: 13 }}>Har project account mein save hoga — script, storyboard, timeline ke saath kabhi bhi wapas kholo.</span>
              <a href="/login" style={{ background: gold, color: '#111', borderRadius: 999, padding: '9px 16px', fontWeight: 900, fontSize: 13, textDecoration: 'none', alignSelf: 'flex-start' }}>Login karo</a>
            </article>
          )}
          {loggedIn && projects.length === 0 && (
            <article style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'center' }}>
              <b>Abhi koi project nahi hai</b>
              <span style={{ color: '#9a937e', fontSize: 13 }}>Upar chatbot se pehla video banao, project apne aap yahan aa jayega.</span>
            </article>
          )}
        </div>

        <h3 style={{ color: gold, margin: '28px 0 4px' }}>Mugtee se bane channel</h3>
        <p style={{ color: '#cfc8b4', marginTop: 0 }}>100 channel, ek hi system. Ye unhi asli channel ki jhalak hai.</p>
        <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))' }}>
          {gallery.map(([name, desc], i) => (
            <div key={name} style={{ ...card, minHeight: 92, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', background: `linear-gradient(165deg, ${i % 2 ? '#1d1a10' : '#171410'}, #101010)` }}>
              <div style={{ color: gold, fontSize: 22 }}>▶</div>
              <strong style={{ marginTop: 6 }}>{name}</strong>
              <span style={{ color: '#9a937e', fontSize: 13 }}>{desc}</span>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" style={{ maxWidth: 1180, margin: '0 auto', padding: '24px 20px 8px' }}>
        <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))' }}>
          {features.map(([icon, name, desc]) => (
            <div key={name} style={{ ...card, textAlign: 'center', padding: 18 }}>
              <div style={{ fontSize: 28 }}>{icon}</div>
              <b style={{ display: 'block', marginTop: 8 }}>{name}</b>
              <span style={{ color: '#9a937e', fontSize: 13 }}>{desc}</span>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" style={{ maxWidth: 1180, margin: '0 auto', padding: '24px 20px 8px' }}>
        <h2 style={{ textAlign: 'center', fontSize: 30, margin: '0 0 20px' }}>How <span style={{ color: gold }}>Mugtee</span> Works?</h2>
        <div className="mugtee-hero-grid">
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))' }}>
            {howSteps.map(([name, desc], i) => (
              <div key={name} style={{ ...card, textAlign: 'center' }}>
                <div style={{ width: 30, height: 30, margin: '0 auto', borderRadius: '50%', background: gold, color: '#111', fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{i + 1}</div>
                <b style={{ display: 'block', marginTop: 10 }}>{name}</b>
                <span style={{ color: '#9a937e', fontSize: 13 }}>{desc}</span>
              </div>
            ))}
          </div>
          <DemoGif />
        </div>
        <p style={{ textAlign: 'center', marginTop: 24 }}>
          <a href="/director" style={{ background: gold, color: '#111', borderRadius: 999, padding: '15px 30px', fontWeight: 900, fontSize: 16, textDecoration: 'none', display: 'inline-block' }}>
            Create Your First Video →
          </a>
        </p>
      </section>

      {/* PLANS */}
      <section id="pricing" style={{ maxWidth: 1100, margin: '0 auto', padding: '16px 20px 32px' }}>
        <h2 style={{ color: gold, marginBottom: 4 }}>Daam saaf hai</h2>
        <p style={{ color: '#cfc8b4', marginTop: 0, maxWidth: 760, lineHeight: 1.6 }}>
          Chhota video <b>8, 16, 24 ya 32 second</b> ka, documentary <b>2, 5, 8 ya 11 minute</b> ki (Landscape, chapter-wise), <b>Vertical 9:16</b> (Shorts/Reel) ya <b>Landscape 16:9</b> (YouTube) — Director mein chuno.
          Animation video 270 credit, storyboard-motion video 35 credit.
        </p>
        <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))' }}>
          {[
            ['Free', '₹0', 'Kul 1 video: 1 animation (Wan quota; na bane to storyboard-motion), watermark ke saath'],
            ['Creator', '₹499/30 din', 'Kul 4 video/30 din: 1 animation + 3 storyboard-motion (sirf storyboard-motion lo to kul 11), bina watermark'],
            ['Studio', '₹1,499/30 din', 'Kul 14 video/30 din: 3 animation + 11 storyboard-motion (sirf storyboard-motion lo to kul 34), pehle number par render'],
          ].map(([n, p, d]) => (
            <div key={n} style={{ ...card, borderColor: n === 'Creator' ? gold : '#262626' }}>
              <h3 style={{ marginTop: 0 }}>{n}</h3>
              <div style={{ fontSize: 32, fontWeight: 900 }}>{p}</div><p style={{ color: '#cfc8b4' }}>{d}</p>
            </div>
          ))}
        </div>
        <p style={{ textAlign: 'center', marginTop: 24 }}><a href="/plans" style={{ color: gold, fontWeight: 900, fontSize: 18 }}>Poore plans dekho →</a></p>
      </section>
      <footer style={{ borderTop: '1px solid #262626', padding: '20px 20px 96px', textAlign: 'center', color: '#9a937e' }}>Mugtee · mugtee.in · Ek line, poori film taiyaar<br /><span>Customer service: <a href="mailto:mugteeaistudio@gmail.com" style={{ color: '#d4af37' }}>mugteeaistudio@gmail.com</a> · <a href="/guides" style={{ color: '#d4af37' }}>Guide</a> · <a href="/support" style={{ color: '#d4af37' }}>Madad / complaint</a></span></footer>
    </main>
  )
}
