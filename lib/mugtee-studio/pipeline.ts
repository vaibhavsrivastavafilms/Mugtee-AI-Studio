// Mugtee Director pipeline — deterministic, koi paid API nahi.
// Ek line -> script -> scene breakdown -> storyboard prompt -> timeline.
import { writeScript } from './script-engine'
import type { DocumentaryMeta } from './documentary'
export { VIDEO_CREDIT_COST, QUALITY_OPTIONS, creditPreview, normalizeQuality, qualityDims } from './render-plan'
export type { RenderMode, PlanId, VideoQuality, CreditPreview } from './render-plan'
export type { DocumentaryMeta, DocumentaryChapter } from './documentary'
export { VIDEO_TYPES, DEFAULT_VIDEO_TYPE, videoTypeById, normalizeVideoType } from './video-types'
export type { VideoType, VideoTypeId } from './video-types'
export type Mode = 'video' | 'series' | 'ad' | 'trend' | 'documentary'
export interface CharacterLock { name: string; look: string; voice: string; lookEn?: string }
export interface Scene {
  id: number; title: string; voiceLine: string; visual: string
  imagePrompt: string; durationSec: number; status: 'ready' | 'redo'
  /** Documentary mein scene kis chapter ka hai aur B-roll kis type ka. */
  chapter?: string; visualType?: string
}
export interface Plan {
  mode: Mode; title: string; hook: string; scenes: Scene[]
  totalSec: number; credits: number; animationCredits?: number; character: CharacterLock
  seriesDays?: string[]; caption: string; hashtags: string[]
  angle?: string; topic?: string; seed?: number
  /** Sirf documentary mode mein: chapter, research checklist, credit. */
  documentary?: DocumentaryMeta
  /** Script kisne likhi — 'gemini' ya 'mugtee-script-engine', sachchai ke liye. */
  brain?: string
  /** User ka chuna video type — 2d-cartoon, 3d-pixar, realistic… */
  videoType?: string
}
// Video ka hisaab saaf hai (27 Dec 2026 costing): 1 video = lagbhag 35 second.
// Animation video = 270 credit, storyboard-motion video = 35 credit.
export const PLANS = [
  { id: 'free', name: 'Free', price: 0, credits: 35, tagline: 'Pehla video free, watermark ke saath',
    total: 'Kul 1 video', mix: '1 storyboard-motion video · Animation video: 0', alt: 'Sirf pehla video free hai',
    features: ['Kul 1 video (pehla video free)', '1 animation video (Wan quota; fallback storyboard-motion)', '1080p tak export, watermark ke saath', 'Hindi voice'] },
  { id: 'creator', name: 'Creator', price: 499, credits: 400, tagline: 'Animation ke saath kul 4 video / 30 din, bina watermark',
    total: 'Kul 4 video / 30 din', mix: '1 animation video + 3 storyboard-motion video', alt: 'Sirf storyboard-motion lo to kul 11 video / 30 din',
    features: ['400 credits / 30 din', 'Kul 4 video: 1 animation + 3 storyboard-motion', 'Sirf storyboard-motion lo to kul 11 video', 'Credits rollover, barbaad nahi', '1080p tak, bina watermark', 'Character Lock (3 character)', 'Series mode'] },
  { id: 'studio', name: 'Studio', price: 1499, credits: 1200, tagline: 'Animation ke saath kul 14 video / 30 din + priority',
    total: 'Kul 14 video / 30 din', mix: '3 animation video + 11 storyboard-motion video', alt: 'Sirf storyboard-motion lo to kul 34 video / 30 din',
    features: ['1,200 credits / 30 din', 'Kul 14 video: 3 animation + 11 storyboard-motion', 'Sirf storyboard-motion lo to kul 34 video', 'Credits rollover, barbaad nahi', 'Character Lock unlimited', 'Priority queue', 'Ad mode + Trend agent', 'Team review'] },
] as const
export const CREDIT_COST = { sceneImage: 10, sceneVideo: 80, voicePerScene: 5, music: 20 }
// Script engine: har baar alag script, topic ke hisaab se character.
export function makePlan(ideaRaw: string, mode: Mode, character: CharacterLock, aspect: '9:16' | '16:9' = '9:16', seed?: number): Plan {
  return writeScript(ideaRaw, mode, { character, aspect, seed })
}
export function toSrt(plan: Plan): string {
  let t = 0
  const fmt = (s: number) => `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')},000`
  return plan.scenes.map((s, i) => { const a = fmt(t); t += s.durationSec; return `${i + 1}\n${a} --> ${fmt(t)}\n${s.voiceLine}\n` }).join('\n')
}
export const TREND_TOPICS = [
  'Paise bachane ki 3 galtiyan jo har ghar karta hai',
  'Phone ki battery jaldi khatm kyun hoti hai',
  'Subah ki ek aadat jo din badal de',
  'Bachcho ke liye 30 second ki seekh wali kahani',
  'Dukaan ke liye customer laane ka sasta tareeka',
]
