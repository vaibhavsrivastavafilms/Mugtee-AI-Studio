import 'server-only'
import {
  MUGTEE_MODELS, findModel, modelKeyPresent, modelStatuses,
  type MugteeModel,
} from './model-registry'

// MITO-class model adapter — ek hi generic raasta sab provider ke liye.
// Paisa suraksha (Vaibhav lock): PAID_ANIMATION_API_ENABLED=1 aur us
// model ki key server env mein — dono ho tabhi call hoga. Warna turant
// null + sachchai wala reason, koi network call nahi, paisa zero.
// Key sirf Authorization header mein jaati hai, kabhi log/response mein nahi.

export function paidModelsEnabled(): boolean {
  return process.env.PAID_ANIMATION_API_ENABLED === '1'
}

/** Koi bhi video model key ke saath taiyaar hai kya (health ke liye). */
export function anyVideoModelConfigured(): boolean {
  return MUGTEE_MODELS
    .filter((m) => m.kind === 'video')
    .some((m) => modelKeyPresent(m))
}

/** Health/UI ke liye summary — naam aur hai/nahi, secret kabhi nahi. */
export function modelRegistrySummary(): string {
  const all = modelStatuses()
  const ready = all.filter((m) => m.status === 'configured')
  const names = ready.map((m) => m.id).join(',')
  return `${ready.length}/${all.length}-configured${names ? ':' + names : ''}` +
    (paidModelsEnabled() ? '' : ' (paid-band)')
}

export interface ModelVideoInput {
  prompt: string
  image: Buffer
  durationSec: number
  aspect: '9:16' | '16:9'
  characterLock: string
}

export interface ModelVideoResult {
  buffer: Buffer | null
  reason: string
  modelId: string
  paidApiUsed: boolean
}

function modelEndpoint(model: MugteeModel): string | null {
  const override = model.envUrl ? process.env[model.envUrl]?.trim() : ''
  return override || model.defaultEndpoint || null
}

function modelKey(model: MugteeModel): string | null {
  for (const name of model.envKeys) {
    const v = process.env[name]?.trim()
    if (v) return v
  }
  return null
}

/**
 * Chune hue video model se ek scene animate karo.
 * Model na mile / paid band / key na ho / endpoint na ho = buffer null,
 * reason mein sach, paidApiUsed false — caller storyboard-motion
 * fallback chalega aur credit farak wapas karega.
 */
export async function animateWithModel(
  modelId: string,
  input: ModelVideoInput,
  timeoutMs = 240000,
): Promise<ModelVideoResult> {
  const model = findModel(modelId)
  if (!model || model.kind !== 'video') {
    return { buffer: null, reason: `model '${modelId}' registry mein nahi hai`, modelId, paidApiUsed: false }
  }
  if (!paidModelsEnabled()) {
    return { buffer: null, reason: `${model.label} paid API band hai (PAID_ANIMATION_API_ENABLED=0), paisa zero`, modelId: model.id, paidApiUsed: false }
  }
  const key = modelKey(model)
  if (!key) {
    return { buffer: null, reason: `${model.label} ki key server env mein nahi lagi (${model.envKeys.join(' / ')})`, modelId: model.id, paidApiUsed: false }
  }
  const endpoint = modelEndpoint(model)
  if (!endpoint) {
    return { buffer: null, reason: `${model.label} ka endpoint env mein nahi laga (${model.envUrl || 'endpoint'})`, modelId: model.id, paidApiUsed: false }
  }
  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), timeoutMs)
    let r: Response
    try {
      r = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: model.id,
          prompt: input.prompt,
          imageBase64: input.image.toString('base64'),
          durationSec: input.durationSec,
          aspect: input.aspect,
          characterLock: input.characterLock,
        }),
        signal: ctrl.signal,
      })
    } finally {
      clearTimeout(t)
    }
    if (!r.ok) {
      return { buffer: null, reason: `${model.label} API se video nahi mila (${r.status}) — storyboard-motion fallback, credit farak wapas`, modelId: model.id, paidApiUsed: false }
    }
    const out = await r.json().catch(() => null) as any
    if (out?.videoBase64) {
      const buf = Buffer.from(String(out.videoBase64), 'base64')
      if (buf.length > 10000) return { buffer: buf, reason: `animated: ${model.label} API`, modelId: model.id, paidApiUsed: true }
    }
    const videoUrl = out?.videoUrl || out?.url || out?.output_url
    if (videoUrl) {
      const dl = await fetch(String(videoUrl), { signal: AbortSignal.timeout(120000) }).catch(() => null)
      if (dl?.ok) {
        const buf = Buffer.from(await dl.arrayBuffer())
        if (buf.length > 10000) return { buffer: buf, reason: `animated: ${model.label} API`, modelId: model.id, paidApiUsed: true }
      }
    }
    return { buffer: null, reason: `${model.label} API jawab mein video nahi tha — storyboard-motion fallback, credit farak wapas`, modelId: model.id, paidApiUsed: false }
  } catch (e: any) {
    return { buffer: null, reason: `${model.label} API fail: ` + String(e?.message || e).slice(0, 120) + ' — storyboard-motion fallback', modelId: model.id, paidApiUsed: false }
  }
}
