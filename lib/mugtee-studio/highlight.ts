// Highlight chunna: scene change + zor ki awaaz/hansi wale hisse sabse upar.
export interface Moment { start: number; score: number; reason: string }
export function pickMoments(duration: number, sceneTimes: number[], loudTimes: number[], targetSec = 45, clipSecIn = 6): Moment[] {
  const clipSec = Math.max(1, Math.min(clipSecIn, Math.floor(duration) || clipSecIn))
  const cand = new Map<number, Moment>()
  const add = (t: number, score: number, reason: string) => {
    const start = Math.max(0, Math.min(Math.max(0, duration - clipSec), Math.floor(t)))
    const old = cand.get(start)
    cand.set(start, { start, score: (old?.score || 0) + score, reason: old ? `${old.reason}+${reason}` : reason })
  }
  sceneTimes.forEach(t => add(t, 2, 'scene'))
  loudTimes.forEach(t => add(t, 3, 'zor-awaaz'))
  if (!cand.size) for (let t = 0; t + clipSec <= duration; t += clipSec) add(t, 1, 'barabar-hissa')
  const sorted = [...cand.values()].sort((a, b) => b.score - a.score)
  const picked: Moment[] = []
  for (const m of sorted) {
    if (picked.length * clipSec >= targetSec) break
    if (picked.some(p => Math.abs(p.start - m.start) < clipSec)) continue
    picked.push(m)
  }
  if (!picked.length) picked.push({ start: 0, score: 1, reason: 'shuruaat' })
  return picked.sort((a, b) => a.start - b.start)
}
