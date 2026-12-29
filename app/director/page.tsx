'use client'
// Mugtee Director — Mito jaisa studio layout, apne matte black-gold
// style mein (Vaibhav, 28 Dec 2026): upar prompt composer, usi mein
// format / duration / model / voice ke saaf option, neeche canvas
// storyboard aur timeline. Home se aaye option query se lag jate hain.
import { useEffect, useState } from 'react'
import MugteeNav from '@/components/mugtee-nav'
import { PLANS, toSrt, VIDEO_CREDIT_COST, QUALITY_OPTIONS, VIDEO_TYPES, videoTypeById, creditPreview, type Mode, type Plan, type RenderMode, type VideoQuality, type VideoTypeId } from '@/lib/mugtee-studio/pipeline'

const gold = '#d4af37'
const card: React.CSSProperties = { background: '#121212', border: '1px solid #262626', borderRadius: 18, padding: 18 }
const inp: React.CSSProperties = { width: '100%', boxSizing: 'border-box', background: '#0d0d0d', color: '#fff', border: '1px solid #333', borderRadius: 12, padding: 12, marginBottom: 8, fontFamily: 'inherit' }
const btn: React.CSSProperties = { background: gold, color: '#111', border: 0, borderRadius: 14, padding: '15px 20px', fontWeight: 900, fontSize: 16, cursor: 'pointer' }
const pill = (on: boolean): React.CSSProperties => ({
  padding: '9px 14px', borderRadius: 999, fontWeight: 800, fontSize: 13, cursor: 'pointer',
  border: `1px solid ${on ? gold : '#3a3a3a'}`, background: on ? gold : '#1a1a1a', color: on ? '#111' : '#f5f0e1',
})
const label: React.CSSProperties = { fontSize: 11, letterSpacing: 2, color: '#9a937e', fontWeight: 900, marginBottom: 8 }

type VoiceProvider = 'opensource' | 'elevenlabs' | 'gemini'

