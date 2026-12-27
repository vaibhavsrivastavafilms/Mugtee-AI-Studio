import { NextResponse } from 'next/server'
import { MUGTEE_MODELS, modelStatuses } from '@/lib/mugtee-studio/model-registry'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// MITO-class model list — Director UI / jaanch ke liye.
// Sirf naam, kind aur key hai/nahi. Key ki value, endpoint aur
// env naam kabhi bahar nahi jaate.
export async function GET() {
  const statuses = new Map(modelStatuses().map((s) => [s.id, s.status]))
  return NextResponse.json({
    paidEnabled: process.env.PAID_ANIMATION_API_ENABLED === '1',
    models: MUGTEE_MODELS.map((m) => ({
      id: m.id,
      label: m.label,
      kind: m.kind,
      provider: m.provider,
      status: statuses.get(m.id),
      costNote: m.costNote,
    })),
  })
}
