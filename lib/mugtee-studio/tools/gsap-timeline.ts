// GSAP caption timeline — shabd-shabd pop animation ka spec + JS.
// HyperFrames composition aur browser preview dono yahi spec use karte
// hain, taaki caption ki lay har jagah ek jaisi rahe.

export interface CaptionWord { shabd: string; start: number; end: number }
export interface GsapStep {
  target: string; start: number; duration: number
  from: Record<string, number>; to: Record<string, number>; ease: string
}

export function captionTimeline(words: CaptionWord[]): GsapStep[] {
  return words.map((w, i) => ({
    target: `.cap-w${i}`,
    start: round(w.start),
    duration: Math.max(0.12, Math.min(0.35, round(w.end - w.start))),
    from: { opacity: 0, y: 24, scale: 0.85 },
    to: { opacity: 1, y: 0, scale: 1 },
    ease: 'back.out(1.7)',
  }))
}

export function gsapScript(words: CaptionWord[], timelineVar = 'tl'): string {
  const steps = captionTimeline(words)
    .map(s => `${timelineVar}.fromTo(${JSON.stringify(s.target)},${JSON.stringify(s.from)},` +
      `{...${JSON.stringify(s.to)},duration:${s.duration},ease:${JSON.stringify(s.ease)}},${s.start});`)
    .join('\n')
  return `const ${timelineVar} = gsap.timeline({ paused: true });\n${steps}\n` +
    `window.__timelines = window.__timelines || {};\n` +
    `window.__timelines.main = ${timelineVar};`
}

export function wordsFromText(text: string, startSec: number, durationSec: number): CaptionWord[] {
  const parts = text.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return []
  const per = durationSec / parts.length
  return parts.map((shabd, i) => ({
    shabd, start: round(startSec + i * per), end: round(startSec + (i + 1) * per),
  }))
}

function round(n: number) { return Math.round(n * 1000) / 1000 }
