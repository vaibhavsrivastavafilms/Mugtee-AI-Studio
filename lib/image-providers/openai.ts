import 'server-only'

/**
 * OpenAI image provider — storyboard character lock (Vaibhav, 2 Jan 2027).
 * FLUX/Pollinations character lock nahi rakh pa rahe the, isliye storyboard
 * ka pehla route OpenAI hai. Key sirf server env mein: OPENAI_API_KEY.
 * Model env se badla ja sakta hai: OPENAI_IMAGE_MODEL
 * (default gpt-image-2.6-sunburst — OpenAI ka current detailed-edit model).
 * Reference image ho to /v1/images/edits (character wahi, scene naya),
 * na ho to /v1/images/generations. Key na ho ya fail ho to null —
 * caller purane free route par fallback karega, video rukega nahi.
 */

const DEFAULT_MODEL = 'gpt-image-2.6-sunburst'

export function getOpenAiImageKey(): string | undefined {
  return process.env.OPENAI_API_KEY?.trim() || undefined
}

export function hasOpenAiImageKey(): boolean {
  // OPENAI_IMAGE_ENABLED=0 se turant band (cost control).
  if (process.env.OPENAI_IMAGE_ENABLED?.trim() === '0') return false
  return Boolean(getOpenAiImageKey())
}

export function openAiImageModel(): string {
  return process.env.OPENAI_IMAGE_MODEL?.trim() || DEFAULT_MODEL
}

function sizeForAspect(aspect: '9:16' | '16:9'): string {
  return aspect === '9:16' ? '1024x1536' : '1536x1024'
}

function quality(): string {
  const q = process.env.OPENAI_IMAGE_QUALITY?.trim().toLowerCase()
  return q === 'low' || q === 'high' ? q : 'medium'
}

async function parseImageResponse(res: Response): Promise<Buffer | null> {
  const json = (await res.json().catch(() => null)) as any
  if (!res.ok) {
    console.error('[IMAGE_ERROR] openai', {
      status: res.status,
      msg: String(json?.error?.message || '').slice(0, 200),
    })
    return null
  }
  const b64 = json?.data?.[0]?.b64_json
  if (typeof b64 !== 'string' || !b64) return null
  const buf = Buffer.from(b64, 'base64')
  return buf.length > 5000 ? buf : null
}

/**
 * Storyboard scene image OpenAI se. referenceImage (locked character)
 * diya ho to edits endpoint — character ka chehra/outfit wahi rahega,
 * sirf scene/action badlega. Prompt mein lock niyam caller bhejta hai.
 */
export async function generateOpenAiStoryboardImage(
  prompt: string,
  aspect: '9:16' | '16:9',
  referenceImage?: Buffer | null,
): Promise<Buffer | null> {
  const key = getOpenAiImageKey()
  if (!key || !hasOpenAiImageKey()) return null
  const model = openAiImageModel()
  const size = sizeForAspect(aspect)
  const lockPrompt = referenceImage
    ? `Use the reference image as the exact locked character sheet: keep every character's face, hairstyle, outfit and colours identical to the reference. Do not add, remove or replace any character. New scene: ${prompt}`
    : prompt
  try {
    if (referenceImage && referenceImage.length > 1000) {
      const form = new FormData()
      form.append('model', model)
      form.append('prompt', lockPrompt.slice(0, 4000))
      form.append('size', size)
      form.append('quality', quality())
      form.append('n', '1')
      const mime = referenceImage[0] === 0x89 ? 'image/png'
        : referenceImage.toString('ascii', 0, 4) === 'RIFF' ? 'image/webp' : 'image/jpeg'
      const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg'
      form.append('image[]', new Blob([new Uint8Array(referenceImage)], { type: mime }), `character-reference.${ext}`)
      const res = await fetch('https://api.openai.com/v1/images/edits', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}` },
        body: form,
        signal: AbortSignal.timeout(180_000),
      })
      return await parseImageResponse(res)
    }
    const res = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model, prompt: lockPrompt.slice(0, 4000), size, quality: quality(), n: 1,
      }),
      signal: AbortSignal.timeout(180_000),
    })
    return await parseImageResponse(res)
  } catch (err) {
    console.error('[IMAGE_ERROR] openai fetch', err)
    return null
  }
}
