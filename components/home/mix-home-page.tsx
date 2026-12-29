'use client'
// Mugtee home — Sample Studio design ported to the real site
// (Vaibhav, 29 Dec 2026): matte black-gold, locked Mugtee mascot,
// slim sidebar, English-only UI. Real flows kept: grill chatbot
// (5 questions), real projects (/api/projects/panel), director
// deep-link params, live credit preview before any generation.
// Hindi/Hinglish stays a product capability (voice + captions),
// not the UI language. No sample/fake data shown as real.
import { useEffect, useRef, useState } from 'react'
import MugteeChatbot from '@/components/mugtee-chatbot'
import { VIDEO_TYPES, creditPreview, type VideoTypeId } from '@/lib/mugtee-studio/pipeline'
import DemoGif from '@/components/home/demo-gif'

const gold = '#d4af37'
const ink = '#f5f0e1'
const muted = '#cfc8b4'
const faint = '#9a937e'
const card: React.CSSProperties = { background: '#121212', border: '1px solid #262626', borderRadius: 18, padding: 20, boxSizing: 'border-box', minWidth: 0 }
const pill = (on: boolean): React.CSSProperties => ({
  padding: '9px 14px', borderRadius: 999, fontWeight: 800, fontSize: 13, cursor: 'pointer',
  border: `1px solid ${on ? gold : '#3a3a3a'}`, background: on ? gold : '#1a1a1a', color: on ? '#111' : ink,
  fontFamily: 'inherit',
})
const label: React.CSSProperties = { fontSize: 11, letterSpacing: 2, color: faint, fontWeight: 900, marginBottom: 8 }
const goldBtn: React.CSSProperties = {
  display: 'inline-block', textAlign: 'center', background: gold, color: '#111', borderRadius: 999,
  padding: '14px 26px', fontWeight: 900, fontSize: 16, textDecoration: 'none',
}
const ghostBtn: React.CSSProperties = {
  display: 'inline-block', textAlign: 'center', background: '#1a1a1a', color: ink,
  border: '1px solid #3a3a3a', borderRadius: 999, padding: '13px 22px', fontWeight: 800,
  fontSize: 15, textDecoration: 'none',
}
const section: React.CSSProperties = { maxWidth: 1180, margin: '0 auto', padding: '28px 20px 8px', boxSizing: 'border-box' }
const grid = (min: number): React.CSSProperties => ({
  display: 'grid', gap: 16, gridTemplateColumns: `repeat(auto-fit,minmax(min(${min}px,100%),1fr))`,
})

type ProjectCard = {
  id: string; title: string; prompt: string; created_at?: string
  workspace?: { status?: string; plan?: { scenes?: unknown[]; totalSec?: number; title?: string }; videoType?: string; aspect?: string } | null
}

const gallery = [
  ['DevpushP', 'Geeta wisdom — one shlok a day'], ['Pui Pui Rhymes', 'Songs and rhymes for kids'],
  ['KhabarCanvas', 'News reels with a lesson'], ['Mugtee AI', 'Host videos, Hinglish voice'],
  ['Fannu Ki Duniya', 'Jungle stories with a snake friend'], ['Sixty & Smart', 'Life lessons for elders'],
]
const examples = ['Krishna explains the Geeta in 10 seconds', 'A kids song with Pui Pui', 'An ad for my shop', 'A cooking reel', 'A Gujarat documentary']
const features = [
  ['📝', 'AI Script Writing', 'Researched, scene-wise scripts'],
  ['🎭', 'Characters & Voice', 'Locked characters, Hindi/Hinglish voice'],
  ['🎬', 'Cinematic Visuals', 'Storyboard first, then animation'],
  ['✂️', 'Auto Editing', 'Scenes, music and captions joined for you'],
  ['💬', 'Captions', 'Hindi or English captions on every scene'],
  ['⬇️', 'HD Download', '720p / 1080p MP4, ready to post'],
]
const howSteps = [
  ['Tell Mugtee your idea', 'Mugtee asks a few questions and locks the plan'],
  ['Pick character & style', 'Locked character — 2D, 3D Pixar, realistic and more'],
  ['Review the storyboard', 'Every scene as an image first; changes are free'],
  ['Mugtee produces it', 'Script, visuals, voice, music and edit'],
  ['Download & share', 'Your video, ready to post'],
]
const tools = [
  ['🎬', 'Director', 'Idea to finished video, storyboard-first', '/director'],
  ['🏭', 'Studio', 'Full AI film production workspace', '/studio'],
  ['✂️', 'Quick Cut', 'Fast cuts and highlights from your footage', '/quick-cut'],
  ['🗂️', 'My Projects', 'Every saved project, script and timeline', '/my-projects'],
  ['🖼️', 'Storyboards', 'Scene-by-scene storyboard boards', '/storyboards'],
  ['📜', 'Scripts', 'Your saved scripts in one place', '/scripts'],
  ['📚', 'Guides', 'Tutorials and step-by-step help', '/guides'],
  ['🛟', 'Support', 'Help, complaints and customer service', '/support'],
]

