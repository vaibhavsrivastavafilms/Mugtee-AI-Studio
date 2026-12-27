// HyperFrames composition generator — scene list se valid index.html.
// HyperFrames (HeyGen, Apache-2.0) HTML/CSS/GSAP ko deterministic MP4
// banata hai: root par data-composition-id/duration/width/height, har
// element par data-start/data-duration/data-track-index. Ye generator
// wahi format banata hai; render worker (npx hyperframes render) ya
// Remotion/FFmpeg fallback se hota hai.

export interface HfScene {
  caption: string
  durationSec: number
  imageUrl?: string
  bg?: string
}

export function hyperframesHtml(
  scenes: HfScene[],
  opts: { width?: number; height?: number; title?: string } = {},
): string {
  const width = opts.width ?? 720
  const height = opts.height ?? 1280
  const total = scenes.reduce((a, s) => a + s.durationSec, 0)
  let t = 0
  const blocks = scenes.map((s, i) => {
    const start = t; t += s.durationSec
    const img = s.imageUrl
      ? `<img class="scene-img" src="${esc(s.imageUrl)}" alt="" />` : ''
    const words = s.caption.trim().split(/\s+/).filter(Boolean)
      .map((w, j) => `<span class="cap-w cap-w${i}-${j}">${esc(w)}</span>`).join(' ')
    return `<section class="scene" data-start="${r(start)}" data-duration="${r(s.durationSec)}" data-track-index="0" style="background:${esc(s.bg || '#0a0a0a')}">${img}<div class="caption">${words}</div></section>`
  }).join('\n')
  // GSAP: har caption shabd apne scene ke samay par pop hoga.
  let t2 = 0
  const tweens: string[] = []
  scenes.forEach((s, i) => {
    const words = s.caption.trim().split(/\s+/).filter(Boolean)
    const per = words.length ? s.durationSec / words.length : 0
    words.forEach((_, j) => {
      tweens.push(`tl.fromTo(".cap-w${i}-${j}",{opacity:0,y:24,scale:.85},{opacity:1,y:0,scale:1,duration:.25,ease:"back.out(1.7)"},${r(t2 + j * per)});`)
    })
    t2 += s.durationSec
  })
  return `<!DOCTYPE html>
<html lang="hi"><head><meta charset="utf-8" />
<title>${esc(opts.title || 'Mugtee video')}</title>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>
<style>
  body{margin:0;background:#000;font-family:sans-serif}
  #stage{position:relative;width:${width}px;height:${height}px;overflow:hidden}
  .scene{position:absolute;inset:0}
  .scene-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
  .caption{position:absolute;left:6%;right:6%;bottom:12%;text-align:center;
    color:#fff;font-size:${Math.round(width * 0.062)}px;font-weight:800;
    text-shadow:0 2px 12px rgba(0,0,0,.8);line-height:1.25}
  .cap-w{display:inline-block}
</style></head><body>
<div id="stage" data-composition-id="mugtee-main" data-duration="${r(total)}" data-width="${width}" data-height="${height}">
${blocks}
</div>
<script>
const tl = gsap.timeline({ paused: true });
${tweens.join('\n')}
window.__timelines = window.__timelines || {};
window.__timelines["mugtee-main"] = tl;
</script></body></html>`
}

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
function r(n: number) { return Math.round(n * 1000) / 1000 }
