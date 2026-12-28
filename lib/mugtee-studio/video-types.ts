// Video type chunav (Vaibhav, 28 Dec 2026 20:07 IST): user khud
// chune video kaisa dikhe — 2D, 3D Pixar, realistic, documentary
// aur jitne option ban sakein. Type style prompt se lagta hai:
// storyboard image aur animation prompt dono mein wahi style
// jaata hai, character lock har type mein rahta hai. Sachchai:
// realistic bhi AI tasveer hai, asal camera footage ka daava nahi.
export type VideoTypeId =
  | '3d-pixar' | '2d-cartoon' | 'realistic' | 'documentary'
  | 'anime' | 'clay' | 'kahani-kitab' | 'stickman' | 'comic'

export interface VideoType {
  id: VideoTypeId
  label: string
  emoji: string
  desc: string
  bestFor: string
  /** Image prompt ke shuru mein lagne wala English style. */
  stylePrompt: string
  /** Animation prompt mein harkat ka andaaz. */
  motionPrompt: string
}

export const VIDEO_TYPES: VideoType[] = [
  {
    id: '3d-pixar', label: '3D Pixar', emoji: '🧸',
    desc: 'Golu-molu 3D character, film jaisi roshni',
    bestFor: 'Kahani, bachche, family video',
    stylePrompt: '3D Pixar animation still, soft cinematic light, rounded friendly character design',
    motionPrompt: 'smooth 3D character animation, expressive face, gentle squash and stretch',
  },
  {
    id: '2d-cartoon', label: '2D Cartoon', emoji: '🎨',
    desc: 'Sapaat rang, saaf line, TV cartoon jaisa',
    bestFor: 'Funny reel, bachcho ki rhyme, explainer',
    stylePrompt: 'flat 2D cartoon illustration, bold clean outlines, bright flat colors, simple shapes',
    motionPrompt: 'classic 2D cartoon motion, snappy poses, simple background movement',
  },
  {
    id: 'realistic', label: 'Realistic', emoji: '📷',
    desc: 'Asal insaan jaisa, camera photo andaaz',
    bestFor: 'Ad, product, asal jagah wali kahani',
    stylePrompt: 'photorealistic cinematic still, real human skin texture, natural daylight, shallow depth of field, shot on cinema camera',
    motionPrompt: 'natural realistic human motion, subtle facial expression, slow cinematic camera move',
  },
  {
    id: 'documentary', label: 'Documentary', emoji: '🎥',
    desc: 'Lamba video, chapter-wise, map aur B-roll',
    bestFor: 'History, business, asal tathya wali film',
    stylePrompt: 'documentary film still, archival B-roll look, natural colors, wide establishing shot',
    motionPrompt: 'slow documentary camera pan, observational real-world movement',
  },
  {
    id: 'anime', label: 'Anime', emoji: '🌸',
    desc: 'Japanese anime andaaz, badi aankhein',
    bestFor: 'Kahani, emotion, yuva audience',
    stylePrompt: 'Japanese anime illustration, cel shading, expressive big eyes, detailed background art',
    motionPrompt: 'anime style motion, dramatic expression change, wind in hair and clothes',
  },
  {
    id: 'clay', label: 'Clay / Stop-motion', emoji: '👐',
    desc: 'Mitti ke bane character, haath ka kaam jaisa',
    bestFor: 'Bachche, funny, haath-bani kala',
    stylePrompt: 'claymation stop-motion still, handmade plasticine character, visible fingerprints in clay, miniature set',
    motionPrompt: 'stop-motion clay animation, slightly jerky handmade movement',
  },
  {
    id: 'kahani-kitab', label: 'Kahani Kitab', emoji: '📖',
    desc: 'Paani ke rang wali kitab ki tasveer',
    bestFor: 'Bachcho ki kahani, seekh, soft video',
    stylePrompt: 'watercolor storybook illustration, soft pastel colors, gentle paper texture, dreamy light',
    motionPrompt: 'gentle storybook pan and zoom, soft dreamy movement',
  },
  {
    id: 'stickman', label: 'Stickman / Whiteboard', emoji: '✏️',
    desc: 'Safed board par simple drawing',
    bestFor: 'Padhaai, paisa, system samjhana',
    stylePrompt: 'minimal stickman whiteboard drawing, black marker lines on white board, simple doodle icons',
    motionPrompt: 'whiteboard drawing animation, lines appearing step by step',
  },
  {
    id: 'comic', label: 'Comic', emoji: '💥',
    desc: 'Comic kitab ke panel jaisa zor-daar andaaz',
    bestFor: 'Action, funny, dhamakedaar hook',
    stylePrompt: 'bold comic book illustration, halftone dots, strong ink outlines, dramatic colors',
    motionPrompt: 'comic panel zoom with punchy dramatic movement',
  },
]

export const DEFAULT_VIDEO_TYPE: VideoTypeId = '3d-pixar'

export function videoTypeById(id: unknown): VideoType {
  return VIDEO_TYPES.find(t => t.id === id) ?? VIDEO_TYPES[0]
}

export function normalizeVideoType(id: unknown): VideoTypeId {
  return videoTypeById(id).id
}

// Purane prompt ke shuru ka style hata kar chuna style lagao —
// warna "3D Pixar still: ..." par 2D chunne se bhi 3D banta rahega.
const OLD_STYLE_PREFIX = /^(3D Pixar( animation)? still|flat 2D cartoon illustration|photorealistic cinematic still|documentary film still|Japanese anime illustration|claymation stop-motion still|watercolor storybook illustration|minimal stickman whiteboard drawing|bold comic book illustration)[^:,]*[:,]?\s*/i

export function applyVideoTypeStyle(prompt: string, typeId: unknown): string {
  const t = videoTypeById(typeId)
  const rest = String(prompt || '').replace(OLD_STYLE_PREFIX, '').trim()
  return rest ? `${t.stylePrompt}: ${rest}` : t.stylePrompt
}
