'use client'
// Mugtee home — Mito jaisa saaf studio layout, apne matte black-gold
// style mein (Vaibhav, 28 Dec 2026): beech mein bada prompt box,
// usi ke neeche format / duration / model / voice ke option, phir
// template, gallery aur saaf plans. Har option Director tak jata hai.
import { useState } from 'react'
import MugteeNav from '@/components/mugtee-nav'
import { VIDEO_TYPES, type VideoTypeId } from '@/lib/mugtee-studio/video-types'
import DemoGif from '@/components/home/demo-gif'

const gold = '#d4af37'
const card: React.CSSProperties = { background: '#121212', border: '1px solid #262626', borderRadius: 18, padding: 20 }
const pill = (on: boolean): React.CSSProperties => ({
  padding: '9px 14px', borderRadius: 999, fontWeight: 800, fontSize: 13, cursor: 'pointer',
  border: `1px solid ${on ? gold : '#3a3a3a'}`, background: on ? gold : '#1a1a1a', color: on ? '#111' : '#f5f0e1',
})
const label: React.CSSProperties = { fontSize: 11, letterSpacing: 2, color: '#9a937e', fontWeight: 900, marginBottom: 8 }

const modes = [
  { icon: '🎬', name: 'Director', desc: 'Ek line bolo, Mugtee script, scene aur storyboard banaye. Canvas par har scene dikhe, ek scene redo ho.', href: '/director' },
  { icon: '🎥', name: 'Documentary · lamba video', desc: 'Ek line se 2–11 minute ki documentary: chapter-wise script, map, timeline, chart aur archival B-roll, research checklist ke saath. Landscape 16:9, chapter-wise render.', href: '/director?mode=documentary' },
  { icon: '🔒', name: 'Character Lock', desc: 'Har video mein wahi chehra, wahi kapde, har frame. Character badla to video reject — ye Mugtee ka sabse bada vaada hai.', href: '/director' },
  { icon: '📺', name: 'Series Mode', desc: '7 din ka channel plan. Roz ek video taiyaar, channel rukega nahi.', href: '/director' },
  { icon: '🛍️', name: 'Ad Mode', desc: 'Product photo do, 15 second ka ad taiyaar — bolne wala, camera style, sab saath.', href: '/director' },
  { icon: '🔥', name: 'Trend Mode', desc: 'Trend topic pakdo, ready script ke saath. Jo chal raha hai wahi banao.', href: '/director' },
  { icon: '✂️', name: 'Highlight Maker', desc: 'Lamba video do, best hisse jodkar 30-60 second ka vertical Short/Reel.', href: '/highlight' },
]
const steps = ['1. Idea likho', '2. Video type chuno — 2D, 3D Pixar, Realistic…', '3. Storyboard dekho, badlaav karo', '4. Awaaz aur credit pakka karo', '5. Video haath mein — download karo']
const gallery = [
  ['DevpushP', 'Geeta Gyan — roz ek shlok'], ['Pui Pui Rhymes', 'Baccho ke gaane'],
  ['KhabarCanvas', 'Khabar reel, seekh ke saath'], ['Mugtee AI', 'Host video, Hinglish'],
  ['Fannu Ki Duniya', 'Jungle kahani, saanp dost'], ['Sixty & Smart', 'Bado ke liye seekh'],
]
const models = ['Wan 2.2', 'Seedance', 'Kling', 'Veo', 'Runway Gen-4', 'Luma', 'Pika', 'Hailuo', 'HappyWan', 'Higgsfield', 'Nano Banana Pro', 'FLUX', 'GPT Image', 'Seedream', 'Ideogram', 'ElevenLabs', 'Lyria', 'Suno', 'HeyGen']
const examples = ['Krishna Geeta Gyan 10 second', 'Baccho ka gaana Pui Pui', 'Meri dukaan ka 15 second ad', 'Khana banane ki reel', 'Motivation kahani Hindi mein']