export default function DirectorPage() {
  const [idea, setIdea] = useState('')
  const [mode, setMode] = useState<Mode>('video')
  const [aspect, setAspect] = useState<'9:16' | '16:9'>('9:16')
  const [duration, setDuration] = useState(32)
  // Default proper awaaz (28 Dec 2026 complaint): open-source worker
  // live par laga hi nahi tha, awaaz robotic free Hindi par gir jaati
  // thi. Default ElevenLabs, fail ho to Gemini, robotic sabse aakhri.
  const [voiceProvider, setVoiceProvider] = useState<VoiceProvider>('elevenlabs')
  const [lastCharge, setLastCharge] = useState(0)
  const [refundDone, setRefundDone] = useState(false)
  const [charCustom, setCharCustom] = useState(false)
  const [char, setChar] = useState({ name: 'Mugtee', look: 'black-gold hooded robot, gold cat ears, funny', voice: 'Hindi, dost jaisi' })
  const [plan, setPlan] = useState<Plan | null>(null)
  const [credits, setCredits] = useState(35) // Free plan = 35 credit (kul 1 video). Coupon/payment se mile credit browser balance mein judte hain.
  const [progress, setProgress] = useState<number | null>(null)
  // Live progress bar (Vaibhav, 28 Dec 22:48): storyboard/video
  // banne par hamesha dikhe — percent, kaam ka naam, scene ginti.
  // Bar asal milestone tak dheere badhta hai (live), jhootha 100
  // pehle nahi dikhata.
  const [progressLabel, setProgressLabel] = useState('')
  const [progressTarget, setProgressTarget] = useState(0)
  const [planBusy, setPlanBusy] = useState(false)
  useEffect(() => {
    if (progress === null || progress >= progressTarget) return
    const t = setInterval(() => {
      setProgress(prev => prev === null ? prev
        : Math.min(progressTarget, prev + Math.max(0.4, (progressTarget - prev) * 0.07)))
    }, 350)
    return () => clearInterval(t)
  }, [progress, progressTarget])
  function showProgress(pct: number, target: number, label: string) {
    setProgress(pct); setProgressTarget(target); setProgressLabel(label)
  }
  const [msg, setMsg] = useState('Namaste! Ek line mein idea likho, format aur samay chuno, main poori film ka plan banata hoon.')
  const [videoUrl, setVideoUrl] = useState('')
  const [videoBlob, setVideoBlob] = useState<Blob | null>(null)
  const [renderMode, setRenderMode] = useState<RenderMode>('animation')
  // Credit preview (Vaibhav, 28 Dec 2026): Google Flow jaisa —
  // samay/format/model/quality chunte hi credit pehle dikhe.
  // 360 = aadha credit, 720 = poora. 1080 abhi banta nahi.
  const [quality, setQuality] = useState<VideoQuality>(720)
  // Video type (Vaibhav, 28 Dec 2026 20:07 IST): 2D, 3D Pixar,
  // realistic, documentary… user khud chune video kaisa dikhe.
  const [videoType, setVideoType] = useState<VideoTypeId>('3d-pixar')
  // BYOK: key sirf is page ki memory mein rehti hai — localStorage,
  // server ya kahin save nahi hoti. Page band = key khatm.
  const [elevenKey, setElevenKey] = useState('')
  const [elevenVoiceId, setElevenVoiceId] = useState('')
  const [osUrl, setOsUrl] = useState('')
  const [osKey, setOsKey] = useState('')
  const [osVoice, setOsVoice] = useState('')
  const [docChapter, setDocChapter] = useState(1)
  // Character image upload (Vaibhav, 28 Dec 2026): user ke paas apne
  // character ki image ho to upload kare, animation usi image se ho.
  // Image sirf is page ki memory mein rehti hai — save/share nahi hoti,
  // sirf video banane ke liye server ko jaati hai.
  const [charImage, setCharImage] = useState('')
  const [charImageName, setCharImageName] = useState('')
  // Storyboard pehle (Vaibhav niyam, 28 Dec 2026 19:42 IST): video se
  // pehle har scene ki storyboard image dikhegi, user changes kar
  // sakega, OK ke baad hi video banega. Koi badlaav = OK phir se.
  const [storyboardImages, setStoryboardImages] = useState<Record<number, string>>({})
  const [storyboardOk, setStoryboardOk] = useState(false)
  const [storyboardBusy, setStoryboardBusy] = useState(false)
  const [storyboardRedo, setStoryboardRedo] = useState<Record<number, number>>({})
  // Pushpa complaint fix (28 Dec 2026): generation se pehle locked
  // character confirm, ElevenLabs key ki sthiti pehle saaf.
  const [charConfirmed, setCharConfirmed] = useState(false)
  // Project workspace (Vaibhav, 28 Dec 2026 23:22 IST): project card
  // asal editing workspace kholta hai — script, characters, voice,
  // visuals, timeline, export status sab wapas aata hai, badlaav
  // save hota hai (account mein, warna browser mein — sach ke saath).
  const [projectId, setProjectId] = useState('')
  const [projectTitle, setProjectTitle] = useState('')
  const [saveState, setSaveState] = useState('')
  const [exportStatus, setExportStatus] = useState('')
  const [workspaceLoaded, setWorkspaceLoaded] = useState(false)
  const [serverElevenKey, setServerElevenKey] = useState<boolean | null>(null)

  function onCharImage(file: File | undefined) {
    if (!file) return
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { setMsg('Sirf PNG, JPG ya WebP image chalegi.'); return }
    if (file.size > 8_000_000) { setMsg('Image 8MB se badi hai — chhoti image do.'); return }
    const img = new Image()
    img.onload = () => {
      // Badi image ko 1024px tak chhota karke bhejo — upload tez,
      // character saaf. Asal file kahin save nahi hoti.
      const scale = Math.min(1, 1024 / Math.max(img.width, img.height))
      const cv = document.createElement('canvas')
      cv.width = Math.max(1, Math.round(img.width * scale))
      cv.height = Math.max(1, Math.round(img.height * scale))
      cv.getContext('2d')?.drawImage(img, 0, 0, cv.width, cv.height)
      setCharImage(cv.toDataURL('image/jpeg', 0.88))
      setCharImageName(file.name); setCharConfirmed(false)
      setMsg('Character image lag gayi — har scene mein yahi character rahega, animation isi image se hoga.')
      URL.revokeObjectURL(img.src)
    }
    img.onerror = () => setMsg('Image padhi nahi gayi — doosri image try karo.')
    img.src = URL.createObjectURL(file)
  }
  const isDoc = mode === 'documentary'
  const docDurations = [120, 300, 480, 660]

  useEffect(() => {
    const c = localStorage.getItem('mugtee-credits'); if (c) setCredits(+c)
    const p = localStorage.getItem('mugtee-plan'); if (p) setPlan(JSON.parse(p))
    const ch = localStorage.getItem('mugtee-character'); if (ch) { setChar(JSON.parse(ch)); setCharCustom(true) }
    fetch('/api/health').then(r => r.json()).then(h => setServerElevenKey(String(h?.checks?.voice || '').includes('elevenlabs-server-key'))).catch(() => setServerElevenKey(null))
    // Home composer se aaye option yahan lag jayein.
    const q = new URLSearchParams(window.location.search)
    if (q.get('idea')) setIdea(q.get('idea')!)
    if (q.get('aspect') === '16:9') setAspect('16:9')
    const d = Number(q.get('duration')); if ([8, 16, 24, 32].includes(d)) setDuration(d)
    if (q.get('model') === 'storyboard-motion') setRenderMode('storyboard-motion')
    if (q.get('voice') === 'elevenlabs') setVoiceProvider('elevenlabs')
    if (q.get('mode') === 'documentary') { setMode('documentary'); setAspect('16:9'); setDuration(660); setRenderMode('storyboard-motion') }
    if (q.get('voice') === 'gemini') setVoiceProvider('gemini')
    const vt = VIDEO_TYPES.find(x => x.id === q.get('type')); if (vt) setVideoType(vt.id)
    // Project card se aaye ho to poora workspace kholo.
    const pid = q.get('project') || ''
    const tab = q.get('tab') || ''
    if (pid) {
      setProjectId(pid)
      const applyWs = (ws: any, title?: string, prompt?: string) => {
        if (title) setProjectTitle(title)
        if (prompt && !ws?.idea) setIdea(prompt)
        if (!ws) { setWorkspaceLoaded(true); return }
        if (ws.idea) setIdea(ws.idea)
        if (ws.plan) { setPlan(ws.plan); localStorage.setItem('mugtee-plan', JSON.stringify(ws.plan)) }
        if (ws.character) { setChar(ws.character); setCharCustom(!!ws.charCustom) }
        if (ws.voiceProvider) setVoiceProvider(ws.voiceProvider)
        if (ws.videoType) setVideoType(ws.videoType)
        if (ws.aspect) setAspect(ws.aspect)
        if (ws.duration) setDuration(ws.duration)
        if (ws.renderMode) setRenderMode(ws.renderMode)
        if (ws.quality) setQuality(ws.quality)
        if (ws.mode) setMode(ws.mode)
        if (ws.storyboardImages) setStoryboardImages(ws.storyboardImages)
        if (typeof ws.storyboardOk === 'boolean') setStoryboardOk(ws.storyboardOk)
        if (ws.exportStatus) setExportStatus(ws.exportStatus)
        setWorkspaceLoaded(true)
        setMsg('Project workspace khul gaya — script, character, awaaz, storyboard aur timeline wapas aa gaye. Jahan chhoda tha wahi se aage badho.')
        if (tab) setTimeout(() => document.getElementById(
          tab === 'script' ? 'step-3' : tab === 'characters' ? 'workspace-characters'
          : tab === 'voice' ? 'step-4' : tab === 'visuals' ? 'step-3'
          : tab === 'timeline' ? 'step-4' : tab === 'export' ? 'step-5' : 'step-1'
        )?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 600)
      }
      // Pehle browser save (turant), phir account wala workspace.
      try {
        const local = localStorage.getItem(`mugtee-workspace-${pid}`)
        if (local) applyWs(JSON.parse(local))
      } catch {}
      fetch(`/api/projects/workspace?id=${encodeURIComponent(pid)}`)
        .then(r => r.json())
        .then(d => {
          if (d?.ok && d.project) applyWs(d.workspace, d.project.title, d.project.prompt)
          else if (!workspaceLoaded) setWorkspaceLoaded(true)
        })
        .catch(() => setWorkspaceLoaded(true))
    } else {
      setWorkspaceLoaded(true)
    }
  }, [])

  async function make() {
    if (planBusy) return
    setPlanBusy(true)
    showProgress(4, 88, 'Research karke script aur plan ban raha hai…')
    setMsg('Plan ban raha hai…')
    const r = await fetch('/api/director/plan', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idea, mode, aspect, durationSec: duration, character: char, characterCustom: charCustom, videoType }),
    })
    const d = await r.json()
    setPlanBusy(false)
    if (!r.ok) { setProgress(null); setMsg(d.error || 'Kuch gadbad hui.'); return }
    showProgress(100, 100, 'Plan taiyaar hai — ab storyboard banao')
    setPlan(d.plan); localStorage.setItem('mugtee-plan', JSON.stringify(d.plan))
    setStoryboardImages({}); setStoryboardOk(false); setStoryboardRedo({})
    fetch('/api/director/project-save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        title: d.plan.title || idea.slice(0, 120), prompt: idea, plan: d.plan, projectId: projectId || undefined,
        workspace: { version: 1, status: 'script-ready', idea, plan: d.plan, character: d.plan.character || char, charCustom, voiceProvider, videoType, aspect, duration, renderMode, quality, mode, storyboardImages: {}, storyboardOk: false, exportStatus: '', savedAt: new Date().toISOString() },
      }) })
      .then(r => r.json()).then(sv => {
        if (sv?.projectId) {
          localStorage.setItem('mugtee-project-id', sv.projectId)
          if (!projectId) { setProjectId(sv.projectId); setProjectTitle(d.plan.title || idea.slice(0, 120)) }
          setSaveState(sv.saved ? '✓ Project account mein save ho gaya — Projects se kabhi bhi workspace kholo' : 'Project browser mein save hai — account mein save ke liye login pakka karo, phir plan dobara banao')
        } else if (!sv?.saved) {
          setSaveState('Project browser mein save hai — account mein save ke liye login pakka karo, phir plan dobara banao')
        }
      }).catch(() => setSaveState('Project save nahi hua — net jaanch kar plan dobara banao'))
    // User ka chuna locked character plan kabhi nahi badlega
    // (Pushpa complaint: Pui Pui select ke baad bhi doosra bana).
    if (d.plan.character && !charCustom) { setChar(d.plan.character); localStorage.setItem('mugtee-character', JSON.stringify(d.plan.character)) }
    setCharConfirmed(false)
    setDocChapter(1)
    setMsg(d.plan.documentary
      ? `Documentary plan taiyaar: ${d.plan.documentary.chapters.length} chapter, ${d.plan.scenes.length} scene, ${Math.round(d.plan.totalSec / 60)} minute, Landscape 16:9. Pehle research checklist se tathya verify karo, phir chapter-wise MP4 banao.`
      : `Plan taiyaar${d.plan.brain === 'gemini' ? ' (script Gemini ne likhi)' : ''}: ${d.plan.scenes.length} scene, ${d.plan.totalSec} second, ${aspect === '9:16' ? 'Vertical 9:16' : 'Landscape 16:9'}. Pehle neeche storyboard banao, har scene ki image dekho, changes ho to karo, OK ke baad hi video banega.`)
  }

  const docCh = plan?.documentary?.chapters.find(c => c.id === docChapter)
  const renderScenes = plan && plan.documentary && docCh
    ? plan.scenes.filter(sc => sc.id >= docCh.sceneFrom && sc.id <= docCh.sceneTo)
    : plan?.scenes ?? []
  const previewSec = plan?.documentary && docCh ? docCh.durationSec : (plan && !plan.documentary ? plan.totalSec : duration)
  const previewAspect = plan?.documentary || isDoc ? '16:9' : aspect
  const preview = creditPreview({ mode: renderMode, durationSec: previewSec, aspect: previewAspect, quality })
  const renderCost = preview.cost
  const preview360 = creditPreview({ mode: renderMode, durationSec: previewSec, aspect: previewAspect, quality: 360 })
  const previewStoryboard = creditPreview({ mode: 'storyboard-motion', durationSec: previewSec, aspect: previewAspect, quality })

  async function blobToDataUrl(blob: Blob): Promise<string> {
    // Badi image ko 720px tak chhota karke rakho — render par wapas
    // bhejne mein halki rahe, character saaf rahe.
    const url = URL.createObjectURL(blob)
    try {
      const img = await new Promise<HTMLImageElement>((res, rej) => {
        const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url
      })
      const scale = Math.min(1, 720 / Math.max(img.width, img.height))
      const cv = document.createElement('canvas')
      cv.width = Math.max(1, Math.round(img.width * scale))
      cv.height = Math.max(1, Math.round(img.height * scale))
      cv.getContext('2d')?.drawImage(img, 0, 0, cv.width, cv.height)
      return cv.toDataURL('image/jpeg', 0.85)
    } finally { URL.revokeObjectURL(url) }
  }

  async function makeStoryboardScene(sceneId: number, redo: number): Promise<boolean> {
    const scene = plan?.scenes.find(x => x.id === sceneId)
    if (!scene) return false
    const r = await fetch('/api/director/storyboard-scene', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scene, aspect: plan?.documentary ? '16:9' : aspect, character: plan?.character || char, characterImage: charImage || undefined, redo, videoType, idea, topic: plan?.topic || plan?.title }),
    })
    if (!r.ok) {
      const d = await r.json().catch(() => ({}))
      setMsg(d.error || 'Storyboard image nahi bani. Koi credit nahi kata.')
      return false
    }
    const dataUrl = await blobToDataUrl(await r.blob())
    setStoryboardImages(prev => ({ ...prev, [sceneId]: dataUrl }))
    return true
  }

  async function makeStoryboard() {
    if (!plan || storyboardBusy) return
    setStoryboardBusy(true); setStoryboardOk(false)
    try {
      for (let i = 0; i < renderScenes.length; i++) {
        const from = Math.round((i / renderScenes.length) * 100)
        const to = Math.round(((i + 1) / renderScenes.length) * 100)
        showProgress(from, Math.max(from + 1, to - 2),
          `Scene ${i + 1}/${renderScenes.length} — research karke script ke hisaab se image prompt, phir image, phir character lock jaanch…`)
        setMsg(`Storyboard ban raha hai — ${i + 1}/${renderScenes.length}… research karke script ke according image banegi, galat character reject hoga. Koi credit nahi katega.`)
        const ok = await makeStoryboardScene(renderScenes[i].id, storyboardRedo[renderScenes[i].id] || 0)
        if (!ok) { setProgress(null); return }
        showProgress(to, to, `Scene ${i + 1}/${renderScenes.length} ki image taiyaar — character lock pass`)
      }
      showProgress(100, 100, 'Storyboard taiyaar hai — har image script ke according, character lock pass')
      setMsg('Storyboard taiyaar hai. Har scene ki image dekho — badlaav chahiye to neeche likh kar us scene ki image dobara banao. Sab theek ho to OK dabao, uske baad hi video banega.')
    } finally { setStoryboardBusy(false) }
  }

  async function redoStoryboardScene(sceneId: number) {
    if (storyboardBusy) return
    setStoryboardBusy(true); setStoryboardOk(false)
    try {
      const redo = (storyboardRedo[sceneId] || 0) + 1
      setStoryboardRedo(prev => ({ ...prev, [sceneId]: redo }))
      showProgress(6, 92, 'Is scene ki image dobara — research prompt, image, character lock jaanch…')
      setMsg('Is scene ki storyboard image dobara ban rahi hai… koi credit nahi katega.')
      if (await makeStoryboardScene(sceneId, redo)) {
        showProgress(100, 100, 'Nayi image taiyaar — character lock pass')
        setMsg('Nayi storyboard image aa gayi. Dekho, theek ho to OK dabao — video uske baad hi banega.')
      } else setProgress(null)
    } finally { setStoryboardBusy(false) }
  }

  function editScene(sceneId: number, patch: Partial<Plan['scenes'][number]>, clearImage: boolean) {
    if (!plan) return
    setPlan({ ...plan, scenes: plan.scenes.map(x => x.id === sceneId ? { ...x, ...patch } : x) })
    setStoryboardOk(false)
    if (clearImage) {
      setStoryboardImages(prev => { const n = { ...prev }; delete n[sceneId]; return n })
    }
  }

  const storyboardReady = renderScenes.length > 0 && renderScenes.every(s => storyboardImages[s.id])

  const workspaceStatus = videoUrl || exportStatus === 'video-ready' ? 'video-ready'
    : storyboardOk ? 'storyboard-ok' : plan ? 'script-ready' : 'draft'
  function workspaceSnapshot() {
    return {
      version: 1, status: workspaceStatus, idea, plan, character: char, charCustom,
      voiceProvider, videoType, aspect, duration, renderMode, quality, mode,
      storyboardImages, storyboardOk, exportStatus: videoUrl ? 'video-ready' : exportStatus,
      savedAt: new Date().toISOString(),
    }
  }
  // Badlaav apne aap save: pehle browser, phir account (login ho to).
  useEffect(() => {
    if (!workspaceLoaded || !projectId) return
    const t = setTimeout(() => {
      const ws = workspaceSnapshot()
      try { localStorage.setItem(`mugtee-workspace-${projectId}`, JSON.stringify(ws)) } catch {}
      fetch('/api/projects/workspace', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: projectId, workspace: ws, title: plan?.title || projectTitle || idea.slice(0, 120), prompt: idea }),
      }).then(r => r.json()).then(d => {
        setSaveState(d?.saved ? '✓ Account mein save ho gaya'
          : d?.reason === 'migration-pending' ? 'Browser mein save hai — account save taiyaar ho raha hai'
          : 'Browser mein save hai — login karne par account mein bhi save hoga')
      }).catch(() => setSaveState('Browser mein save hai'))
    }, 1200)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceLoaded, projectId, idea, plan, char, voiceProvider, videoType, aspect, duration, renderMode, quality, storyboardImages, storyboardOk, exportStatus, videoUrl])

  async function renderMp4() {
    if (!plan) return
    // Storyboard OK darwaza: bina storyboard dekhe aur OK kiye video
    // nahi banega (Vaibhav niyam, 28 Dec 2026).
    if (!storyboardReady) { setMsg('Pehle storyboard banao — har scene ki image dekho, changes ho to karo. Video uske baad hi banega.'); return }
    if (!storyboardOk) { setMsg('Storyboard dekh kar OK dabao — OK ke baad hi video banega, taki koi changes ho to pehle ho jayein.'); return }
    const cost = renderCost
    if (!charConfirmed) { setMsg(`Pehle locked character confirm karo — har scene mein ${char.name} hi rahega. Neeche wala confirm tick karo, phir video banao.`); return }
    if (voiceProvider === 'elevenlabs' && !elevenKey.trim() && serverElevenKey === false) {
      setMsg('ElevenLabs awaaz chuni hai lekin API key nahi hai. Generation rok di hai, koi credit nahi kata. Apni key browser mein khud paste karo (key save nahi hoti, chat mein kabhi mat bhejo) ya doosri awaaz chuno — awaaz chup-chaap nahi badlegi.')
      return
    }
    if (!plan.documentary && plan.totalSec !== duration) {
      setMsg(`Samay badal gaya hai — plan ${plan.totalSec} second ka hai, chuna ${duration} second hai. Pehle plan dobara banao taaki chuna samay aur bani duration ek rahe. Koi credit nahi kata.`)
      return
    }
    if (credits < cost) { setMsg(`Credit kam hain — balance ${credits}, is video ke ${cost} chahiye, ${cost - credits} kam pad rahe hain. Koi credit nahi kata. Chaaho to storyboard-motion ${previewStoryboard.cost} credit mein ya 360 quality par ${preview360.cost} credit mein banao, ya plan page se pack lo.`); return }
    const afterReserve = credits - cost
    setCredits(afterReserve); localStorage.setItem('mugtee-credits', String(afterReserve))
    const clips: Blob[] = []
    let animated = 0
    let reason = ''
    let voiceRoute = ''
    const voiceRoutes: string[] = []
    try {
      for (let i = 0; i < renderScenes.length; i++) {
        setMsg(`Scene ${i + 1}/${renderScenes.length} ban raha hai — storyboard, ${renderMode === 'animation' ? 'animation' : 'motion'}, awaaz…`)
        showProgress(Math.round((i / renderScenes.length) * 85),
          Math.round(((i + 1) / renderScenes.length) * 85) - 1,
          `Video scene ${i + 1}/${renderScenes.length} — ${renderMode === 'animation' ? 'animation' : 'motion'} aur awaaz ban rahi hai…`)
        const r = await fetch('/api/director/render-scene', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            scene: renderScenes[i], renderMode, quality, aspect: plan.documentary ? '16:9' : aspect, character: plan.character || char, totalSec: plan.totalSec, voiceProvider, videoType, idea, topic: plan.topic || plan.title,
            characterImage: charImage || undefined,
            storyboardImage: storyboardImages[renderScenes[i].id] || undefined,
            voiceConfig: {
              elevenLabsApiKey: elevenKey.trim() || undefined,
              elevenLabsVoiceId: elevenVoiceId.trim() || undefined,
              openSourceUrl: osUrl.trim() || undefined,
              openSourceApiKey: osKey.trim() || undefined,
              openSourceVoice: osVoice.trim() || undefined,
            },
          }),
        })
        if (!r.ok) {
          const d = await r.json().catch(() => ({}))
          setCredits(credits); localStorage.setItem('mugtee-credits', String(credits))
          setProgress(null); setMsg((d.error || 'Scene render fail hua.') + ' Credit wapas mil gaye.')
          return
        }
        if (r.headers.get('X-Mugtee-Animated') === 'yes') animated++
        else reason = decodeURIComponent(r.headers.get('X-Mugtee-Reason') || '')
        voiceRoute = r.headers.get('X-Mugtee-Voice-Route') || voiceRoute
        voiceRoutes.push(r.headers.get('X-Mugtee-Voice-Route') || '')
        clips.push(await r.blob())
      }
      setMsg('Aakhri jod lag raha hai…'); showProgress(88, 97, 'Saare scene jod kar final video ban raha hai…')
      const assembleOnce = async (parts: Blob[]): Promise<Blob> => {
        const form = new FormData()
        parts.forEach((c, i) => form.append('clips', c, `scene-${i}.mp4`))
        form.append('targetSec', String(renderScenes.reduce((a, sc) => a + sc.durationSec, 0)))
        const rr = await fetch('/api/director/assemble', { method: 'POST', body: form })
        if (!rr.ok) {
          const d = await rr.json().catch(() => ({} as any))
          throw new Error(d.error || (rr.status === 413 ? 'Video file bahut badi ho gayi thi.' : 'Jod fail hua.'))
        }
        return rr.blob()
      }
      const assembleAll = async (parts: Blob[]): Promise<Blob> => {
        const total = parts.reduce((a, c) => a + c.size, 0)
        if (parts.length === 1 || total < 3_800_000) return assembleOnce(parts)
        const groups: Blob[][] = []
        let cur: Blob[] = []; let curSize = 0
        for (const c of parts) {
          if (cur.length && curSize + c.size > 3_800_000) { groups.push(cur); cur = []; curSize = 0 }
          cur.push(c); curSize += c.size
        }
        if (cur.length) groups.push(cur)
        const joinedParts: Blob[] = []
        for (const g of groups) joinedParts.push(g.length === 1 ? g[0] : await assembleOnce(g))
        return assembleAll(joinedParts)
      }
      let blob: Blob
      try {
        blob = await assembleAll(clips)
      } catch (e: any) {
        setCredits(credits); localStorage.setItem('mugtee-credits', String(credits))
        setMsg((e?.message || 'Jod fail hua.') + ' Credit wapas mil gaye.'); return
      }
      if (!blob.size || !blob.type.includes('video')) { setCredits(credits); localStorage.setItem('mugtee-credits', String(credits)); setMsg('Video file khaali aayi. Credit wapas mil gaye, dobara try karo.'); return }
      const url = URL.createObjectURL(blob)
      setVideoBlob(blob); setVideoUrl(url); setExportStatus('video-ready')
      const a = document.createElement('a')
      a.href = url; a.download = plan.documentary ? `mugtee-documentary-chapter-${docChapter}.mp4` : 'mugtee-video.mp4'; document.body.appendChild(a); a.click(); a.remove()
      showProgress(100, 100, 'Video taiyaar hai — download ho gaya')
      // Kharab video par credit wapas (28 Dec 2026 complaint):
      // 1) Awaaz robotic free Hindi / caption-only aayi to poora
      //    credit wapas, video phir bhi tumhara, dobara muft banao.
      // 2) Animation aadha bana to sirf bane hisse ka credit, baaki
      //    wapas. Pehle 1 scene animated par bhi poora 270 kat-ta tha.
      const voiceDegraded = voiceRoutes.some(v => v === 'hindi-tts-free' || v === 'caption-only')
      const storyboardCost = creditPreview({ mode: 'storyboard-motion', durationSec: renderScenes.reduce((a, sc) => a + sc.durationSec, 0), aspect: plan.documentary ? '16:9' : aspect, quality }).cost
      let charged = cost
      if (voiceDegraded) charged = 0
      else if (renderMode === 'animation' && animated < renderScenes.length) {
        charged = Math.round(storyboardCost + (cost - storyboardCost) * (animated / Math.max(1, renderScenes.length)))
      }
      if (charged < cost) {
        const refunded = afterReserve + (cost - charged)
        setCredits(refunded); localStorage.setItem('mugtee-credits', String(refunded))
      }
      setLastCharge(charged); setRefundDone(false)
      const voiceNote = voiceRoute === 'gemini-tts' ? ' Awaaz Gemini ki hai.'
        : voiceRoute.startsWith('elevenlabs') ? ' Awaaz ElevenLabs ki hai.'
        : voiceRoute === 'opensource-user-server' ? ' Awaaz tumhare open-source server ki hai.'
        : voiceRoute === 'voicestudio' || voiceRoute === 'kokoro' || voiceRoute === 'piper'
          ? ` Awaaz open-source (${voiceRoute}) ki hai.`
          : ' Awaaz free Hindi wali lagi hai (chuna raasta nahi chala).'
      setMsg((voiceDegraded
        ? `Awaaz proper nahi aayi, isliye poora ${cost} credit wapas mil gaya. Video download ho gaya hai, dobara muft banao — awaaz ElevenLabs/Gemini se proper aayegi.`
        : animated > 0
          ? `MP4 taiyaar — ${animated}/${renderScenes.length} scene animated (${charged} credit kata${charged < cost ? `, ${cost - charged} wapas` : ''}), download ho gaya. Video achha na lage to neeche credit wapas wala button hai.`
          : renderMode === 'animation'
            ? `MP4 taiyaar hai storyboard-motion mein, neeche se download karo. Animation nahi bana isliye sirf storyboard wala credit kata, baaki wapas. Wajah: ${reason || 'animation quota/API band hai'}`
            : `MP4 taiyaar hai storyboard-motion mein (${charged} credit), neeche se download karo.`) + voiceNote)
    } catch {
      setCredits(credits); localStorage.setItem('mugtee-credits', String(credits))
      setMsg('Render mein dikkat aayi. Credit wapas mil gaye, dobara try karo.')
    }
  }

  function download(name: string, text: string) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = name; a.click()
  }

  const cost = renderCost

  return (
    <main style={{ background: '#0a0a0a', color: '#f5f0e1', minHeight: '100vh', fontFamily: 'system-ui' }}>
      <MugteeNav />
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '20px 16px 64px' }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
          <div>
            <h1 style={{ color: gold, margin: 0, fontSize: 28 }}>Mugtee Director</h1>
            <p style={{ color: '#9a937e', margin: '4px 0 0' }}>Ek line likho, option chuno, film taiyaar.</p>
          </div>
          <div style={{ ...card, padding: '10px 16px' }}>
            <b style={{ color: gold }}>{credits}</b> credits · <a href="/plans" style={{ color: gold, fontWeight: 800 }}>Plan lo</a>
          </div>
        </header>

        {/* WORKSPACE PATTI: project khula hai to script/character/voice/
            visuals/timeline/export ek tap par, status aur save haal saath. */}
        {(projectId || plan) && (
          <section aria-label="Project workspace" style={{ ...card, padding: '14px 18px', marginBottom: 16, borderColor: '#3a3220' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <b style={{ color: gold }}>🎬 {projectTitle || plan?.title || 'Mugtee project'} — Editing Workspace</b>
              <span style={{ background: '#1d2b1d', color: '#9fe8a8', borderRadius: 999, padding: '4px 12px', fontSize: 12, fontWeight: 800 }}>
                {workspaceStatus === 'video-ready' ? '✓ Video taiyaar' : workspaceStatus === 'storyboard-ok' ? 'Storyboard OK' : workspaceStatus === 'script-ready' ? 'Script taiyaar' : 'Draft'}
              </span>
            </div>
            <nav style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 12 }} aria-label="Workspace hisse">
              {[
                ['📝 Script', 'step-3'], ['🎭 Characters', 'workspace-characters'], ['🎙️ Voice', 'step-4'],
                ['🖼️ Visuals', 'step-3'], ['🎞️ Timeline', 'step-4'], ['⬇️ Export', 'step-5'],
              ].map(([lbl, id]) => (
                <button key={lbl} onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                  style={{ ...pill(false), padding: '8px 14px' }}>{lbl}</button>
              ))}
              <a href="/my-projects" style={{ ...pill(false), textDecoration: 'none', display: 'inline-block' }}>← Saare Projects</a>
            </nav>
            {saveState && <p style={{ color: '#9a937e', fontSize: 13, margin: '10px 0 0' }}>{saveState}</p>}
          </section>
        )}

        {progress !== null && (
          <div role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}
            aria-label={progressLabel || 'Kaam chal raha hai'}
            style={{ position: 'sticky', top: 8, zIndex: 40, background: '#161310', border: `1px solid ${gold}`, borderRadius: 14, padding: '10px 14px', marginBottom: 16, boxShadow: '0 8px 24px rgba(0,0,0,.55)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'baseline' }}>
              <b style={{ color: '#f5f0e1', fontSize: 14 }}>{progressLabel || 'Kaam chal raha hai…'}</b>
              <b style={{ color: gold, fontSize: 18, whiteSpace: 'nowrap' }}>{Math.round(progress)}%</b>
            </div>
            <div style={{ marginTop: 8, background: '#2a2517', borderRadius: 999, overflow: 'hidden', height: 14 }}>
              <div style={{ width: `${Math.min(100, progress)}%`, height: '100%', borderRadius: 999, transition: 'width .35s linear',
                background: `repeating-linear-gradient(45deg, ${gold} 0 14px, #b8912a 14px 28px)` }} />
            </div>
          </div>
        )}

        {/* 5 STEP PATTI (Vaibhav redesign, 28 Dec 2026): user ko
            hamesha dikhe woh kahan hai aur aage kya hai. */}
        <nav aria-label="Video banane ke 5 step" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
          {[
            { n: 1, label: 'Idea likho', done: !!plan, id: 'step-1' },
            { n: 2, label: 'Video type chuno', done: !!plan, id: 'step-2' },
            { n: 3, label: 'Storyboard dekho', done: storyboardOk, id: 'step-3' },
            { n: 4, label: 'Awaaz + credit', done: !!videoUrl, id: 'step-4' },
            { n: 5, label: 'Video haath mein', done: !!videoUrl, id: 'step-5' },
          ].map(s => {
            const current = (!plan && s.n <= 2) || (plan && !storyboardOk && s.n === 3) || (storyboardOk && !videoUrl && s.n === 4) || (!!videoUrl && s.n === 5)
            return (
              <button key={s.n} onClick={() => document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                style={{ ...pill(current), flex: '1 1 150px', padding: '12px 10px', fontSize: 14 }}>
                {s.done ? '✓' : s.n}. {s.label}
              </button>
            )
          })}
        </nav>

        {/* STEP 1 + 2 — COMPOSER */}
        <section id="step-1" style={{ ...card, borderColor: '#3a3220', boxShadow: '0 0 50px rgba(212,175,55,0.10)' }}>
          <h2 style={{ marginTop: 0, color: gold }}>Step 1 — Idea likho</h2>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
            {(['video', 'documentary', 'series', 'ad', 'trend'] as Mode[]).map(m => (
              <button key={m} onClick={() => {
                setMode(m)
                if (m === 'documentary') { setAspect('16:9'); setDuration(660); setRenderMode('storyboard-motion') }
                else if (duration > 32) setDuration(32)
              }} style={pill(mode === m)}>
                {{ video: '🎬 Video', documentary: '🎥 Documentary · lamba', series: '📺 Series 7 din', ad: '🛍️ Ad', trend: '🔥 Trend topic' }[m]}
              </button>))}
            {isDoc && <p style={{ color: '#cfc8b4', width: '100%', margin: '4px 0 0' }}>
              Ek line do, Mugtee chapter-wise documentary script banayega — map, timeline, chart aur archival B-roll ke saath.
              Hamesha Landscape 16:9. Tathya research checklist se verify karke hi bolna hai, invent nahi honge.
            </p>}
          </div>
          <textarea rows={3} placeholder={isDoc ? "Documentary ka topic… jaise: Gujarat kaise business hub bana" : "Ek line mein idea… jaise: Dadi ke haath ki chai, subah ki roshni mein"}
            value={idea} onChange={e => setIdea(e.target.value)} aria-label="Video ka idea"
            style={{ width: '100%', boxSizing: 'border-box', background: '#0d0d0d', color: '#fff', border: '1px solid #333', borderRadius: 14, padding: 14, fontSize: 16, lineHeight: 1.5, resize: 'vertical', fontFamily: 'inherit' }} />

          <div id="step-2" style={{ marginTop: 18 }}>
            <h2 style={{ color: gold, margin: '0 0 4px' }}>Step 2 — Video type chuno</h2>
            <p style={{ color: '#9a937e', margin: '0 0 10px' }}>
              Video kaisa dikhe, tum chuno. Type badlo to storyboard dobara banana padega — credit video banne par hi katega.
            </p>
            <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))' }}>
              {VIDEO_TYPES.map(vt => (
                <button key={vt.id} aria-pressed={videoType === vt.id}
                  onClick={() => {
                    setVideoType(vt.id)
                    if (vt.id === 'documentary') { setMode('documentary'); setAspect('16:9'); setDuration(660); setRenderMode('storyboard-motion') }
                    else if (mode === 'documentary') { setMode('video'); setDuration(32) }
                    if (plan) { setStoryboardImages({}); setStoryboardOk(false); setMsg(`Video type ${vt.label} ho gaya. Storyboard dobara banao — nayi image isi type mein aayegi, koi credit nahi katega.`) }
                  }}
                  style={{
                    textAlign: 'left', cursor: 'pointer', borderRadius: 14, padding: 12,
                    border: `2px solid ${videoType === vt.id ? gold : '#2c2c2c'}`,
                    background: videoType === vt.id ? '#241d0d' : '#141414', color: '#f5f0e1',
                  }}>
                  <div style={{ fontSize: 22 }}>{vt.emoji}</div>
                  <b style={{ color: videoType === vt.id ? gold : '#f5f0e1' }}>{vt.label}</b>
                  <div style={{ color: '#cfc8b4', fontSize: 12, marginTop: 4 }}>{vt.desc}</div>
                  <div style={{ color: '#9a937e', fontSize: 11, marginTop: 4 }}>{vt.bestFor}</div>
                </button>
              ))}
            </div>
            <p style={{ color: '#9a937e', fontSize: 12, margin: '8px 0 0' }}>
              Chuna type: <b style={{ color: gold }}>{videoTypeById(videoType).emoji} {videoTypeById(videoType).label}</b>
              {videoType === 'realistic' ? ' — ye AI se bani asal-jaisi tasveer hai, camera footage nahi.' : ''}
              {videoType === 'documentary' ? ' — lamba Landscape video, chapter-wise banega.' : ''}
            </p>
          </div>

          <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', marginTop: 14 }}>
            <div>
              <div style={label}>FORMAT</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button style={pill(aspect === '9:16')} onClick={() => { if (!isDoc) setAspect('9:16') }}>📱 Vertical 9:16</button>
                <button style={pill(aspect === '16:9')} onClick={() => setAspect('16:9')}>🖥️ Landscape 16:9</button>
              </div>
              <p style={{ color: '#9a937e', fontSize: 12, margin: '8px 0 0' }}>{isDoc ? `Documentary hamesha Landscape ${preview.width}×${preview.height} · YouTube lamba video` : aspect === '9:16' ? `${preview.width}×${preview.height} · Shorts / Reel` : `${preview.width}×${preview.height} · YouTube video`}</p>
            </div>
            <div>
              <div style={label}>{isDoc ? 'SAMAY (MINUTE)' : 'SAMAY (SECOND)'}</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(isDoc ? docDurations : [8, 16, 24, 32]).map(d => (
                  <button key={d} style={pill(duration === d)} onClick={() => setDuration(d)}>{isDoc ? `${d / 60} min` : `${d}s`}</button>
                ))}
              </div>
              <p style={{ color: '#9a937e', fontSize: 12, margin: '8px 0 0' }}>
                {isDoc ? `${duration / 60} minute = ${duration / 10} scene, chapter-wise render hoga` : `${duration} second = ${duration / 4} scene`}
              </p>
            </div>
            <div>
              <div style={label}>MODEL</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button style={pill(renderMode === 'animation')} onClick={() => setRenderMode('animation')}>🎞️ Animation · HF Wan · {creditPreview({ mode: 'animation', durationSec: previewSec, aspect: previewAspect, quality }).cost} credit</button>
                <button style={pill(renderMode === 'storyboard-motion')} onClick={() => setRenderMode('storyboard-motion')}>🖼️ Storyboard-motion · {previewStoryboard.cost} credit</button>
              </div>
              <p style={{ color: '#9a937e', fontSize: 12, margin: '8px 0 0' }}>
                Animation: character asal mein chalta-bolta hai.
                Storyboard-motion: tasveer par zoom/pan, character hilta nahi — ye full animation nahi hai.
                Credit samay aur quality se badalta hai, neeche hisaab pehle dikh raha hai.
                {renderMode === 'animation' ? ' Quota khatm ho to storyboard fallback milega aur credit ka farak wapas.' : ''}
              </p>
            </div>
          </div>

          <div style={{ marginTop: 14 }}>
            <div style={label}>QUALITY — CREDIT BACHAO</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {QUALITY_OPTIONS.map(q => (
                <button key={q.quality} disabled={!q.available}
                  style={{ ...pill(q.available && quality === q.quality), opacity: q.available ? 1 : 0.45, cursor: q.available ? 'pointer' : 'not-allowed' }}
                  onClick={() => { if (q.available) setQuality(q.quality as VideoQuality) }}>
                  {q.quality}p{q.available ? ` · ${creditPreview({ mode: renderMode, durationSec: previewSec, aspect: previewAspect, quality: q.quality as VideoQuality }).cost} credit` : ' · abhi nahi banta'}
                </button>
              ))}
            </div>
            <p style={{ color: '#9a937e', fontSize: 12, margin: '8px 0 0' }}>
              360p halki quality, aadha credit. 720p saaf quality, poora credit.
              1080p sabse badi quality, 720 se dugna credit — file asal 1080 size ki banti hai,
              safaai source tasveer par nirbhar hai, isliye 720 se zyada saaf par asal camera 1080 jaisi nahi.
            </p>
          </div>

          {/* CREDIT PREVIEW — generate se pehle pakka hisaab */}
          <div style={{ background: '#0d0d0d', border: `1px solid ${gold}`, borderRadius: 14, padding: 14, marginTop: 14 }}>
            <b style={{ color: gold }}>💰 Credit hisaab — video banne se pehle</b>
            <p style={{ color: '#cfc8b4', margin: '8px 0 0', lineHeight: 1.7 }}>
              ⏱️ Samay: <b style={{ color: '#f5f0e1' }}>{isDoc && !plan ? `${duration / 60} minute (chapter-wise katega)` : `${previewSec} second`}</b>
              {' · '}{previewAspect === '9:16' ? '📱 Vertical' : '🖥️ Landscape'} <b style={{ color: '#f5f0e1' }}>{preview.width}×{preview.height}</b>
              <br />🎬 Type: <b style={{ color: '#f5f0e1' }}>{videoTypeById(videoType).label}</b>
              {' · '}🎞️ Model: <b style={{ color: '#f5f0e1' }}>{renderMode === 'animation' ? 'Animation · HF Wan' : 'Storyboard-motion'}</b>
              {' · '}Quality: <b style={{ color: '#f5f0e1' }}>{quality}p</b>
              <br />Kul credit lagega: <b style={{ color: gold, fontSize: 18 }}>{preview.cost}</b>
              {' · '}Balance: <b style={{ color: '#f5f0e1' }}>{credits}</b>
              {credits >= preview.cost
                ? <> {' · '}Video ke baad bachega: <b style={{ color: gold }}>{credits - preview.cost}</b></>
                : <> {' · '}<b style={{ color: '#ff9d9d' }}>{preview.cost - credits} credit kam pad rahe hain</b></>}
              <br /><span style={{ color: '#9a937e', fontSize: 13 }}>
                Storyboard aur plan free hain — credit sirf storyboard OK ke baad video banne par katega.
                {quality !== 360 && <> 360p chuno to sirf <b style={{ color: gold }}>{preview360.cost} credit</b> lagega, {preview.cost - preview360.cost} bachega.</>}
                {renderMode === 'animation' && <> Storyboard-motion chuno to <b style={{ color: gold }}>{previewStoryboard.cost} credit</b> lagega.</>}
                {' '}Vertical aur Landscape ka credit barabar hai, chhota samay chuno to credit aur kam.
              </span>
            </p>
          </div>

          <details id="workspace-characters" style={{ marginTop: 14 }}>
            <summary style={{ cursor: 'pointer', fontWeight: 800, color: gold }}>🔒 Character Lock — {char.name}</summary>
            <div style={{ marginTop: 10 }}>
              <input style={inp} value={char.name} onChange={e => { setChar({ ...char, name: e.target.value }); setCharCustom(true); setCharConfirmed(false) }} placeholder="Character naam" />
              <input style={inp} value={char.look} onChange={e => { setChar({ ...char, look: e.target.value }); setCharCustom(true); setCharConfirmed(false) }} placeholder="Dikhna kaisa hai" />
              <input style={inp} value={char.voice} onChange={e => { setChar({ ...char, voice: e.target.value }); setCharCustom(true); setCharConfirmed(false) }} placeholder="Awaaz kaisi hai" />
              <p style={{ color: '#9a937e', fontSize: 13, margin: 0 }}>Khud na badlo to topic ke hisaab se sahi character khud lagega. Har scene mein wahi chehra, wahi kapde.</p>
              <div style={{ marginTop: 12, background: '#0d0d0d', border: '1px dashed #3a3220', borderRadius: 12, padding: 12 }}>
                <b style={{ color: gold }}>🖼️ Apne character ki image hai?</b>
                <p style={{ color: '#cfc8b4', fontSize: 13, margin: '6px 0' }}>
                  Image upload karo, animation usi image se hoga — har scene mein wahi character, wahi chehra.
                  Sirf PNG, JPG ya WebP, 8MB tak.
                </p>
                {!charImage && (
                  <label style={{ ...btn, display: 'inline-block', padding: '11px 16px', fontSize: 14 }}>
                    Character image upload karo
                    <input type="file" accept="image/png,image/jpeg,image/webp" style={{ display: 'none' }}
                      aria-label="Character image upload"
                      onChange={e => onCharImage(e.target.files?.[0])} />
                  </label>
                )}
                {charImage && (
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={charImage} alt="Upload kiya character" style={{ width: 72, height: 96, objectFit: 'cover', borderRadius: 10, border: `1px solid ${gold}` }} />
                    <div>
                      <b>{charImageName || 'Character image'}</b>
                      <p style={{ color: '#9a937e', fontSize: 12, margin: '4px 0 8px' }}>Yahi character har scene mein rahega.</p>
                      <button onClick={() => { setCharImage(''); setCharImageName(''); setMsg('Character image hata di — ab Mugtee khud character banayega.') }}
                        style={{ background: '#1a1a1a', color: gold, border: `1px solid ${gold}`, borderRadius: 999, padding: '7px 12px', fontWeight: 800, cursor: 'pointer' }}>
                        Image hatao
                      </button>
                    </div>
                  </div>
                )}
                <p style={{ color: '#9a937e', fontSize: 12, margin: '8px 0 0' }}>
                  Privacy: tumhari image sirf is video ko banane ke liye use hogi. Mugtee use save ya share nahi karta.
                </p>
              </div>
            </div>
          </details>

          <button style={{ ...btn, width: '100%', marginTop: 16 }} onClick={make}>
            Plan banao (free) — {isDoc ? `${duration / 60} minute Documentary · Landscape` : `${duration}s · ${aspect === '9:16' ? 'Vertical' : 'Landscape'}`}
          </button>
          <p style={{ color: '#cfc8b4', marginBottom: 0 }}>{msg}</p>

        </section>

        {/* CANVAS */}
        <section id="step-3" style={{ ...card, marginTop: 16 }}>
          <h2 style={{ marginTop: 0, color: gold }}>Step 3 — Storyboard dekho</h2>
          <h3 style={{ marginTop: 0 }}>Canvas — Storyboard {plan ? `· ${plan.scenes.length} scene · ${plan.totalSec} second` : ''}</h3>
          {!plan && <p style={{ color: '#9a937e' }}>Idea likho, scene yahan dikhenge. Har scene mein wahi locked character rahega.</p>}
          {plan && (
            <div style={{ background: '#0d0d0d', border: '1px solid #3a3220', borderRadius: 12, padding: 12, marginBottom: 14 }}>
              <b style={{ color: gold }}>Video se pehle storyboard dekho</b>
              <p style={{ color: '#cfc8b4', margin: '6px 0 10px' }}>
                Har scene ki alag image banegi, koi credit nahi katega. Koi changes ho to scene ke neeche badal kar uski image dobara banao.
                Sab theek ho to OK dabao — video OK ke baad hi banega, aur OK ki hui image se hi banega.
              </p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button style={{ ...btn, padding: '12px 18px', fontSize: 15, opacity: storyboardBusy ? 0.6 : 1 }} disabled={storyboardBusy} onClick={makeStoryboard}>
                  {storyboardBusy ? 'Storyboard ban raha hai…' : storyboardReady ? 'Storyboard dobara banao (free)' : 'Storyboard banao (free)'}
                </button>
                <button style={{ ...btn, padding: '12px 18px', fontSize: 15, background: storyboardOk ? '#2e7d32' : '#1a1a1a', color: storyboardOk ? '#fff' : gold, border: `1px solid ${storyboardOk ? '#2e7d32' : gold}`, opacity: storyboardReady && !storyboardBusy ? 1 : 0.5 }}
                  disabled={!storyboardReady || storyboardBusy}
                  onClick={() => { setStoryboardOk(true); setMsg('Storyboard OK ho gaya. Ab neeche video banao — video inhi images se banega.') }}>
                  {storyboardOk ? '✓ Storyboard OK hai' : 'Storyboard OK hai, video banao'}
                </button>
              </div>
              {!storyboardReady && <p style={{ color: '#9a937e', fontSize: 13, margin: '8px 0 0' }}>Video wala button storyboard OK ke baad hi chalega.</p>}
            </div>
          )}
          {plan?.seriesDays && <ul>{plan.seriesDays.map(d => <li key={d}>{d}</li>)}</ul>}
          {plan?.documentary && (
            <div style={{ marginBottom: 14 }}>
              <p style={{ color: '#cfc8b4', marginTop: 0 }}>{plan.documentary.renderNote}</p>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {plan.documentary.chapters.map(c => (
                  <button key={c.id} style={pill(docChapter === c.id)} onClick={() => setDocChapter(c.id)}>
                    Chapter {c.id} · {c.title} · {Math.round(c.durationSec / 60 * 10) / 10} min
                  </button>
                ))}
              </div>
              {docCh && (
                <div style={{ background: '#0d0d0d', border: '1px solid #3a3220', borderRadius: 12, padding: 12, marginTop: 10 }}>
                  <b style={{ color: gold }}>Research checklist — Chapter {docCh.id}</b>
                  <ul style={{ margin: '8px 0 0', paddingLeft: 18, color: '#cfc8b4' }}>
                    {docCh.research.map(r => <li key={r}>{r}</li>)}
                    {plan.documentary.researchChecklist.map(r => <li key={r}>{r}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: `repeat(auto-fill,minmax(${aspect === '9:16' ? 170 : 260}px,1fr))` }}>
            {(plan?.documentary ? renderScenes : plan?.scenes ?? []).map(s => (
              <article key={s.id} style={{ background: '#0d0d0d', border: '1px solid #262626', borderRadius: 14, overflow: 'hidden' }}>
                {storyboardImages[s.id] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={storyboardImages[s.id]} alt={s.title}
                    style={{ width: '100%', aspectRatio: aspect === '9:16' ? '9/12' : '16/9', objectFit: 'cover', display: 'block' }} />
                ) : (
                  <div style={{
                    aspectRatio: aspect === '9:16' ? '9/12' : '16/9', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12, textAlign: 'center',
                    background: 'linear-gradient(165deg,#1d1a10,#101010)', color: '#9a937e',
                  }}>
                    Storyboard image yahan dikhegi
                  </div>
                )}
                <div style={{ padding: 12 }}>
                  <p style={{ color: gold, fontWeight: 800, margin: '0 0 8px' }}>{s.durationSec} second</p>
                  <label style={{ color: '#9a937e', fontSize: 12, fontWeight: 800 }}>TITLE</label>
                  <input style={inp} value={s.title} aria-label="Scene title"
                    onChange={e => editScene(s.id, { title: e.target.value }, false)} />
                  <label style={{ color: '#9a937e', fontSize: 12, fontWeight: 800 }}>AWAAZ WALI LINE</label>
                  <textarea style={{ ...inp, resize: 'vertical' }} rows={2} value={s.voiceLine} aria-label="Awaaz wali line"
                    onChange={e => editScene(s.id, { voiceLine: e.target.value }, false)} />
                  <label style={{ color: '#9a937e', fontSize: 12, fontWeight: 800 }}>IMAGE MEIN KYA DIKHE</label>
                  <textarea style={{ ...inp, resize: 'vertical' }} rows={3} value={s.visual} aria-label="Image mein kya dikhe"
                    onChange={e => editScene(s.id, { visual: e.target.value, imagePrompt: '' }, true)} />
                  <button onClick={() => redoStoryboardScene(s.id)} disabled={storyboardBusy}
                    style={{ background: '#1a1a1a', color: gold, border: `1px solid ${gold}`, borderRadius: 999, padding: '7px 12px', fontWeight: 800, cursor: 'pointer', opacity: storyboardBusy ? 0.6 : 1 }}>
                    {storyboardImages[s.id] ? 'Is scene ki image dobara banao' : 'Is scene ki image banao'}
                  </button>
                </div>
              </article>))}
          </div>
        </section>

        {/* TIMELINE + RENDER */}
        {plan && (
          <section id="step-4" style={{ ...card, marginTop: 16 }}>
            <h2 style={{ marginTop: 0, color: gold }}>Step 4 — Awaaz aur credit pakka karo</h2>
            <h3 style={{ marginTop: 0 }}>Timeline — {plan.totalSec} second · {aspect === '9:16' ? 'Vertical 9:16 (720×1280)' : 'Landscape 16:9 (1280×720)'}</h3>
            <div style={{ display: 'flex', gap: 4 }}>
              {plan.scenes.map(s => (
                <div key={s.id} style={{ flex: s.durationSec, background: gold, color: '#111', borderRadius: 6, padding: 6, fontSize: 12, fontWeight: 800, textAlign: 'center' }}>{s.id}</div>
              ))}
            </div>
            <p style={{ color: '#cfc8b4' }}>{plan.caption}<br />{plan.hashtags.join(' ')}</p>
            {plan.documentary && docCh && (
              <p style={{ color: '#cfc8b4' }}>
                Poori documentary credit: storyboard-motion <b style={{ color: gold }}>{plan.documentary.creditsStoryboard}</b>,
                animation <b style={{ color: gold }}>{plan.documentary.creditsAnimation}</b> (35 second = 35 / 270 credit wala hisaab).
                Abhi sirf Chapter {docCh.id} banege — {renderScenes.length} scene, {cost} credit. Baaki chapter ek-ek karke banao, phir jodo.
              </p>
            )}
            <div style={{ marginTop: 12 }}>
              <div style={label}>AWAAZ CHUNO</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button style={pill(voiceProvider === 'opensource')} onClick={() => setVoiceProvider('opensource')}>🎙️ Open-source · Free</button>
                <button style={pill(voiceProvider === 'elevenlabs')} onClick={() => setVoiceProvider('elevenlabs')}>✨ ElevenLabs</button>
                <button style={pill(voiceProvider === 'gemini')} onClick={() => setVoiceProvider('gemini')}>♊ Gemini Awaaz</button>
              </div>
              <p style={{ color: '#9a937e', fontSize: 12, margin: '8px 0 0' }}>
                {voiceProvider === 'opensource'
                  ? 'VoiceStudio / Kokoro / Piper — free, ya apna server jodo'
                  : voiceProvider === 'gemini' ? 'Gemini ki natural Hindi awaaz'
                  : serverElevenKey ? 'ElevenLabs awaaz server key se lagegi. Key fail ho to generation rukegi — awaaz chup-chaap nahi badlegi.'
                  : 'ElevenLabs ke liye apni API key browser mein khud paste karo. Key na ho to generation rukegi — awaaz chup-chaap nahi badlegi.'}
              </p>
              <details style={{ marginTop: 10 }}>
                <summary style={{ cursor: 'pointer', fontWeight: 800, color: gold, fontSize: 13 }}>🔑 Apni API key / apna voice server</summary>
                <div style={{ marginTop: 10 }}>
                  {voiceProvider === 'elevenlabs' ? (<>
                    <input style={inp} type="password" autoComplete="off" value={elevenKey}
                      onChange={e => setElevenKey(e.target.value)} placeholder="ElevenLabs API key (optional)" aria-label="ElevenLabs API key" />
                    <input style={inp} value={elevenVoiceId}
                      onChange={e => setElevenVoiceId(e.target.value)} placeholder="Voice ID (optional)" aria-label="ElevenLabs Voice ID" />
                  </>) : (<>
                    <input style={inp} value={osUrl}
                      onChange={e => setOsUrl(e.target.value)} placeholder="Apna TTS server URL — https://… (optional)" aria-label="Open-source TTS server URL" />
                    <input style={inp} type="password" autoComplete="off" value={osKey}
                      onChange={e => setOsKey(e.target.value)} placeholder="Us server ki API key (optional)" aria-label="Open-source server API key" />
                    <input style={inp} value={osVoice}
                      onChange={e => setOsVoice(e.target.value)} placeholder="Voice naam (optional)" aria-label="Open-source voice naam" />
                  </>)}
                  <p style={{ color: '#9a937e', fontSize: 12, margin: 0 }}>
                    Key browser mein khud paste karo. Key sirf is page par rehti hai, save nahi hoti, chat mein kabhi mat bhejo. ElevenLabs chuna hai aur key nahi hai to generation rukegi, awaaz chup-chaap nahi badlegi.
                  </p>
                </div>
              </details>
            </div>
            <div id="step-5" style={{ background: '#0d0d0d', border: '1px solid #3a3220', borderRadius: 12, padding: 12, marginBottom: 12, marginTop: 14 }}>
              <b style={{ color: gold }}>Step 5 — Video haath mein. Banne se pehle pakka karo</b>
              <p style={{ color: '#cfc8b4', margin: '8px 0' }}>
                🔒 Locked character: <b>{char.name}</b> — {char.look}{charImage ? ' (upload ki hui image se)' : ''}. Har scene mein yahi character rahega.
              </p>
              <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', color: '#f5f0e1', cursor: 'pointer' }}>
                <input type="checkbox" checked={charConfirmed} onChange={e => setCharConfirmed(e.target.checked)} style={{ marginTop: 3 }} />
                <span>Haan, yahi locked character hai — isi par video banao.</span>
              </label>
              <p style={{ color: '#cfc8b4', margin: '10px 0 0' }}>
                {renderMode === 'animation'
                  ? `🎞️ Animation chuna hai (${cost} credit): character asal mein chalega-bolega.`
                  : `🖼️ Storyboard-motion chuna hai (${cost} credit): tasveer zoom/pan hogi, character nahi hilega — ye full animation nahi hai.`}
                <br />⏱️ Samay: {renderScenes.reduce((a, sc) => a + sc.durationSec, 0)} second ka video banega, chuna samay bhi yahi hai.
                <br />💰 Credit hisaab: balance <b style={{ color: gold }}>{credits}</b>, is video ke <b style={{ color: gold }}>{cost}</b> lagenge
                {credits >= cost ? <>, baad mein <b style={{ color: gold }}>{credits - cost}</b> bachenge.</> : <>, <b style={{ color: '#ff9d9d' }}>{cost - credits} kam pad rahe hain</b> — video nahi banega, koi credit nahi katega. Storyboard-motion {previewStoryboard.cost} credit mein ya 360 quality par {preview360.cost} credit mein ban sakta hai.</>}
              </p>
            </div>
            <p style={{ color: '#9a937e' }}>
              Chuna hua: <b style={{ color: '#f5f0e1' }}>{renderMode === 'animation' ? 'Animation · HF Wan' : 'Storyboard-motion · Free'}</b>
              {' · '}<b style={{ color: '#f5f0e1' }}>{voiceProvider === 'elevenlabs' ? 'ElevenLabs awaaz' : voiceProvider === 'gemini' ? 'Gemini awaaz' : 'Open-source awaaz (free)'}</b>
              {' · '}{cost} credit lagega. Storyboard free hai, pehle storyboard dekho aur OK karo, credit sirf MP4 render par ek baar katega.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
<button style={{ ...btn, flex: '1 1 240px', opacity: storyboardOk && charConfirmed && credits >= cost ? 1 : 0.55 }} onClick={renderMp4}>
                {!storyboardOk ? 'Pehle storyboard dekho aur OK karo' : !charConfirmed ? 'Pehle locked character confirm karo' : credits < cost ? `Credit kam hain — ${cost - credits} aur chahiye` : plan.documentary ? `Chapter ${docChapter} ka MP4 banao — ${cost} credit` : `MP4 video banao — ${cost} credit`}
              </button>
              {plan.documentary && (
                <button style={{ ...btn, background: '#1a1a1a', color: gold, border: `1px solid ${gold}` }} onClick={() => download('mugtee-documentary-script.txt',
                  plan.documentary!.chapters.map(c =>
                    `\n=== Chapter ${c.id}: ${c.title} (${c.durationSec} second) ===\n` +
                    `Research: ${c.research.join(' | ')}\n` +
                    plan.scenes.filter(sc => sc.id >= c.sceneFrom && sc.id <= c.sceneTo)
                      .map(sc => `[Scene ${sc.id} · ${sc.visualType}] ${sc.voiceLine}\n  Visual: ${sc.visual}`).join('\n')
                  ).join('\n') + `\n\nResearch checklist:\n- ${plan.documentary!.researchChecklist.join('\n- ')}\n`
                )}>Poori script download</button>
              )}
              <button style={{ ...btn, background: '#1a1a1a', color: gold, border: `1px solid ${gold}` }} onClick={() => download('mugtee-plan.json', JSON.stringify(plan, null, 2))}>Plan download</button>
              <button style={{ ...btn, background: '#1a1a1a', color: gold, border: `1px solid ${gold}` }} onClick={() => download('captions.srt', toSrt(plan))}>Captions download</button>
            </div>
            {videoUrl && (
              <div style={{ marginTop: 16 }}>
                <video src={videoUrl} controls playsInline style={{ width: '100%', maxWidth: aspect === '9:16' ? 360 : 640, borderRadius: 14, display: 'block' }} />
                <a href={videoUrl} download="mugtee-video.mp4" style={{ ...btn, display: 'block', textAlign: 'center', textDecoration: 'none', marginTop: 12, boxSizing: 'border-box' }}>
                  Video download karo
                </a>
                <button style={{ ...btn, width: '100%', marginTop: 8, background: '#1a1a1a', color: gold, border: `1px solid ${gold}` }} onClick={async () => {
                  if (!videoBlob) return
                  const file = new File([videoBlob], 'mugtee-video.mp4', { type: 'video/mp4' })
                  if ((navigator as any).canShare?.({ files: [file] })) await (navigator as any).share({ files: [file], title: 'Mugtee video' }).catch(() => {})
                  else setMsg('Share nahi khula. Upar wale download button ko dabao, ya video ko dabakar rakho aur Save Video chuno.')
                }}>Phone mein save / share karo</button>
                <p style={{ color: '#9a937e' }}>iPhone par download na ho to video ko dabakar rakho, phir Save Video chuno.</p>
                {lastCharge > 0 && !refundDone && (
                  <button style={{ ...btn, width: '100%', marginTop: 8, background: '#1a1a1a', color: '#f5f0e1', border: '1px solid #3a3a3a' }} onClick={() => {
                    const back = credits + lastCharge
                    setCredits(back); localStorage.setItem('mugtee-credits', String(back))
                    setRefundDone(true); setLastCharge(0)
                    setMsg('Credit wapas mil gaya. Video tumhara hi hai, dobara muft banao — is baar awaaz aur motion proper aayega.')
                  }}>Video achha nahi laga — credit wapas karo</button>
                )}
                {refundDone && <p style={{ color: gold, fontWeight: 800 }}>Credit wapas mil gaya hai. Dobara video muft banao.</p>}
              </div>
            )}
          </section>
        )}

        <footer style={{ marginTop: 20, color: '#9a937e', textAlign: 'center' }}>
          Plans: {PLANS.map(p => `${p.name} ₹${p.price}`).join(' · ')} — pehla video free.
        </footer>
      </div>
    </main>
  )
}
