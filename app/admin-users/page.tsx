'use client'
import { useEffect, useState } from 'react'
type U = { id: string; email: string; name: string; provider: string; createdAt: string; lastLogin: string | null; plan: string; credits: number | null; videos: number }
export default function AdminUsers() {
  const [data, setData] = useState<any>(null); const [err, setErr] = useState(''); const [q, setQ] = useState(''); const [plan, setPlan] = useState('ALL')
  useEffect(() => { fetch('/api/admin/users').then(async r => { const d = await r.json(); r.ok ? setData(d) : setErr(d.error) }) }, [])
  const users: U[] = (data?.users || []).filter((u: U) =>
    (plan === 'ALL' || u.plan === plan) && (u.email + u.name).toLowerCase().includes(q.toLowerCase()))
  function csv() {
    const rows = [['email', 'name', 'provider', 'plan', 'videos', 'created', 'last_login'],
      ...users.map(u => [u.email, u.name, u.provider, u.plan, u.videos, u.createdAt, u.lastLogin || ''])]
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv' }))
    a.download = 'mugtee-users.csv'; a.click()
  }
  const card: React.CSSProperties = { background: '#141414', border: '1px solid #2a2a2a', borderRadius: 14, padding: 16 }
  return (
    <main style={{ background: '#0a0a0a', color: '#f5f0e1', minHeight: '100vh', padding: 20, fontFamily: 'system-ui' }}>
      <h1 style={{ color: '#d4af37' }}>Mugtee Admin — Users</h1>
      {err && <p style={{ color: '#ff9d9d' }}>{err}</p>}
      {!data && !err && <p>Load ho raha hai…</p>}
      {data && <>
        <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', marginBottom: 16 }}>
          {[['Kul user', data.total], ['Aaj naye', data.newToday], ['Google login', data.google], ['Email login', data.email]]
            .map(([k, v]) => <div key={k as string} style={card}><div style={{ fontSize: 32, fontWeight: 900, color: '#d4af37' }}>{v as number}</div>{k as string}</div>)}
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          <input placeholder="Email ya naam search karo" value={q} onChange={e => setQ(e.target.value)}
            style={{ flex: 1, minWidth: 200, background: '#141414', color: '#fff', border: '1px solid #333', borderRadius: 10, padding: 12 }} />
          <select value={plan} onChange={e => setPlan(e.target.value)} style={{ background: '#141414', color: '#fff', borderRadius: 10, padding: 12 }}>
            <option>ALL</option><option>FREE</option><option>PRO_TRIAL</option><option>PRO</option>
          </select>
          <button onClick={csv} style={{ background: '#d4af37', color: '#111', border: 0, borderRadius: 10, padding: '12px 18px', fontWeight: 800 }}>CSV download</button>
        </div>
        <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead><tr>{['Email', 'Naam', 'Login', 'Plan', 'Credits', 'Video', 'Aaya kab', 'Last login'].map(h => <th key={h} style={{ textAlign: 'left', padding: 8, color: '#d4af37' }}>{h}</th>)}</tr></thead>
          <tbody>{users.map(u => <tr key={u.id} style={{ borderTop: '1px solid #222' }}>
            <td style={{ padding: 8 }}>{u.email}</td><td style={{ padding: 8 }}>{u.name}</td><td style={{ padding: 8 }}>{u.provider}</td>
            <td style={{ padding: 8 }}>{u.plan}</td><td style={{ padding: 8 }}>{u.credits ?? '—'}</td><td style={{ padding: 8 }}>{u.videos}</td>
            <td style={{ padding: 8 }}>{new Date(u.createdAt).toLocaleDateString('en-IN')}</td>
            <td style={{ padding: 8 }}>{u.lastLogin ? new Date(u.lastLogin).toLocaleString('en-IN') : 'kabhi nahi'}</td>
          </tr>)}</tbody>
        </table></div>
        <p style={{ color: '#999' }}>Password kabhi nahi dikhta — Supabase mein bhi nahi, yahan bhi nahi.</p>
      </>}
    </main>
  )
}
