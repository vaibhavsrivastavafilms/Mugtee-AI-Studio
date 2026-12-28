// ads.txt — sahi AdSense account pakka hone par hi seller line aayegi.
// Vaibhav, 28 Dec 2026: mugtee.in ka AdSense mugtee AI Studio wale
// Gmail par banega. Tab tak galat account ka purana code nahi dikhayenge.
// Vercel mein NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-... set karte hi
// yahan sahi DIRECT line apne aap ban jayegi. Account band/apply
// is file se nahi hota.
export const dynamic = 'force-dynamic'

export function GET() {
  const raw = process.env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim() || ''
  const publisher = /^ca-pub-\d+$/.test(raw) ? raw.replace(/^ca-/, '') : ''
  const body = publisher
    ? `google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n`
    : '# Mugtee ads.txt taiyaar hai. Sahi AdSense publisher ID set hone par seller line yahan aayegi.\n'
  return new Response(body, {
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' },
  })
}