// Templates: selecting one updates the detail panel; the CTA opens
// the real Director with that template's idea prefilled. Nothing is
// generated from this page.
const templates = [
  {
    id: 'devotional', icon: '🪔', name: 'Devotional Short', type: '3d-pixar' as VideoTypeId,
    desc: 'One shlok or mantra, explained simply with a locked divine character.',
    bestFor: 'Daily spiritual Shorts and Reels', idea: 'Krishna explains one Geeta shlok simply',
    points: ['Locked character in every scene', 'Hindi voice with English captions', 'Storyboard approved by you first'],
  },
  {
    id: 'kids', icon: '🧸', name: 'Kids Rhyme', type: '2d-cartoon' as VideoTypeId,
    desc: 'A bright sing-along rhyme with a friendly locked cartoon character.',
    bestFor: 'Nursery rhymes and kids channels', idea: 'A happy kids rhyme about counting stars',
    points: ['Same character, same face, every scene', 'Clear Hindi or English words', 'Vertical 9:16 for Shorts/Reels'],
  },
  {
    id: 'shop-ad', icon: '🏪', name: 'Shop / Business Ad', type: 'realistic' as VideoTypeId,
    desc: 'A short ad for your shop or product with a clear offer and call to action.',
    bestFor: 'Local business promotion', idea: 'An ad for my shop with a festival offer',
    points: ['Offer shown on screen, not just spoken', 'Voice in Hindi, Hinglish or English', 'Credit shown before you generate'],
  },
  {
    id: 'documentary', icon: '🎥', name: 'Documentary', type: 'documentary' as VideoTypeId,
    desc: 'A longer chapter-wise film with maps, B-roll style visuals and narration.',
    bestFor: 'History, business and knowledge channels', idea: 'How Gujarat became a business hub',
    points: ['Landscape 16:9, chapter by chapter', 'Storyboard for every chapter first', 'Research-based script'],
  },
  {
    id: 'explainer', icon: '💡', name: 'Explainer', type: '3d-pixar' as VideoTypeId,
    desc: 'One idea explained with a presenter character and simple visuals.',
    bestFor: 'Money, tech and knowledge Shorts', idea: 'Three money mistakes every family makes',
    points: ['Exact visual for every spoken line', 'Locked presenter character', 'Captions burned in for silent viewing'],
  },
]

// Grill questions — one at a time, tap-to-answer options.
const AUDIENCE = ['YouTube Shorts', 'Instagram Reel', 'Long YouTube video', 'Business / shop ad', 'For kids']
const CHARACTERS = ['Mugtee (locked mascot)', 'Story characters', 'My own character — I will upload an image', 'Visuals only, no character']
const FORMATS = [
  { label: '16 sec · Vertical', duration: 16, aspect: '9:16' as const },
  { label: '32 sec · Vertical', duration: 32, aspect: '9:16' as const },
  { label: '32 sec · Landscape', duration: 32, aspect: '16:9' as const },
  { label: 'Documentary · long', duration: 660, aspect: '16:9' as const },
]
const VOICES = [
  { id: 'elevenlabs' as const, label: '🎙️ Studio voice (ElevenLabs)' },
  { id: 'gemini' as const, label: '🎙️ Gemini voice' },
]

type Msg = { from: 'mugtee' | 'user'; text: string }

const NAV: [string, string][] = [
  ['Create', '#create'], ['Projects', '#projects'], ['Templates', '#templates'],
  ['Character Lock', '#character-lock'], ['Presenter Studio', '#presenter'],
  ['Plans', '#pricing'], ['Tutorials', '/guides'], ['Help', '/support'],
]

