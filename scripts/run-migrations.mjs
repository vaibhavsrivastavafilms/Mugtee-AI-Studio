// Naye Supabase mein migrations chalao.
// Chahiye: SUPABASE_ACCESS_TOKEN (dashboard > account > access tokens) env mein.
// Bina token ke: supabase/RUN_IN_SQL_EDITOR.sql ko SQL Editor mein paste karo.
import fs from 'fs'; import path from 'path'
const ref = process.env.SUPABASE_PROJECT_REF || 'qfmkycvfdfymeoxsdhbo'
const token = process.env.SUPABASE_ACCESS_TOKEN
if (!token) { console.error('SUPABASE_ACCESS_TOKEN env mein nahi hai. SQL Editor wala raasta use karo: supabase/RUN_IN_SQL_EDITOR.sql'); process.exit(1) }
const dir = path.join(process.cwd(), 'supabase/migrations')
const files = fs.readdirSync(dir).filter(f => f.endsWith('.sql')).sort()
for (const f of files) {
  const sql = fs.readFileSync(path.join(dir, f), 'utf8')
  const r = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: sql }),
  })
  console.log(f, r.ok ? 'OK' : `FAIL ${r.status} ${(await r.text()).slice(0, 200)}`)
  if (!r.ok) process.exit(1)
}
console.log('Saari migrations ho gayi.')
