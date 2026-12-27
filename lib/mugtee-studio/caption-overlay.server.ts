import fs from 'fs'
import os from 'os'
import path from 'path'
import { CAPTION_FONT_BUFFERS } from './caption-fonts'

// Live server (ffmpeg-static) ke FFmpeg mein drawtext filter nahi hai
// (libfreetype missing), isliye caption text FFmpeg se nahi likhte.
// Yahan poori frame-size ki transparent PNG banti hai — title, caption
// line aur mugtee.in watermark ke saath — aur FFmpeg sirf overlay karta
// hai (overlay har build mein hota hai). Text resvg (SVG renderer) se
// banta hai, font repo mein bundled hai taaki server par font mile ya na
// mile, caption hamesha dikhe. Kuch bhi fail ho to null — caller bina
// caption ke video bana dega, video rukega nahi.

let fontFilesCache: string[] | null = null

// Full font caption-fonts.ts mein base64 hai — subset font se live par
// dabba banta tha, akshar nahi. /tmp mein full file likhkar fontFiles
// se diya jata hai (naya dir naam taaki purani stale file na chale).
function fontFiles(): string[] {
  if (fontFilesCache) return fontFilesCache
  const names = ['DejaVuSans-Bold.ttf', 'NotoSansDevanagari-Bold.ttf']
  const repoDir = path.join(process.cwd(), 'lib', 'mugtee-studio', 'fonts')
  const repoFiles = names.map((n) => path.join(repoDir, n))
  if (repoFiles.every((p) => fs.existsSync(p))) {
    fontFilesCache = repoFiles
    return fontFilesCache
  }
  const dir = path.join(os.tmpdir(), 'mugtee-caption-fonts-v2')
  try {
    fs.mkdirSync(dir, { recursive: true })
    fontFilesCache = CAPTION_FONT_BUFFERS.map((buf, i) => {
      const p = path.join(dir, names[i] || `font-${i}.ttf`)
      if (!fs.existsSync(p) || fs.statSync(p).size !== buf.length) fs.writeFileSync(p, buf)
      return p
    })
  } catch {
    fontFilesCache = []
  }
  return fontFilesCache
}

const escXml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;')

// Font-size ke hisaab se takreeban kitne akshar ek line mein aayenge.
function wrapText(text: string, fontSize: number, maxWidth: number, maxLines: number): string[] {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return []
  const maxChars = Math.max(8, Math.floor(maxWidth / (fontSize * 0.58)))
  const words = clean.split(' ')
  const lines: string[] = []
  let cur = ''
  for (const word of words) {
    const next = cur ? `${cur} ${word}` : word
    if (next.length <= maxChars || !cur) {
      cur = next
    } else {
      lines.push(cur)
      cur = word
      if (lines.length === maxLines) break
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur)
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    lines[maxLines - 1] = lines[maxLines - 1].replace(/…?$/, '…')
  }
  return lines
}

export interface CaptionOverlayInput {
  width: number
  height: number
  title?: string
  line?: string
  watermark?: boolean
}

// Andar ke beat naam (Hook/Seekh/Ant...) video par kabhi nahi jalenge —
// ye sirf Director UI ke liye hain. 27 Dec QC: "Hook" title frame par
// jala hua aaya tha, Vaibhav ne kami pakdi.
const INTERNAL_TITLES = new Set([
  'hook', 'ant', 'shuruaat', 'baat aage', 'asal pal', 'seekh',
  'badlaav', 'gehrai', 'aakhri baat', 'scene',
])

export function renderCaptionPng(input: CaptionOverlayInput): Buffer | null {
  try {
    const { width: W, height: H } = input
    const scale = W / 720
    const titleSize = Math.round(44 * scale)
    const lineSize = Math.round(34 * scale)
    const markSize = Math.round(22 * scale)
    const rawTitle = (input.title || '').trim()
    const titleLines = INTERNAL_TITLES.has(rawTitle.toLowerCase())
      ? []
      : wrapText(rawTitle, titleSize, W - 80 * scale, 2)
    const lineLines = wrapText(input.line || '', lineSize, W - 120 * scale, 4)

    const parts: string[] = []
    // Title upar, sunehra
    titleLines.forEach((t, i) => {
      const y = Math.round(150 * scale) + i * Math.round(titleSize * 1.25)
      parts.push(
        `<text x="${W / 2}" y="${y}" font-family="DejaVu Sans, Noto Sans Devanagari" ` +
        `font-size="${titleSize}" font-weight="bold" fill="#d4af37" text-anchor="middle" ` +
        `stroke="black" stroke-width="${Math.max(2, Math.round(4 * scale))}" paint-order="stroke">${escXml(t)}</text>`)
    })
    // Caption line neeche, kaale dabbe par safed
    if (lineLines.length) {
      const lineHeight = Math.round(lineSize * 1.3)
      const boxH = lineLines.length * lineHeight + Math.round(36 * scale)
      const boxY = H - Math.round(150 * scale) - boxH
      const boxX = Math.round(36 * scale)
      parts.push(
        `<rect x="${boxX}" y="${boxY}" width="${W - boxX * 2}" height="${boxH}" ` +
        `rx="${Math.round(22 * scale)}" fill="black" fill-opacity="0.55"/>`)
      lineLines.forEach((t, i) => {
        const y = boxY + Math.round(24 * scale) + lineSize + i * lineHeight - Math.round(8 * scale)
        parts.push(
          `<text x="${W / 2}" y="${y}" font-family="DejaVu Sans, Noto Sans Devanagari" ` +
          `font-size="${lineSize}" font-weight="bold" fill="white" text-anchor="middle">${escXml(t)}</text>`)
      })
    }
    if (input.watermark !== false) {
      // Chhota, kone mein, halka — beech mein bada watermark video
      // kharab karta tha. Sirf free plan par aata hai (caller tay karta hai).
      parts.push(
        `<text x="${W - Math.round(28 * scale)}" y="${H - Math.round(36 * scale)}" font-family="DejaVu Sans" ` +
        `font-size="${markSize}" font-weight="bold" fill="#d4af37" fill-opacity="0.75" text-anchor="end" ` +
        `stroke="black" stroke-width="${Math.max(1, Math.round(2 * scale))}" paint-order="stroke">mugtee.in</text>`)
    }

    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" ` +
      `viewBox="0 0 ${W} ${H}">${parts.join('')}</svg>`
    // Dynamic require: native module hai, webpack bundle se bahar rakha hai.
    const { Resvg } = require('@resvg/resvg-js')
    const files = fontFiles()
    const resvg = new Resvg(svg, {
      font: {
        fontFiles: files,
        loadSystemFonts: files.length === 0,
        defaultFontFamily: 'DejaVu Sans',
        sansSerifFamily: 'DejaVu Sans',
      },
    })
    return Buffer.from(resvg.render().asPng())
  } catch (e) {
    console.warn('[caption-overlay] PNG nahi bani:', (e as Error)?.message || e)
    return null
  }
}
