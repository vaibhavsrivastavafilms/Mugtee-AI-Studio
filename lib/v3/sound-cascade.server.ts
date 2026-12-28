import 'server-only'

import { logError } from '@/lib/workspace/validation'

export type V7SoundEffect = {
  name: string
  url: string
  startSec?: number
}

export type SoundCascadeResult = {
  sfx: V7SoundEffect[]
  provider: 'pollinations' | 'none'
}

function inferSceneAmbience(scene: { location?: string; action?: string }): string[] {
  const text = `${scene.location ?? ''} ${scene.action ?? ''}`.toLowerCase()
  const cues: string[] = []

  if (/rain|monsoon|storm|wet/.test(text)) cues.push('rain ambience', 'thunder distant')
  if (/wind|breeze|storm/.test(text)) cues.push('wind through trees')
  if (/restaurant|dining|kitchen|cafe|table/.test(text)) cues.push('restaurant ambience', 'kitchen sizzle')
  if (/crowd|street|city|market/.test(text)) cues.push('crowd murmur', 'urban ambience')
  if (/door|entrance|exit/.test(text)) cues.push('door open close')
  if (/footstep|walk|run/.test(text)) cues.push('footsteps on floor')
  if (/impact|crash|slam/.test(text)) cues.push('cinematic impact')

  if (cues.length === 0) cues.push('subtle cinematic room tone')
  return cues.slice(0, 3)
}

async function synthesizePollinationsSfx(prompt: string): Promise<string | null> {
  try {
    const { readPollinationsApiKeyFromEnv } = await import('@/lib/pollinations/key-diagnostics-core')
    if (!readPollinationsApiKeyFromEnv()) return null
    const { fetchPollinationsSfxBuffer } = await import('@/lib/pollinations/audio.server')
    const result = await fetchPollinationsSfxBuffer({ prompt })
    if (!result) return null
    return `data:audio/mpeg;base64,${result.buffer.toString('base64')}`
  } catch (err) {
    logError('sound-cascade.pollinations', err)
    return null
  }
}

/** Pollinations SFX → scene-mapped SFX list. Never throws or blocks the pipeline. */
export async function generateV7SoundEffects(params?: {
  scenes?: Array<{ location?: string; action?: string; sceneNumber?: number }>
}): Promise<SoundCascadeResult> {
  const scenes = params?.scenes ?? []
  const sfx: V7SoundEffect[] = []
  let usedPollinations = false

  if (scenes.length > 0) {
    for (const scene of scenes) {
      const prompts = inferSceneAmbience(scene).slice(0, 2)
      for (const prompt of prompts) {
        const pollinationsUrl = await synthesizePollinationsSfx(prompt)
        if (pollinationsUrl) {
          usedPollinations = true
          sfx.push({
            name: prompt,
            url: pollinationsUrl,
            startSec: scene.sceneNumber ? Math.max(0, (scene.sceneNumber - 1) * 4) : sfx.length * 4,
          })
          continue
        }
      }
    }
  } else {
    const prompts = ['cinematic foley transition']
    for (const prompt of prompts) {
      const pollinationsUrl = await synthesizePollinationsSfx(prompt)
      if (pollinationsUrl) {
        usedPollinations = true
        sfx.push({ name: prompt, url: pollinationsUrl })
        continue
      }
    }
  }

  const provider: SoundCascadeResult['provider'] =
    sfx.length === 0 ? 'none' : usedPollinations ? 'pollinations' : 'none'

  return { sfx, provider }
}
