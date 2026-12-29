import 'server-only'
import { geminiResearchImagePrompt } from './gemini.server'

// Research karke image prompt (Vaibhav, 28 Dec 2026 22:48 IST):
// "images ho generate ho woh script k according ho, research kar k
// hi image prompt banaye aur image banaye."
// Pehle imagePrompt sirf generic mahaul tha (world.sceneEn + light),
// script ki line/action prompt mein jaata hi nahi tha — isliye image
// script se alag banti thi. Ab har scene par:
//   1. Topic ki research (Gemini + Google Search grounding) — jagah,
//      samay, kapde, cheezein, chinh tathya se pakke.
//   2. Usi research + scene ki asal voice line/visual se English
//      image prompt — wahi pal dikhe jo line bol rahi hai.
//   3. Gemini na chale to script-derived fallback prompt (line ke
//      shabd -> English visual cheezein), generic mahaul kabhi nahi.
// Research notes topic par cache hote hain taki har scene par search
// dobara na lage; prompt har scene ka alag banta hai.

export interface ResearchPromptInput {
  idea?: string
  topic?: string
  sceneTitle: string
  voiceLine: string
  visual?: string
  character: { name: string; look: string; lookEn?: string }
  aspect: '9:16' | '16:9'
  videoType?: string
}

export interface ResearchPromptResult {
  prompt: string
  source: 'gemini-research' | 'gemini-knowledge' | 'script-fallback'
  researchNotes: string
}

const cache = new Map<string, { notes: string; at: number }>()
const CACHE_MS = 30 * 60 * 1000

// Hindi/Hinglish shabd -> English visual cheez. Fallback prompt mein
// script ki line se yahi cheezein uth kar image mein dikhti hain.
const WORD_VISUALS: [RegExp, string][] = [
  [/krishna|keshav|madhav/i, 'Lord Krishna blue skin, golden crown with peacock feather, yellow pitambar dhoti, flute at waist, teaching gesture'],
  [/arjun/i, 'Arjuna adult male warrior in ancient kshatriya armour holding tall Gandiva bow, listening'],
  [/geeta|gita|shlok/i, 'Bhagavad Gita teaching moment, Krishna speaking, Arjuna listening'],
  [/kurukshetra|yuddh|ladai|mahabharat/i, 'Kurukshetra battlefield at dawn, distant armies, war flags, dust'],
  [/rath/i, 'wooden war chariot with horses and saffron flag behind them'],
  [/dhanush|teer|baan/i, 'a bow and arrows'],
  [/shankh/i, 'a conch shell being blown'],
  [/hanuman/i, 'Lord Hanuman with gada mace and saffron flag'],
  [/mandir|pooja|diya|aarti/i, 'a temple corner with lit diya lamps and marigold flowers'],
  [/paisa|rupay|bank|emi|loan|karz|bachat|invest/i, 'Indian rupee notes, a bank passbook and calculator on a table'],
  [/phone|mobile|otp|call|message|whatsapp/i, 'a smartphone with a glowing screen in hand'],
  [/school|padhai|exam|student|kitab|copy/i, 'school books, notebook and pencil on a study desk'],
  [/doctor|hospital|dawai|bimari|sehat/i, 'a clean clinic room with a doctor desk and medicine bottles'],
  [/brownie|cake|chocolate/i, 'a chocolate brownie tray coming out of a warm oven, cocoa and butter nearby'],
  [/khana|rasoi|kitchen|chai|recipe/i, 'a warm Indian kitchen with a steaming pan and spice bowls'],
  [/jungle|saanp|naag|ped/i, 'a lush green Indian jungle with a big banyan tree'],
  [/baby|bacch|pui/i, 'a happy baby girl with a red bow in a colorful room'],
  [/maa|mummy/i, 'a caring Indian mother in a colorful saree'],
  [/dadi|nani|budhi|buzurg/i, 'a kind elderly Indian grandmother with white hair bun'],
  [/cricket|ball|bat/i, 'a cricket bat and ball on a sunny ground'],
  [/gaadi|car|bike/i, 'an Indian street with a car and auto rickshaw'],
  [/train|station/i, 'an Indian railway station with a train arriving'],
  [/bazaar|dukaan|shop/i, 'a small Indian shop counter full of goods'],
  [/office|kaam|job|naukri/i, 'a modern office desk with laptop and files'],
  [/computer|editing|video|camera/i, 'a video editing desk with glowing monitors, keyboard and microphone'],
  [/robot|mugtee/i, 'a black and gold hooded robot with gold cat ears at an editing desk'],
  [/ghar|parivaar|family/i, 'a warm Indian family living room'],
  [/baarish|paani|nadi/i, 'rain clouds and wet streets with puddles'],
  [/sooraj|subah|suraj/i, 'golden sunrise light'],
  [/raat|chaand|taare/i, 'a calm night sky with moon and stars'],
  [/khushi|muskurahat|hansi/i, 'joyful smiling expression'],
  [/darr|tension|pareshani|mushkil/i, 'a worried thoughtful expression'],
  [/jeet|safalta|sapna/i, 'a triumphant hopeful pose looking at the horizon'],
]

export function scriptFallbackPrompt(input: ResearchPromptInput): string {
  const text = `${input.idea || ''} ${input.topic || ''} ${input.sceneTitle} ${input.voiceLine} ${input.visual || ''}`
  const mustShow = WORD_VISUALS.filter(([re]) => re.test(text)).map(([, v]) => v)
  const look = input.character.lookEn || input.character.look || input.character.name
  const parts = [
    look,
    // Must-show pehchan pehle — katai mein bache. Boli hui line ka
    // uddharan nahi: Hinglish shabd model ko bhatkate the aur
    // 420 seema mein pehchan kat jaati thi (28 Dec QC).
    mustShow.length ? `must clearly show: ${[...new Set(mustShow)].slice(0, 5).join('; ')}` : '',
    input.visual ? `scene action: ${input.visual}` : '',
    'expressive face matching the line, looking toward camera',
    input.aspect === '9:16' ? 'vertical composition' : 'landscape composition',
    'identical face hairstyle and outfit in every scene, no text, no watermark, no captions',
  ].filter(Boolean)
  return parts.join(', ')
}

export async function researchSceneImagePrompt(
  input: ResearchPromptInput,
): Promise<ResearchPromptResult> {
  const key = `${(input.idea || input.topic || '').toLowerCase().slice(0, 120)}|${input.character.name}`
  const hit = cache.get(key)
  const cachedNotes = hit && Date.now() - hit.at < CACHE_MS ? hit.notes : ''
  const gem = await geminiResearchImagePrompt({
    idea: input.idea || input.topic || input.sceneTitle,
    topic: input.topic,
    sceneTitle: input.sceneTitle,
    voiceLine: input.voiceLine,
    visual: input.visual,
    character: input.character,
    aspect: input.aspect,
    cachedResearchNotes: cachedNotes || undefined,
  }).catch(() => null)
  if (gem) {
    if (gem.researchNotes) cache.set(key, { notes: gem.researchNotes, at: Date.now() })
    return { prompt: gem.imagePrompt, source: gem.grounded ? 'gemini-research' : 'gemini-knowledge', researchNotes: gem.researchNotes || cachedNotes }
  }
  return { prompt: scriptFallbackPrompt(input), source: 'script-fallback', researchNotes: cachedNotes }
}
