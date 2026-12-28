'use client'
import { useCallback, useEffect, useState } from 'react'

interface Ticket {
  id: string
  email: string | null
  category: string
  message: string
  agent_reply: string
  admin_reply: string | null
  status: 'open' | 'answered' | 'escalated' | 'closed'
  created_at: string
}

const STATUS_LABEL: Record<Ticket['status'], string> = {
  open: 'Khula',
  answered: 'Jawab gaya',
  escalated: 'Vaibhav ke paas',
  closed: 'Band',
}
const STATUS_COLOR: Record<Ticket['status'], string> = {
  open: '#f59e0b',
  answered: '#22c55e',
  escalated: '#ef4444',
  closed: '#6b7280',
}

export default function SupportDashboardPage() {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [counts, setCounts] = useState({ open: 0, answered: 0, escalated: 0, closed: 0 })
  const [filter, setFilter] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [replyDraft, setReplyDraft] = useState<Record<string, string>>({})

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/support${filter ? `?status=${filter}` : ''}`)
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.ok) {
        setError(
          res.status === 401
            ? 'Pehle login karo, ye dashboard sirf admin ke liye hai.'
            : res.status === 403
              ? 'Ye dashboard sirf admin ke liye hai.'
              : data?.detail || 'Ticket abhi nahi aa paye. Migration 0081 Supabase mein chalana baaki ho sakta hai.',
        )
        setTickets([])
      } else {
        setError('')
        setTickets(data.tickets ?? [])
        setCounts(data.counts ?? counts)
      }
    } catch {
      setError('Net ki dikkat hai, phir try karo.')
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter])

  useEffect(() => { load() }, [load])

  async function patch(id: string, body: Record<string, unknown>) {
    await fetch('/api/support', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...body }),
    }).catch(() => null)
    load()
  }

  return (
    <main style={{ minHeight: '100vh', background: '#0a0a0a', color: '#f5f0e1', fontFamily: 'system-ui', padding: '24px 16px 48px' }}>
      <div style={{ maxWidth: 860, margin: '0 auto', display: 'grid', gap: 16 }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h1 style={{ color: '#d4af37', margin: '0 0 4px', fontSize: 26 }}>Customer Service Dashboard</h1>
            <p style={{ margin: 0, color: '#cbbf9d' }}>Complaint, agent ka jawab aur haal — sab yahi. Paisa refund yahan se nahi hota, woh Vaibhav Razorpay par khud karega.</p>
          </div>
          <button onClick={load} style={{ background: '#d4af37', color: '#111', border: 0, borderRadius: 999, padding: '10px 18px', fontWeight: 900, cursor: 'pointer' }}>
            Refresh
          </button>
        </header>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(['', 'escalated', 'open', 'answered', 'closed'] as const).map((f) => (
            <button
              key={f || 'all'}
              onClick={() => setFilter(f)}
              style={{
                background: filter === f ? '#d4af37' : '#1e1e1e',
                color: filter === f ? '#111' : '#f5f0e1',
                border: '1px solid #d4af37', borderRadius: 999, padding: '8px 14px', fontWeight: 800, cursor: 'pointer',
              }}
            >
              {f === '' ? `Sab (${tickets.length})` : `${STATUS_LABEL[f]} (${counts[f]})`}
            </button>
          ))}
        </div>

        {error && <p style={{ background: '#2a1414', border: '1px solid #ef4444', borderRadius: 12, padding: 14, margin: 0 }}>{error}</p>}
        {loading && <p style={{ color: '#cbbf9d' }}>Ticket aa rahe hain…</p>}
        {!loading && !error && tickets.length === 0 && (
          <p style={{ color: '#cbbf9d' }}>Abhi koi ticket nahi hai. User /support par likhega to yahi dikhega.</p>
        )}

        {tickets.map((t) => (
          <article key={t.id} style={{ background: '#111', border: '1px solid #2a2a2a', borderRadius: 16, padding: 16, display: 'grid', gap: 8 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ background: STATUS_COLOR[t.status], color: '#111', borderRadius: 999, padding: '3px 10px', fontWeight: 900, fontSize: 13 }}>
                {STATUS_LABEL[t.status]}
              </span>
              <span style={{ color: '#d4af37', fontWeight: 800 }}>{t.category}</span>
              <span style={{ color: '#8a7f63', fontSize: 13 }}>
                {new Date(t.created_at).toLocaleString('en-IN')} {t.email ? `· ${t.email}` : '· bina login'}
              </span>
            </div>
            <p style={{ margin: 0, lineHeight: 1.5 }}><strong>User:</strong> {t.message}</p>
            <p style={{ margin: 0, lineHeight: 1.5, color: '#cbbf9d' }}><strong>Agent:</strong> {t.agent_reply}</p>
            {t.admin_reply && (
              <p style={{ margin: 0, lineHeight: 1.5, color: '#86efac' }}><strong>Team:</strong> {t.admin_reply}</p>
            )}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                value={replyDraft[t.id] ?? ''}
                onChange={(e) => setReplyDraft((d) => ({ ...d, [t.id]: e.target.value }))}
                placeholder="Team ka jawab likho"
                aria-label="Team ka jawab"
                style={{ flex: 1, minWidth: 180, background: '#1e1e1e', color: '#fff', border: '1px solid #333', borderRadius: 10, padding: 10 }}
              />
              <button
                onClick={() => { patch(t.id, { adminReply: replyDraft[t.id] ?? '' }); setReplyDraft((d) => ({ ...d, [t.id]: '' })) }}
                style={{ background: '#d4af37', color: '#111', border: 0, borderRadius: 10, padding: '10px 14px', fontWeight: 900, cursor: 'pointer' }}
              >
                Jawab jodo
              </button>
              {t.status !== 'closed' && (
                <button onClick={() => patch(t.id, { status: 'closed' })} style={{ background: '#222', color: '#fff', border: '1px solid #444', borderRadius: 10, padding: '10px 14px', fontWeight: 800, cursor: 'pointer' }}>
                  Band karo
                </button>
              )}
              {t.status !== 'escalated' && t.status !== 'closed' && (
                <button onClick={() => patch(t.id, { status: 'escalated' })} style={{ background: '#2a1414', color: '#fca5a5', border: '1px solid #ef4444', borderRadius: 10, padding: '10px 14px', fontWeight: 800, cursor: 'pointer' }}>
                  Vaibhav ko bhejo
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </main>
  )
}
