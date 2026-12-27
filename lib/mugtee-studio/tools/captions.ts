// Faster-Whisper caption hisaab — worker se aaye shabd timing ko
// caption cue (SRT/VTT) mein badalna. Worker na ho to script se
// andaaz timing banti hai aur woh 'andaaz' saaf likha rehta hai.

export interface WordTiming { word: string; start: number; end: number }
export interface Cue { start: number; end: number; text: string }

export function cuesFromWords(words: WordTiming[], maxWords = 4, maxSec = 2.2): Cue[] {
  const cues: Cue[] = []
  let cur: WordTiming[] = []
  const flush = () => {
    if (!cur.length) return
    cues.push({ start: cur[0].start, end: cur[cur.length - 1].end,
      text: cur.map(w => w.word.trim()).join(' ') })
    cur = []
  }
  for (const w of words) {
    if (cur.length && (cur.length >= maxWords || w.end - cur[0].start > maxSec)) flush()
    cur.push(w)
  }
  flush()
  return cues
}

export function toSrt(cues: Cue[]): string {
  return cues.map((c, i) =>
    `${i + 1}\n${ts(c.start, ',')} --> ${ts(c.end, ',')}\n${c.text}\n`).join('\n')
}

export function toVtt(cues: Cue[]): string {
  return 'WEBVTT\n\n' + cues.map(c =>
    `${ts(c.start, '.')} --> ${ts(c.end, '.')}\n${c.text}\n`).join('\n')
}

export function whisperWorkerRequest(audioUrl: string, language = 'hi') {
  return { audio_url: audioUrl, language, word_timestamps: true,
    model: process.env.FASTER_WHISPER_MODEL || 'small', vad_filter: true }
}

export function parseWhisperWords(payload: unknown): WordTiming[] {
  const segs = (payload as { segments?: unknown[] })?.segments || []
  const out: WordTiming[] = []
  for (const s of segs as { words?: { word: string; start: number; end: number }[] }[]) {
    for (const w of s.words || []) {
      if (typeof w.start === 'number' && typeof w.end === 'number')
        out.push({ word: String(w.word), start: w.start, end: w.end })
    }
  }
  return out
}

function ts(sec: number, sep: string) {
  const ms = Math.max(0, Math.round(sec * 1000))
  const h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000)
  const s = Math.floor(ms % 60000 / 1000), x = ms % 1000
  const p = (n: number, l = 2) => String(n).padStart(l, '0')
  return `${p(h)}:${p(m)}:${p(s)}${sep}${p(x, 3)}`
}
