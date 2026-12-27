// Mugtee Director pipeline — deterministic, koi paid API nahi.
// Ek line -> script -> scene breakdown -> storyboard prompt -> timeline.
import { writeScript } from './script-engine'
export type Mode = 'video' | 'series' | 'ad' | 'trend'
export interface CharacterLock { name: string; look: string; voice: string; lookEn?: string }
export interface Scene {
  id: number; title: string; voiceLine: string; visual: string
  imagePrompt: string; durationSec: number; status: 'ready' | 'redo'
}
export interface Plan {
  mode: Mode; title: string; hook: string; scenes: Scene[]
  totalSec: number; credits: number; character: CharacterLock
  seriesDays?: string[]; caption: string; hashtags: string[]
  angle?: string; topic?: string; seed?: number
}
export const PLANS = [
  { id: 'free', name: 'Free', price: 0, credits: 500, tagline: 'Pehla video free, watermark ke saath', features: ['500 credits', '1 video free', '720p export', 'Hindi voice'] },
  { id: 'creator', name: 'Creator', price: 499, credits: 5000, tagline: 'Roz ek video, bina watermark', features: ['5,000 credits / mahina', 'Credits rollover', '1080p, bina watermark', 'Character Lock (3 character)', 'Series mode'] },
  { id: 'studio', name: 'Studio', price: 1499, credits: 20000, tagline: 'Series + priority + unlimited lock', features: ['20,000 credits / mahina', 'Character Lock unlimited', 'Priority queue', 'Ad mode + Trend agent', 'Team review'] },
] as const
export const CREDIT_COST = { sceneImage: 10, sceneVideo: 80, voicePerScene: 5, music: 20 }
// Script engine: har baar alag script, topic ke hisaab se character.
export function makePlan(ideaRaw: string, mode: Mode, character: CharacterLock, aspect: '9:16' | '16:9' = '9:16', seed?: number): Plan {
  return writeScript(ideaRaw, mode, { character, aspect, seed })
}
export function toSrt(plan: Plan): string {
  let t = 0
  const fmt = (s: number) => `00:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')},000`
  return plan.scenes.map((s, i) => { const a = fmt(t); t += s.durationSec; return `${i + 1}\n${a} --> ${fmt(t)}\n${s.voiceLine}\n` }).join('\n')
}
export const TREND_TOPICS = [
  'Paise bachane ki 3 galtiyan jo har ghar karta hai',
  'Phone ki battery jaldi khatm kyun hoti hai',
  'Subah ki ek aadat jo din badal de',
  'Bachcho ke liye 30 second ki seekh wali kahani',
  'Dukaan ke liye customer laane ka sasta tareeka',
]