export default function MixHomePage() {
  const [idea, setIdea] = useState('')
  const [aspect, setAspect] = useState<'9:16' | '16:9'>('9:16')
  const [duration, setDuration] = useState(32)
  const [model, setModel] = useState<'animation' | 'storyboard-motion'>('animation')
  const [voice, setVoice] = useState<'opensource' | 'elevenlabs' | 'gemini'>('opensource')
  const [videoType, setVideoType] = useState<VideoTypeId>('3d-pixar')
  const [listening, setListening] = useState(false)
  const [micMsg, setMicMsg] = useState('')

  function mic() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) { setMicMsg('Is browser mein mic nahi chalega. Idea type kar do.'); return }
    const rec = new SR(); rec.lang = 'hi-IN'; rec.interimResults = false
    setListening(true); setMicMsg('Sun raha hoon… bolo kya banana hai.')
    rec.onresult = (e: any) => { setIdea(e.results[0][0].transcript); setMicMsg('') }
    rec.onerror = () => { setListening(false); setMicMsg('Awaaz saaf nahi aayi. Dobara mic dabao ya type kar do.') }
    rec.onend = () => setListening(false)
    rec.start()
  }
  const go = `/director?idea=${encodeURIComponent(idea)}&aspect=${encodeURIComponent(aspect)}&duration=${duration}&model=${model}&voice=${voice}&type=${videoType}${videoType === 'documentary' ? '&mode=documentary' : ''}`

  return (
    <main style={{ background: '#0a0a0a', color: '#f5f0e1', minHeight: '100vh', fontFamily: 'system-ui' }}>
      <MugteeNav />

      {/* HERO — prompt box hi hero hai, Mito ki tarah */}
      <section className="mugtee-hero-grid" style={{ maxWidth: 1180, margin: '0 auto', padding: '44px 20px 8px' }}>
       <div style={{ textAlign: 'center', minWidth: 0 }}>
        <p style={{ color: gold, fontWeight: 900, letterSpacing: 3, fontSize: 12 }}>BHARAT KE CREATOR KE LIYE</p>
        <h1 style={{ fontSize: 'clamp(34px,7vw,62px)', lineHeight: 1.05, margin: '12px 0' }}>
          Ek line, <span style={{ color: gold }}>poori film</span> taiyaar.
        </h1>
        <p style={{ fontSize: 17, color: '#cfc8b4', maxWidth: 620, margin: '0 auto' }}>
          Mugtee video nahi, channel banata hai. Script, storyboard, animation, awaaz, caption — sab ek jagah, Hindi/Hinglish mein.
        </p>

        <div style={{ ...card, marginTop: 28, textAlign: 'left', borderColor: '#3a3220', boxShadow: '0 0 60px rgba(212,175,55,0.12)' }}>
          <textarea value={idea} onChange={e => setIdea(e.target.value)} rows={3}
            placeholder="Kya banana hai? Jaise: Krishna Arjun ko Geeta Gyan dete hue, subah ka Kurukshetra…"
            aria-label="Video ka idea"
            style={{ width: '100%', boxSizing: 'border-box', background: 'transparent', color: '#fff', border: 0, outline: 'none', resize: 'vertical', fontSize: 17, lineHeight: 1.5, fontFamily: 'inherit' }} />

          <div style={{ borderTop: '1px solid #262626', paddingTop: 16, marginTop: 8 }}>
            <div style={label}>VIDEO TYPE — KAISA DIKHE</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {VIDEO_TYPES.map(vt => (
                <button key={vt.id} type="button" style={pill(videoType === vt.id)} onClick={() => setVideoType(vt.id)}>
                  {vt.emoji} {vt.label}
                </button>
              ))}
            </div>
            <p style={{ color: '#9a937e', fontSize: 12, margin: '8px 0 0' }}>
              {VIDEO_TYPES.find(v => v.id === videoType)?.desc} · {VIDEO_TYPES.find(v => v.id === videoType)?.bestFor}
            </p>
          </div>

          <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', borderTop: '1px solid #262626', paddingTop: 16, marginTop: 8 }}>
            <div>
              <div style={label}>FORMAT</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button type="button" style={pill(aspect === '9:16')} onClick={() => setAspect('9:16')}>📱 Vertical 9:16</button>
                <button type="button" style={pill(aspect === '16:9')} onClick={() => setAspect('16:9')}>🖥️ Landscape 16:9</button>
              </div>
              <p style={{ color: '#9a937e', fontSize: 12, margin: '8px 0 0' }}>{aspect === '9:16' ? '720×1280 · Shorts / Reel' : '1280×720 · YouTube video'}</p>
            </div>
            <div>
              <div style={label}>SAMAY (SECOND)</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {[8, 16, 24, 32].map(d => (
                  <button key={d} type="button" style={pill(duration === d)} onClick={() => setDuration(d)}>{d}s</button>
                ))}
              </div>
              <p style={{ color: '#9a937e', fontSize: 12, margin: '8px 0 0' }}>Har {duration} second = {duration / 4} scene</p>
            </div>
            <div>
              <div style={label}>MODEL</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button type="button" style={pill(model === 'animation')} onClick={() => setModel('animation')}>🎞️ Animation · HF Wan</button>
                <button type="button" style={pill(model === 'storyboard-motion')} onClick={() => setModel('storyboard-motion')}>🖼️ Storyboard · Free</button>
              </div>
              <p style={{ color: '#9a937e', fontSize: 12, margin: '8px 0 0' }}>{model === 'animation' ? 'Asal motion · 270 credit' : 'Tasveer zoom/pan · 35 credit'}</p>
            </div>
            <div>
              <div style={label}>AWAAZ</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button type="button" style={pill(voice === 'opensource')} onClick={() => setVoice('opensource')}>🎙️ Open-source · Free</button>
                <button type="button" style={pill(voice === 'elevenlabs')} onClick={() => setVoice('elevenlabs')}>✨ ElevenLabs</button>
                <button type="button" style={pill(voice === 'gemini')} onClick={() => setVoice('gemini')}>♊ Gemini Awaaz</button>
              </div>
              <p style={{ color: '#9a937e', fontSize: 12, margin: '8px 0 0' }}>{voice === 'opensource' ? 'VoiceStudio / Kokoro / Piper, apna server bhi' : voice === 'gemini' ? 'Gemini ki natural Hindi awaaz, script bhi Gemini likhega' : 'Apni ya server key se ElevenLabs'}</p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
            <button type="button" onClick={mic} aria-label="Bolkar idea batao"
              style={{ background: listening ? '#b91c1c' : '#1a1a1a', color: '#fff', border: `1px solid ${gold}`, borderRadius: 14, padding: '15px 18px', fontWeight: 900, fontSize: 15, cursor: 'pointer' }}>
              {listening ? 'Sun raha…' : '🎤 Bolkar batao'}
            </button>
            <a href={go} style={{ flex: '1 1 220px', textAlign: 'center', background: gold, color: '#111', borderRadius: 14, padding: '15px 22px', fontWeight: 900, fontSize: 16, textDecoration: 'none' }}>
              Pehla video free banao →
            </a>
          </div>
          {micMsg && <p style={{ color: gold, fontSize: 14 }}>{micMsg}</p>}
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginTop: 16 }}>
          {examples.map(c => (
            <button key={c} onClick={() => setIdea(c)} style={{ background: '#161616', color: '#f5f0e1', border: '1px solid #333', borderRadius: 999, padding: '9px 14px', fontWeight: 700, cursor: 'pointer' }}>{c}</button>
          ))}
        </div>
        <p style={{ color: '#9a937e', fontSize: 14 }}>Pehla video free · watermark ke saath · card nahi chahiye · bina login shuru karo</p>
       </div>
       <DemoGif />
      </section>

      {/* MODEL STRIP */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '20px' }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          {models.map(m => (
            <span key={m} style={{ border: '1px solid #2c2c2c', background: '#111', color: '#cfc8b4', borderRadius: 999, padding: '7px 12px', fontSize: 12, fontWeight: 700 }}>{m}</span>
          ))}
        </div>
        <p style={{ textAlign: 'center', color: '#9a937e', fontSize: 13 }}>19 model ek hi studio mein — jo key se juda hai wahi chalega, paisa bina OK kabhi nahi lagega.</p>
      </section>

      {/* TEMPLATE / MODE */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 20px' }}>
        <h2 style={{ color: gold, marginBottom: 4 }}>Template chuno, film banao</h2>
        <p style={{ color: '#9a937e', marginTop: 0 }}>Har template ke peeche wahi locked character aur wahi system.</p>
        <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))' }}>
          {modes.map(m => (
            <article key={m.name} style={card}>
              <div style={{ fontSize: 28 }}>{m.icon}</div>
              <h3 style={{ margin: '8px 0 6px' }}>{m.name}</h3>
              <p style={{ color: '#cfc8b4', marginTop: 0 }}>{m.desc}</p>
              <a href={m.href} style={{ color: gold, fontWeight: 800 }}>Shuru karo →</a>
            </article>
          ))}
        </div>
      </section>

      {/* KAISE BANTA HAI */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 20px' }}>
        <h2 style={{ color: gold }}>Kaise banta hai</h2>
        <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))' }}>
          {steps.map((s, i) => (
            <div key={s} style={card}><div style={{ color: gold, fontWeight: 900, fontSize: 24 }}>{i + 1}</div><p style={{ margin: '6px 0 0' }}>{s}</p></div>
          ))}
        </div>
      </section>

      {/* GALLERY */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 20px' }}>
        <h2 style={{ color: gold, marginBottom: 4 }}>Mugtee se bane channel</h2>
        <p style={{ color: '#cfc8b4', marginTop: 0 }}>100 channel, ek hi system. Ye gallery unhi asli channel ki hai.</p>
        <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))' }}>
          {gallery.map(([name, desc], i) => (
            <div key={name} style={{ ...card, aspectRatio: '9/14', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', background: `linear-gradient(165deg, ${i % 2 ? '#1d1a10' : '#171410'}, #101010)` }}>
              <div style={{ color: gold, fontSize: 22 }}>▶</div>
              <strong style={{ marginTop: 6 }}>{name}</strong>
              <span style={{ color: '#9a937e', fontSize: 13 }}>{desc}</span>
            </div>
          ))}
        </div>
      </section>

      {/* PLANS — saaf hisaab */}
      <section style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 20px 56px' }}>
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
      <footer style={{ borderTop: '1px solid #262626', padding: '20px 20px 96px', textAlign: 'center', color: '#9a937e' }}>Mugtee · mugtee.in · Ek line, poori film taiyaar<br /><span>Customer service: <a href="mailto:mugteeaistudio@gmail.com" style={{ color: '#d4af37' }}>mugteeaistudio@gmail.com</a> · <a href="/support" style={{ color: '#d4af37' }}>Madad / complaint</a></span></footer>
    </main>
  )
}
