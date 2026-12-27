// Auto-Editor hisaab — chuppi kaatna. Worker ho to asal auto-editor
// CLI chalega; na ho to yahi hisaab FFmpeg silencedetect ke output se
// keep-range bana kar FFmpeg trim filter deta hai. Dono raaste ek hi
// plan use karte hain, isliye natija ek jaisa rehta hai.

export interface Range { start: number; end: number }

export function parseSilencedetect(stderr: string, totalSec: number): Range[] {
  const silences: Range[] = []
  let start: number | null = null
  for (const line of stderr.split('\n')) {
    const s = line.match(/silence_start:\s*([\d.]+)/)
    const e = line.match(/silence_end:\s*([\d.]+)/)
    if (s) start = parseFloat(s[1])
    if (e && start !== null) { silences.push({ start, end: parseFloat(e[1]) }); start = null }
  }
  if (start !== null) silences.push({ start, end: totalSec })
  return silences
}

export function keepRanges(silences: Range[], totalSec: number, padSec = 0.12): Range[] {
  const keep: Range[] = []
  let cursor = 0
  for (const sil of [...silences].sort((a, b) => a.start - b.start)) {
    const end = Math.min(totalSec, sil.start + padSec)
    if (end > cursor + 0.05) keep.push({ start: r(cursor), end: r(end) })
    cursor = Math.max(cursor, sil.end - padSec)
  }
  if (totalSec > cursor + 0.05) keep.push({ start: r(cursor), end: r(totalSec) })
  return keep.length ? keep : [{ start: 0, end: totalSec }]
}

export function autoEditorArgs(input: string, output: string, marginSec = 0.2): string[] {
  return [input, '--edit', 'audio:threshold=0.04', '--margin', `${marginSec}s`,
    '--no-open', '-o', output]
}

export function ffmpegTrimFilter(keep: Range[]): string {
  // select+aselect se keep-range jodna; timestamps reset ke saath.
  const expr = keep.map(k => `between(t,${k.start},${k.end})`).join('+')
  return `[0:v]select='${expr}',setpts=N/FRAME_RATE/TB[v];` +
    `[0:a]aselect='${expr}',asetpts=N/SR/TB[a]`
}

export function silencedetectArgs(input: string, noiseDb = -35, minSec = 0.35): string[] {
  return ['-i', input, '-af', `silencedetect=noise=${noiseDb}dB:d=${minSec}`, '-f', 'null', '-']
}

function r(n: number) { return Math.round(n * 1000) / 1000 }