export default function MixHomePage() {
  // Grill state: 0 audience, 1 idea, 2 character, 3 style, 4 format, 5 confirmed
  const [step, setStep] = useState(0)
  const [audience, setAudience] = useState('')
  const [idea, setIdea] = useState('')
  const [ideaDraft, setIdeaDraft] = useState('')
  const [character, setCharacter] = useState('')
  const [videoType, setVideoType] = useState<VideoTypeId>('3d-pixar')
  const [format, setFormat] = useState(FORMATS[1])
  const [model, setModel] = useState<'animation' | 'storyboard-motion'>('animation')
  const [voice, setVoice] = useState<'elevenlabs' | 'gemini'>('elevenlabs')
  const [composerIdea, setComposerIdea] = useState('')
  const [template, setTemplate] = useState(templates[0])
  const [msgs, setMsgs] = useState<Msg[]>([
    { from: 'mugtee', text: 'Hello! I am Mugtee. What video shall we make today? I will ask one question at a time — you just tap, and your video plan is locked.' },
    { from: 'mugtee', text: 'First question: who is this video for?' },
  ])
  const [listening, setListening] = useState(false)
  const [micMsg, setMicMsg] = useState('')
  const chatRef = useRef<HTMLDivElement>(null)
  const [projects, setProjects] = useState<ProjectCard[]>([])
  const [loggedIn, setLoggedIn] = useState(false)

  useEffect(() => {
    fetch('/api/projects/panel', { cache: 'no-store' }).then(r => r.json()).then(d => {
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
    say(a, 'Locked. Now tell me the idea in one line — what should the video show? Type it below, use the mic, or tap an example.', 1)
  }
  function submitIdea(text: string) {
    const t = text.trim()
    if (!t) { setMicMsg('Write your idea in one line, then we move ahead.'); return }
    setIdea(t); setIdeaDraft('')
    say(t, 'Idea received. Who will be the character? A locked character stays the same in every scene — the face never changes.', 2)
  }
  function pickCharacter(c: string) {
    setCharacter(c)
    say(c, c.startsWith('My own')
      ? 'Done — upload your character image inside Director and the animation will be made from that image. Now pick the visual style.'
      : 'Character locked. Now pick the visual style.', 3)
  }
  function pickType(vt: VideoTypeId, lbl: string) {
    setVideoType(vt)
    if (vt === 'documentary') setFormat(FORMATS[3])
    say(lbl, 'Style locked. Last question: how long, and which format? I will show the credit cost upfront — nothing hidden.', 4)
  }
  function pickFormat(f: typeof FORMATS[number]) {
    setFormat(f)
    say(f.label, 'Everything is locked! The full plan is below — the storyboard is free, and credits are charged only when the video is generated after your approval.', 5)
  }
  function restart() {
    setStep(0); setAudience(''); setIdea(''); setCharacter('')
    setMsgs([{ from: 'mugtee', text: 'Starting again. Who is this video for?' }])
  }
  function mic() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) { setMicMsg('Voice input does not work in this browser. Please type your idea.'); return }
    const rec = new SR(); rec.lang = 'hi-IN'; rec.interimResults = false
    setListening(true); setMicMsg('Listening… say what you want to make.')
    rec.onresult = (e: any) => { setIdeaDraft(e.results[0][0].transcript); setMicMsg('') }
    rec.onerror = () => { setListening(false); setMicMsg('That was not clear. Tap the mic again or type your idea.') }
    rec.onend = () => setListening(false)
    rec.start()
  }

  const isDoc = videoType === 'documentary' || format.duration > 32
  const preview = creditPreview({ mode: model, durationSec: isDoc ? 660 : format.duration, aspect: format.aspect, quality: 720 })
  const directorUrl = (ideaText: string, type: VideoTypeId, fmt: typeof FORMATS[number], mdl: typeof model) => {
    const doc = type === 'documentary' || fmt.duration > 32
    return `/director?idea=${encodeURIComponent(ideaText)}&aspect=${encodeURIComponent(fmt.aspect)}&duration=${doc ? 660 : fmt.duration}&model=${mdl}&voice=${voice}&type=${type}${doc ? '&mode=documentary' : ''}`
  }
  const fullIdea = [idea, audience && `(for ${audience})`, character && `Character: ${character}`].filter(Boolean).join(' ')
  const go = directorUrl(fullIdea, videoType, format, model)
  const composerGo = directorUrl(composerIdea.trim() || 'My first Mugtee video', videoType, format, model)
  const templateGo = directorUrl(template.idea, template.type, template.type === 'documentary' ? FORMATS[3] : format, model)
  const statusLabel = (p: ProjectCard) =>
    p.workspace?.status === 'video-ready' ? '✓ Video ready'
    : p.workspace?.status === 'storyboard-ok' ? 'Storyboard OK'
    : p.workspace?.plan ? 'Script ready' : 'Draft'

  return (
    <div style={{ background: '#0a0a0a', color: ink, minHeight: '100vh', fontFamily: 'system-ui', overflowX: 'hidden' }}>
      <style>{`
        .mugtee-shell{display:grid;grid-template-columns:216px minmax(0,1fr);align-items:start}
        .mugtee-sidebar{position:sticky;top:0;height:100dvh;overflow-y:auto;border-right:1px solid #262626;background:#0d0d0d;padding:20px 14px;box-sizing:border-box;display:flex;flex-direction:column;gap:4px}
        .mugtee-topbar{display:none}
        .mugtee-navlink{display:block;color:${ink};text-decoration:none;font-weight:700;font-size:14px;padding:10px 12px;border-radius:12px}
        .mugtee-navlink:hover{background:#1a1a1a;color:${gold}}
        .mugtee-grill-grid{display:grid;grid-template-columns:minmax(0,380px) minmax(0,1fr);gap:24px;align-items:start}
        .mugtee-template-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:20px;align-items:start}
        @media (max-width:900px){
          .mugtee-shell{grid-template-columns:minmax(0,1fr)}
          .mugtee-sidebar{display:none}
          .mugtee-topbar{display:block;position:sticky;top:0;z-index:50;background:#0a0a0a;border-bottom:1px solid #262626;padding:12px 16px 8px}
          .mugtee-topnav{display:flex;gap:6px;overflow-x:auto;padding:8px 0 4px;scrollbar-width:none}
          .mugtee-topnav a{white-space:nowrap;color:${ink};text-decoration:none;font-weight:700;font-size:13px;border:1px solid #333;border-radius:999px;padding:7px 13px}
          .mugtee-grill-grid,.mugtee-template-grid{grid-template-columns:minmax(0,1fr)}
        }
      `}</style>

      {/* Mobile top bar (sidebar collapses to this) */}
      <header className="mugtee-topbar">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <a href="/" style={{ display: 'flex', alignItems: 'center', gap: 9, textDecoration: 'none' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/mascot.jpeg" alt="Mugtee" width={36} height={36} style={{ borderRadius: '50%', border: `1px solid ${gold}` }} />
            <span style={{ color: gold, fontWeight: 900, fontSize: 20 }}>MUGTEE<span style={{ color: ink, fontSize: 12 }}> · AI Studio</span></span>
          </a>
          <a href="/login" style={{ ...ghostBtn, padding: '9px 16px', fontSize: 14 }}>Login</a>
        </div>
        <nav className="mugtee-topnav" aria-label="Main">
          {NAV.map(([name, href]) => <a key={name} href={href}>{name}</a>)}
        </nav>
      </header>

      <div className="mugtee-shell">
        {/* Slim sidebar — desktop */}
        <aside className="mugtee-sidebar" aria-label="Main">
          <a href="/" style={{ textDecoration: 'none', textAlign: 'center', padding: '4px 0 14px' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/mascot.jpeg" alt="Mugtee — black-gold hooded mascot with gold cat ears" width={76} height={76}
              style={{ borderRadius: '50%', border: `2px solid ${gold}`, display: 'block', margin: '0 auto' }} />
            <span style={{ display: 'block', color: gold, fontWeight: 900, fontSize: 22, marginTop: 8 }}>MUGTEE</span>
            <span style={{ display: 'block', color: faint, fontWeight: 700, fontSize: 12 }}>AI Studio</span>
          </a>
          <nav>
            {NAV.map(([name, href]) => <a key={name} className="mugtee-navlink" href={href}>{name}</a>)}
          </nav>
          <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 16 }}>
            <a href="/director" style={{ ...goldBtn, padding: '12px 16px', fontSize: 15 }}>Create free →</a>
            <a href="/login" style={{ ...ghostBtn, padding: '11px 16px', fontSize: 14 }}>Login</a>
            <p style={{ color: faint, fontSize: 12, textAlign: 'center', margin: '6px 0 0', lineHeight: 1.5 }}>
              First video free · no card needed
            </p>
          </div>
        </aside>

        <main style={{ minWidth: 0 }}>
          {/* HERO */}
          <section id="create" style={{ ...section, textAlign: 'center', paddingTop: 36 }}>
            <p style={{ display: 'inline-block', border: '1px solid #3a3220', borderRadius: 999, padding: '6px 16px', color: muted, fontSize: 13, fontWeight: 700, margin: 0 }}>
              ✦ AI Production Operating System for Creators
            </p>
            <h1 style={{ fontSize: 'clamp(34px,6vw,62px)', lineHeight: 1.05, margin: '16px 0 10px' }}>
              One Idea. A <span style={{ color: gold }}>Complete Video.</span>
            </h1>
            <p style={{ fontSize: 17, color: muted, maxWidth: 660, margin: '0 auto', lineHeight: 1.6 }}>
              Tell Mugtee your idea. Script, storyboard, voice, music and edit — all in one place.
              Voice and captions in Hindi, Hinglish or English. Mugtee does not just make videos, it builds channels.
            </p>
          </section>

          {/* PROMPT COMPOSER — real controls, live credit preview, real Director link */}
          <section style={{ ...section, paddingTop: 16 }}>
            <div style={{ ...card, borderColor: '#3a3220', boxShadow: '0 0 60px rgba(212,175,55,0.10)' }} aria-label="Create a video">
              <div style={label}>YOUR IDEA</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input value={composerIdea} onChange={e => setComposerIdea(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') window.location.href = composerGo }}
                  placeholder="e.g. Krishna explains one Geeta shlok in simple words…"
                  aria-label="Your video idea"
                  style={{ flex: '1 1 260px', minWidth: 0, boxSizing: 'border-box', background: '#0d0d0d', color: '#fff', border: '1px solid #333', borderRadius: 999, padding: '14px 20px', fontSize: 15, fontFamily: 'inherit', outline: 'none' }} />
                <a href={composerGo} style={{ ...goldBtn, flex: '0 1 auto' }}>Create video →</a>
              </div>
              <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit,minmax(min(240px,100%),1fr))', marginTop: 18 }}>
                <div>
                  <div style={label}>FORMAT</div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {FORMATS.map(f => <button key={f.label} type="button" style={pill(format.label === f.label)} onClick={() => setFormat(f)}>{f.label}</button>)}
                  </div>
                </div>
                <div>
                  <div style={label}>MODEL</div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button type="button" style={pill(model === 'animation')} onClick={() => setModel('animation')}>🎞️ Animation · real motion</button>
                    <button type="button" style={pill(model === 'storyboard-motion')} onClick={() => setModel('storyboard-motion')}>🖼️ Storyboard-motion · cheaper</button>
                  </div>
                </div>
                <div>
                  <div style={label}>VOICE</div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {VOICES.map(v => <button key={v.id} type="button" style={pill(voice === v.id)} onClick={() => setVoice(v.id)}>{v.label}</button>)}
                  </div>
                </div>
                <div>
                  <div style={label}>STYLE</div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {VIDEO_TYPES.map(vt => (
                      <button key={vt.id} type="button" style={pill(videoType === vt.id)}
                        onClick={() => { setVideoType(vt.id); if (vt.id === 'documentary') setFormat(FORMATS[3]) }}>
                        {vt.emoji} {vt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <p style={{ color: muted, fontSize: 14, margin: '16px 0 0', lineHeight: 1.6 }}>
                This video will cost <b style={{ color: gold }}>{preview.cost} credits</b> ({preview.width}×{preview.height}).
                The plan and storyboard are free — credits are charged only after you approve the storyboard.
                Not happy with the video? Credits come back.
              </p>
            </div>
          </section>

          {/* MASCOT + GRILL CHATBOT */}
          <section className="mugtee-grill-grid" style={section}>
            <figure style={{ margin: 0, ...card, padding: 0, overflow: 'hidden', borderColor: '#3a3220', boxShadow: '0 0 60px rgba(212,175,55,0.14)' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/mugtee/mugtee-sidekick.png" alt="Mugtee — black-gold hooded locked mascot, gold cat ears"
                style={{ width: '100%', height: 'auto', display: 'block', aspectRatio: '3/4', objectFit: 'cover' }} />
              <figcaption style={{ padding: '14px 18px', color: muted, fontSize: 14, lineHeight: 1.55 }}>
                <b style={{ color: gold }}>Mugtee</b> — your director friend. I ask the questions, your video gets made.
                Same locked character in every scene, on every channel.
              </figcaption>
            </figure>

            <div style={{ ...card, borderColor: '#3a3220', boxShadow: '0 0 60px rgba(212,175,55,0.10)' }} aria-label="Mugtee chatbot — answer 5 questions to plan your video">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <b style={{ color: gold, fontSize: 17 }}>💬 Talk to Mugtee, make a video</b>
                <span style={{ color: faint, fontSize: 13, fontWeight: 800 }}>Question {Math.min(step + 1, 5)}/5</span>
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
                      background: m.from === 'user' ? ink : '#1d1a10',
                      color: m.from === 'user' ? '#111' : ink,
                      border: m.from === 'user' ? 'none' : '1px solid #3a3220',
                    }}>{m.text}</div>
                  </div>
                ))}
              </div>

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
                        placeholder="Your idea in one line…"
                        aria-label="Your video idea"
                        style={{ flex: '1 1 220px', minWidth: 0, boxSizing: 'border-box', background: '#0d0d0d', color: '#fff', border: '1px solid #333', borderRadius: 999, padding: '13px 18px', fontSize: 15, fontFamily: 'inherit', outline: 'none' }} />
                      <button type="button" onClick={mic} aria-label="Speak your idea"
                        style={{ background: listening ? '#b91c1c' : '#1a1a1a', color: '#fff', border: `1px solid ${gold}`, borderRadius: 999, padding: '13px 16px', fontWeight: 900, cursor: 'pointer', fontFamily: 'inherit' }}>
                        {listening ? 'Listening…' : '🎤'}
                      </button>
                      <button type="button" onClick={() => submitIdea(ideaDraft)}
                        style={{ background: gold, color: '#111', border: 0, borderRadius: 999, padding: '13px 22px', fontWeight: 900, fontSize: 15, cursor: 'pointer', fontFamily: 'inherit' }}>
                        Next →
                      </button>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                      {examples.map(c => (
                        <button key={c} type="button" onClick={() => submitIdea(c)}
                          style={{ background: '#161616', color: ink, border: '1px solid #333', borderRadius: 999, padding: '8px 13px', fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>{c}</button>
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
                    <p style={{ color: faint, fontSize: 12, margin: '8px 0 0' }}>The style you tap is the style you get. Even &quot;Realistic&quot; is an AI image, not real camera footage.</p>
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
                      <b style={{ color: gold }}>Video locked:</b> {idea}<br />
                      For: <b>{audience}</b> · Character: <b>{character}</b><br />
                      Style: <b>{VIDEO_TYPES.find(v => v.id === videoType)?.label}</b> · {format.label}
                      <div style={{ marginTop: 10 }}>
                        <div style={label}>MODEL — CREDIT COST SHOWN UPFRONT</div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button type="button" style={pill(model === 'animation')} onClick={() => setModel('animation')}>🎞️ Animation · real motion</button>
                          <button type="button" style={pill(model === 'storyboard-motion')} onClick={() => setModel('storyboard-motion')}>🖼️ Storyboard-motion · cheaper</button>
                        </div>
                        <p style={{ color: muted, margin: '10px 0 0' }}>
                          This video will cost <b style={{ color: gold }}>{preview.cost} credits</b>.
                          The storyboard and plan are free — credits are charged only when the video is generated after your storyboard approval.
                          Not happy with the video? Credits come back.
                        </p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
                      <a href={go} style={{ ...goldBtn, flex: '1 1 240px' }}>Make my first video free →</a>
                      <button type="button" onClick={restart}
                        style={{ background: '#1a1a1a', color: ink, border: '1px solid #3a3a3a', borderRadius: 999, padding: '14px 20px', fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>
                        Start over
                      </button>
                    </div>
                  </div>
                )}
                {step > 0 && step < 5 && (
                  <button type="button" onClick={restart}
                    style={{ background: 'transparent', color: faint, border: 0, padding: '12px 0 0', fontWeight: 700, cursor: 'pointer', fontSize: 13, fontFamily: 'inherit' }}>
                    ↺ Start over
                  </button>
                )}
              </div>
              <p style={{ color: faint, fontSize: 13, margin: '14px 0 0' }}>First video free · with watermark · no card needed · start without login</p>
            </div>
          </section>

          {/* RECENT PROJECTS — real API data only */}
          <section id="projects" style={section}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 28 }}>Your Projects</h2>
                <p style={{ color: muted, margin: '4px 0 0' }}>Pick up exactly where you left off — script, character, voice, storyboard, timeline and export, all in the workspace.</p>
              </div>
              <a href="/my-projects" style={{ color: gold, fontWeight: 900, textDecoration: 'none' }}>See all projects →</a>
            </div>
            <div style={{ ...grid(210), marginTop: 18 }}>
              <a href="/director" style={{ ...card, textDecoration: 'none', color: ink, borderStyle: 'dashed', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 150, gap: 8, textAlign: 'center' }}>
                <span style={{ fontSize: 34, color: gold }}>＋</span>
                <b>New Project</b>
                <span style={{ color: faint, fontSize: 13 }}>Make a new video with Mugtee</span>
              </a>
              {projects.map(p => (
                <article key={p.id} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span style={{ color: gold, fontSize: 20 }}>▶</span>
                    <span style={{ background: '#1d2b1d', color: '#9fe8a8', borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 800 }}>{statusLabel(p)}</span>
                  </div>
                  <b>{p.workspace?.plan?.title || p.title || 'Mugtee video'}</b>
                  <span style={{ color: faint, fontSize: 13 }}>
                    {p.workspace?.plan?.scenes?.length ? `${p.workspace.plan.scenes.length} scenes · ${p.workspace.plan.totalSec || ''} sec` : p.prompt.slice(0, 60)}
                    {p.created_at ? ` · ${new Date(p.created_at).toLocaleDateString('en-IN')}` : ''}
                  </span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 'auto' }}>
                    <a href={`/director?project=${encodeURIComponent(p.id)}`} style={{ background: gold, color: '#111', borderRadius: 999, padding: '8px 14px', fontWeight: 900, fontSize: 13, textDecoration: 'none' }}>Open workspace</a>
                    <a href={`/director?project=${encodeURIComponent(p.id)}&tab=timeline`} style={{ border: '1px solid #3a3a3a', color: ink, borderRadius: 999, padding: '8px 12px', fontWeight: 700, fontSize: 13, textDecoration: 'none' }}>Timeline</a>
                    <a href={`/director?project=${encodeURIComponent(p.id)}&tab=export`} style={{ border: '1px solid #3a3a3a', color: ink, borderRadius: 999, padding: '8px 12px', fontWeight: 700, fontSize: 13, textDecoration: 'none' }}>Export</a>
                  </div>
                </article>
              ))}
              {!loggedIn && (
                <article style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'center' }}>
                  <b>Login to see your projects here</b>
                  <span style={{ color: faint, fontSize: 13 }}>Every project is saved to your account — reopen it any time with script, storyboard and timeline.</span>
                  <a href="/login" style={{ background: gold, color: '#111', borderRadius: 999, padding: '9px 16px', fontWeight: 900, fontSize: 13, textDecoration: 'none', alignSelf: 'flex-start' }}>Login</a>
                </article>
              )}
              {loggedIn && projects.length === 0 && (
                <article style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'center' }}>
                  <b>No projects yet</b>
                  <span style={{ color: faint, fontSize: 13 }}>Make your first video with the chatbot above and it will appear here automatically.</span>
                </article>
              )}
            </div>

            <h3 style={{ color: gold, margin: '30px 0 4px', fontSize: 22 }}>Channels built with Mugtee</h3>
            <p style={{ color: muted, marginTop: 0 }}>99 channels, one system. A glimpse of the real channels running on it.</p>
            <div style={grid(160)}>
              {gallery.map(([name, desc], i) => (
                <div key={name} style={{ ...card, minHeight: 92, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', background: `linear-gradient(165deg, ${i % 2 ? '#1d1a10' : '#171410'}, #101010)` }}>
                  <div style={{ color: gold, fontSize: 22 }}>▶</div>
                  <strong style={{ marginTop: 6 }}>{name}</strong>
                  <span style={{ color: faint, fontSize: 13 }}>{desc}</span>
                </div>
              ))}
            </div>
          </section>

          {/* TEMPLATES — interactive detail panel */}
          <section id="templates" style={section}>
            <h2 style={{ margin: '0 0 4px', fontSize: 28 }}>Templates</h2>
            <p style={{ color: muted, marginTop: 0 }}>Pick a template to see exactly what it makes. It opens in Director with the idea prefilled — nothing is generated until you approve.</p>
            <div className="mugtee-template-grid">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {templates.map(t => (
                  <button key={t.id} type="button" onClick={() => setTemplate(t)} aria-pressed={template.id === t.id}
                    style={{
                      ...card, padding: '16px 18px', textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', color: ink,
                      borderColor: template.id === t.id ? gold : '#262626',
                      background: template.id === t.id ? '#1d1a10' : '#121212',
                    }}>
                    <b style={{ fontSize: 16 }}>{t.icon} {t.name}</b>
                    <span style={{ display: 'block', color: faint, fontSize: 13, marginTop: 4 }}>{t.bestFor}</span>
                  </button>
                ))}
              </div>
              <article style={{ ...card, borderColor: '#3a3220' }} aria-live="polite">
                <div style={label}>TEMPLATE DETAIL</div>
                <h3 style={{ margin: '0 0 6px', fontSize: 24 }}>{template.icon} {template.name}</h3>
                <p style={{ color: muted, lineHeight: 1.65, marginTop: 0 }}>{template.desc}</p>
                <p style={{ color: faint, fontSize: 14 }}><b style={{ color: ink }}>Best for:</b> {template.bestFor}</p>
                <ul style={{ color: muted, lineHeight: 1.9, paddingLeft: 20, margin: '8px 0' }}>
                  {template.points.map(pt => <li key={pt}>{pt}</li>)}
                </ul>
                <p style={{ color: faint, fontSize: 13 }}>Example idea: “{template.idea}” — edit it freely inside Director. Credit cost is shown there before any generation.</p>
                <a href={templateGo} style={{ ...goldBtn, marginTop: 8 }}>Use this template →</a>
              </article>
            </div>
          </section>

          {/* CHARACTER LOCK SHOWCASE */}
          <section id="character-lock" style={section}>
            <div style={{ ...card, borderColor: '#3a3220', display: 'grid', gap: 22, gridTemplateColumns: 'repeat(auto-fit,minmax(min(260px,100%),1fr))', alignItems: 'center' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/mugtee/mugtee-sidekick.png" alt="Mugtee locked character — black hood, gold cat ears, gold eyes"
                style={{ width: '100%', height: 'auto', display: 'block', borderRadius: 14, aspectRatio: '1/1', objectFit: 'cover' }} />
              <div>
                <div style={label}>CHARACTER LOCK</div>
                <h2 style={{ margin: '0 0 8px', fontSize: 28 }}>Same character. Every scene. Every video.</h2>
                <p style={{ color: muted, lineHeight: 1.7, marginTop: 0 }}>
                  Most AI tools change the face in every shot. Mugtee locks your character — the same face, outfit and voice
                  from the first scene to the last, and from one video to the next. That is how a channel gets recognised.
                </p>
                <ul style={{ color: muted, lineHeight: 1.9, paddingLeft: 20 }}>
                  <li>Use Mugtee, a story character, or upload your own character image</li>
                  <li>Storyboard shows the locked character before you spend any credit</li>
                  <li>Voice stays locked too — Hindi, Hinglish or English</li>
                </ul>
                <a href="/director" style={{ ...goldBtn, marginTop: 6 }}>Lock my character →</a>
              </div>
            </div>
          </section>

          {/* PRESENTER STUDIO — honest: presenter videos run through Director today */}
          <section id="presenter" style={section}>
            <div style={{ ...card, display: 'grid', gap: 22, gridTemplateColumns: 'repeat(auto-fit,minmax(min(260px,100%),1fr))', alignItems: 'center' }}>
              <div>
                <div style={label}>PRESENTER STUDIO</div>
                <h2 style={{ margin: '0 0 8px', fontSize: 28 }}>A presenter who never changes face</h2>
                <p style={{ color: muted, lineHeight: 1.7, marginTop: 0 }}>
                  Presenter-style videos — one locked host explaining your topic scene by scene — are made today inside
                  Director with Character Lock and a studio voice. A dedicated avatar presenter is not live yet, so we
                  will not pretend otherwise: start in Director and your presenter stays consistent across the whole series.
                </p>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <a href={directorUrl('My presenter explains one useful tip', '3d-pixar', FORMATS[1], model)} style={goldBtn}>Make a presenter video →</a>
                  <a href="/studio" style={ghostBtn}>Open Studio</a>
                </div>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/mascot.jpeg" alt="Mugtee presenter character"
                style={{ width: '100%', maxWidth: 320, height: 'auto', display: 'block', borderRadius: 14, aspectRatio: '1/1', objectFit: 'cover', margin: '0 auto', border: `1px solid ${gold}` }} />
            </div>
          </section>

          {/* PRODUCTION TOOLS — real routes only */}
          <section id="tools" style={section}>
            <h2 style={{ margin: '0 0 4px', fontSize: 28 }}>Production Tools</h2>
            <p style={{ color: muted, marginTop: 0 }}>Everything in one studio — each tool opens the real workspace.</p>
            <div style={grid(210)}>
              {tools.map(([icon, name, desc, href]) => (
                <a key={name} href={href} style={{ ...card, textDecoration: 'none', color: ink, display: 'block' }}>
                  <div style={{ fontSize: 26 }}>{icon}</div>
                  <b style={{ display: 'block', marginTop: 8 }}>{name}</b>
                  <span style={{ color: faint, fontSize: 13, lineHeight: 1.55 }}>{desc}</span>
                  <span style={{ display: 'block', color: gold, fontWeight: 900, fontSize: 13, marginTop: 10 }}>Open →</span>
                </a>
              ))}
            </div>
            <div style={{ ...grid(160), marginTop: 16 }}>
              {features.map(([icon, name, desc]) => (
                <div key={name} style={{ ...card, textAlign: 'center', padding: 18 }}>
                  <div style={{ fontSize: 28 }}>{icon}</div>
                  <b style={{ display: 'block', marginTop: 8 }}>{name}</b>
                  <span style={{ color: faint, fontSize: 13 }}>{desc}</span>
                </div>
              ))}
            </div>
          </section>

          {/* HOW IT WORKS */}
          <section id="how" style={section}>
            <h2 style={{ textAlign: 'center', fontSize: 30, margin: '0 0 20px' }}>How <span style={{ color: gold }}>Mugtee</span> Works</h2>
            <div className="mugtee-hero-grid">
              <div style={grid(150)}>
                {howSteps.map(([name, desc], i) => (
                  <div key={name} style={{ ...card, textAlign: 'center' }}>
                    <div style={{ width: 30, height: 30, margin: '0 auto', borderRadius: '50%', background: gold, color: '#111', fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{i + 1}</div>
                    <b style={{ display: 'block', marginTop: 10 }}>{name}</b>
                    <span style={{ color: faint, fontSize: 13 }}>{desc}</span>
                  </div>
                ))}
              </div>
              <DemoGif />
            </div>
            <p style={{ textAlign: 'center', marginTop: 24 }}>
              <a href="/director" style={goldBtn}>Create Your First Video →</a>
            </p>
          </section>

          {/* PLANS + REFERRAL */}
          <section id="pricing" style={{ ...section, maxWidth: 1100, paddingBottom: 32 }}>
            <h2 style={{ color: gold, marginBottom: 4, fontSize: 28 }}>Honest pricing</h2>
            <p style={{ color: muted, marginTop: 0, maxWidth: 760, lineHeight: 1.65 }}>
              Short videos of <b>8, 16, 24 or 32 seconds</b>, documentaries of <b>2, 5, 8 or 11 minutes</b> (landscape, chapter-wise),
              in <b>Vertical 9:16</b> (Shorts/Reels) or <b>Landscape 16:9</b> (YouTube) — chosen inside Director.
              An animation video costs 270 credits, a storyboard-motion video 35 credits. One-time packs for 30 days, no auto-renew.
            </p>
            <div style={grid(240)}>
              {[
                ['Free', '₹0', '1 video in total: 1 animation video (subject to render quota; storyboard-motion fallback), with watermark'],
                ['Creator', '₹499 / 30 days', '400 credits · 4 videos in 30 days: 1 animation + 3 storyboard-motion (or 11 storyboard-motion only), no watermark'],
                ['Studio', '₹1,499 / 30 days', '1,200 credits · 14 videos in 30 days: 3 animation + 11 storyboard-motion (or 34 storyboard-motion only), priority render'],
              ].map(([n, p, d]) => (
                <div key={n} style={{ ...card, borderColor: n === 'Creator' ? gold : '#262626' }}>
                  <h3 style={{ marginTop: 0 }}>{n}</h3>
                  <div style={{ fontSize: 30, fontWeight: 900 }}>{p}</div>
                  <p style={{ color: muted, lineHeight: 1.6 }}>{d}</p>
                </div>
              ))}
            </div>
            <div style={{ ...card, marginTop: 16, display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ minWidth: 0 }}>
                <b>🎁 Refer a friend, both earn credits</b>
                <p style={{ color: muted, margin: '4px 0 0', lineHeight: 1.6 }}>Your personal referral code lives on the Plans page after login — share it and you both get credits when your friend joins.</p>
              </div>
              <a href="/plans" style={ghostBtn}>Get my referral code →</a>
            </div>
            <p style={{ textAlign: 'center', marginTop: 24 }}><a href="/plans" style={{ color: gold, fontWeight: 900, fontSize: 18 }}>See full plans →</a></p>
          </section>

          <footer style={{ borderTop: '1px solid #262626', padding: '24px 20px 96px', textAlign: 'center', color: faint, lineHeight: 1.8 }}>
            Mugtee · mugtee.in · One idea, a complete video<br />
            <span>
              Customer service: <a href="mailto:mugteeaistudio@gmail.com" style={{ color: gold }}>mugteeaistudio@gmail.com</a>
              {' · '}<a href="/guides" style={{ color: gold }}>Guides &amp; tutorials</a>
              {' · '}<a href="/support" style={{ color: gold }}>Help / complaint</a>
              {' · '}<a href="/plans" style={{ color: gold }}>Plans</a>
            </span>
          </footer>
        </main>
      </div>
      <MugteeChatbot />
    </div>
  )
}
