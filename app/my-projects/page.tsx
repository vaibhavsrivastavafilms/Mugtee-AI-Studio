'use client'
import { useEffect, useState } from 'react'
import MugteeNav from '@/components/mugtee-nav'

// Projects panel (Vaibhav, 28 Dec 2026 21:56 IST): user apne project
// control kare — dekhe, khole, download kare, delete kare, credit haal dekhe.
// Sach: video file server par save nahi hoti, video Director page se
// download hota hai. Yahan project file (idea + jaankari) download hoti hai.

type Project = {
  id: string
  title: string
  prompt: string
  platform?: string
  category?: string
  created_at?: string
}

const gold = '#d4af37'
const card: React.CSSProperties = {
  background: '#111', border: '1px solid #262626', borderRadius: 16, padding: 18,
}
const btn: React.CSSProperties = {
  background: '#1a1a1a', color: '#f5f0e1', border: '1px solid #333',
  borderRadius: 10, padding: '8px 14px', fontWeight: 700, fontSize: 14,
  cursor: 'pointer', textDecoration: 'none', display: 'inline-block',
}
const goldBtn: React.CSSProperties = { ...btn, background: gold, color: '#111', borderColor: gold }

export default function MyProjectsPage() {
  const [loading, setLoading] = useState(true)
  const [loggedIn, setLoggedIn] = useState(false)
  const [projects, setProjects] = useState<Project[]>([])
  const [plan, setPlan] = useState('free')
  const [planEndsAt, setPlanEndsAt] = useState<string | null>(null)
  const [credits, setCredits] = useState<number | null>(null)
  const [search, setSearch] = useState('')
  const [msg, setMsg] = useState('')
  const [deleting, setDeleting] = useState<string | null>(null)

  useEffect(() => {
    const c = Number(localStorage.getItem('mugtee-credits'))
    setCredits(Number.isFinite(c) && c > 0 ? c : 35)
    fetch('/api/projects/panel')
      .then(r => r.json())
      .then(d => {
        setLoggedIn(!!d.loggedIn)
        setProjects(Array.isArray(d.projects) ? d.projects : [])
        if (d.plan) setPlan(d.plan)
        if (d.planEndsAt) setPlanEndsAt(d.planEndsAt)
        if (d.reason === 'migration-pending') setMsg('Project list abhi taiyaar ho rahi hai, thodi der mein dikhegi.')
      })
      .catch(() => setMsg('Project load nahi hue, net jaanch kar dobara kholo.'))
      .finally(() => setLoading(false))
  }, [])

  function downloadProject(p: Project) {
    const text = [
      `Mugtee Project: ${p.title}`,
      `Idea: ${p.prompt}`,
      p.created_at ? `Banaya: ${new Date(p.created_at).toLocaleString('en-IN')}` : '',
      '',
      'Video banane / dobara kholne ke liye: https://mugtee.in/director',
      'Note: Video file Director page se download hoti hai, server par save nahi rehti.',
    ].filter(Boolean).join('\n')
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${(p.title || 'mugtee-project').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'mugtee-project'}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function deleteProject(p: Project) {
    if (!window.confirm(`"${p.title}" delete kar dein? Ye wapas nahi aayega.`)) return
    setDeleting(p.id)
    try {
      const r = await fetch(`/api/projects/panel?id=${encodeURIComponent(p.id)}`, { method: 'DELETE' })
      const d = await r.json()
      if (d.ok) {
        setProjects(prev => prev.filter(x => x.id !== p.id))
        setMsg('Project delete ho gaya.')
      } else {
        setMsg(d.error || 'Delete nahi hua.')
      }
    } catch {
      setMsg('Delete nahi hua, net jaanch karo.')
    } finally {
      setDeleting(null)
    }
  }

  const shown = projects.filter(p =>
    (p.title + ' ' + p.prompt).toLowerCase().includes(search.trim().toLowerCase()),
  )

  return (
    <div style={{ minHeight: '100dvh', background: '#050505', color: '#f5f0e1', fontFamily: 'inherit' }}>
      <MugteeNav />
      <main style={{ maxWidth: 860, margin: '0 auto', padding: '28px 18px 60px' }}>
        <h1 style={{ color: gold, margin: '0 0 6px', fontSize: 30 }}>Mere Projects</h1>
        <p style={{ color: '#cfc8b4', marginTop: 0 }}>
          Apne saare project yahan control karo — kholo, download karo, delete karo.
        </p>

        <section style={{ ...card, display: 'flex', gap: 24, flexWrap: 'wrap', marginBottom: 18 }} aria-label="Credit haal">
          <div>
            <div style={{ color: '#cfc8b4', fontSize: 13 }}>Credit balance</div>
            <div style={{ fontSize: 28, fontWeight: 900, color: gold }}>{credits ?? '—'}</div>
          </div>
          <div>
            <div style={{ color: '#cfc8b4', fontSize: 13 }}>Plan</div>
            <div style={{ fontSize: 20, fontWeight: 800, textTransform: 'capitalize' }}>{plan}</div>
            {planEndsAt && (
              <div style={{ color: '#cfc8b4', fontSize: 13 }}>
                {new Date(planEndsAt).toLocaleDateString('en-IN')} tak
              </div>
            )}
          </div>
          <div>
            <div style={{ color: '#cfc8b4', fontSize: 13 }}>Kul project</div>
            <div style={{ fontSize: 28, fontWeight: 900 }}>{projects.length}</div>
          </div>
          <div style={{ marginLeft: 'auto', alignSelf: 'center', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <a style={goldBtn} href="/director">+ Naya video banao</a>
            <a style={btn} href="/plans">Credit lo</a>
          </div>
        </section>

        {msg && <p role="status" style={{ color: gold }}>{msg}</p>}

        {loading ? (
          <p style={{ color: '#cfc8b4' }}>Project load ho rahe hain…</p>
        ) : !loggedIn ? (
          <section style={card}>
            <h2 style={{ marginTop: 0 }}>Login karo, project yahan dikhenge</h2>
            <p style={{ color: '#cfc8b4' }}>
              Bina login ke project sirf is browser mein rehta hai. Login karne par har project
              aapke account mein save hoga aur yahan se control hoga.
            </p>
            <a style={goldBtn} href="/login">Login karo</a>
          </section>
        ) : projects.length === 0 ? (
          <section style={card}>
            <h2 style={{ marginTop: 0 }}>Abhi koi project nahi hai</h2>
            <p style={{ color: '#cfc8b4' }}>Pehla video banao, project apne aap yahan aa jayega.</p>
            <a style={goldBtn} href="/director">Pehla video free banao</a>
          </section>
        ) : (
          <>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Project khojo…"
              aria-label="Project khojo"
              style={{
                width: '100%', boxSizing: 'border-box', background: '#0d0d0d', color: '#fff',
                border: '1px solid #333', borderRadius: 12, padding: 12, fontSize: 15,
                marginBottom: 14, fontFamily: 'inherit',
              }}
            />
            <div style={{ display: 'grid', gap: 12 }}>
              {shown.map(p => (
                <article key={p.id} style={card}>
                  <h2 style={{ margin: '0 0 4px', fontSize: 18 }}>{p.title || 'Mugtee video'}</h2>
                  <p style={{ color: '#cfc8b4', margin: '0 0 6px' }}>{p.prompt}</p>
                  {p.created_at && (
                    <p style={{ color: '#8a8474', fontSize: 13, margin: '0 0 12px' }}>
                      {new Date(p.created_at).toLocaleString('en-IN')}
                    </p>
                  )}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <a style={goldBtn} href={`/director?idea=${encodeURIComponent(p.prompt)}`}>Kholo</a>
                    <button style={btn} onClick={() => downloadProject(p)}>Download</button>
                    <button
                      style={{ ...btn, color: '#ff9d9d', borderColor: '#5a2b2b' }}
                      disabled={deleting === p.id}
                      onClick={() => deleteProject(p)}
                    >
                      {deleting === p.id ? 'Delete ho raha hai…' : 'Delete'}
                    </button>
                  </div>
                </article>
              ))}
              {shown.length === 0 && <p style={{ color: '#cfc8b4' }}>Is naam ka project nahi mila.</p>}
            </div>
            <p style={{ color: '#8a8474', fontSize: 13, marginTop: 16 }}>
              Download se project file (idea aur jaankari) milti hai. Video file Director page se
              download hoti hai, server par save nahi rehti — video bante hi download kar lo.
            </p>
          </>
        )}
      </main>
    </div>
  )
}
