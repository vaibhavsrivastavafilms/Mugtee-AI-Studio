// Mugtee Documentary — lamba video, documentary style (Vaibhav, 28 Dec 2026).
// Reel se seekh: ek line -> research -> script -> clip -> map/timeline
// -> edit -> awaaz. Mugtee apne tareeke se: chapter-wise script, har
// chapter ke saath research checklist, B-roll visual (map, timeline,
// chart, archival, aerial), host sirf shuruaat/ant mein locked character.
// Tathya invent nahi hote: narration kahani ka dhaancha hai, asal
// tareekh/number research checklist se verify karke bhare jate hain.
// Format lock: 2 minute ya lamba = Landscape 16:9. Default 11 minute.
// Render chapter-wise hota hai — poori film ek request mein nahi banti.
import type { CharacterLock, Plan, Scene } from './pipeline'
import { VIDEO_CREDIT_COST } from './render-plan'
import { qcBrollPrompt, qcImagePrompt } from './prompt-qc'

export const DOCUMENTARY_DURATIONS_SEC = [120, 300, 480, 660] as const
export const DOCUMENTARY_SCENE_SEC = 10

export interface DocumentaryChapter {
  id: number
  title: string
  role: string
  sceneFrom: number
  sceneTo: number
  durationSec: number
  /** Is chapter ke tathya kahan se verify karne hain. */
  research: string[]
}

export interface DocumentaryMeta {
  style: 'documentary-long'
  chapters: DocumentaryChapter[]
  researchChecklist: string[]
  renderNote: string
  creditsStoryboard: number
  creditsAnimation: number
}

/** Chuna samay pakka karo: 2/5/8/11 minute, default 11 minute. */
export function normalizeDocumentaryDuration(durationSec?: number, idea = ''): number {
  if (durationSec && (DOCUMENTARY_DURATIONS_SEC as readonly number[]).includes(durationSec)) return durationSec
  const m = idea.toLowerCase().match(/(\d+)\s*(minute|min)/)
  if (m) {
    const want = Math.min(660, Math.max(120, Number(m[1]) * 60))
    return DOCUMENTARY_DURATIONS_SEC.find(d => d >= want) ?? 660
  }
  return 660
}

/** Documentary credit hisaab wahi purana: 35 credit = 35 second
 *  storyboard-motion, 270 credit = 35 second animation. Lamba video
 *  isliye zyada credit — page par saaf dikhta hai, chhupa nahi. */
export function documentaryCredits(totalSec: number): { storyboard: number; animation: number } {
  return {
    storyboard: Math.ceil(totalSec * (VIDEO_CREDIT_COST.storyboardMotion / 35)),
    animation: Math.ceil(totalSec * (VIDEO_CREDIT_COST.animation / 35)),
  }
}
export function documentaryChapterCost(chapterSec: number, mode: 'animation' | 'storyboard-motion'): number {
  const c = documentaryCredits(chapterSec)
  return mode === 'animation' ? c.animation : c.storyboard
}

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function shuffled<T>(r: () => number, arr: readonly T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[copy[i], copy[j]] = [copy[j], copy[i]] }
  return copy
}

interface ChapterRole {
  role: string
  title: string
  lines: string[]
  research: string[]
  visuals: VisualType[]
}
type VisualType = 'host' | 'aerial' | 'map' | 'timeline' | 'chart' | 'archival' | 'location' | 'document'

const ROLES: Record<string, ChapterRole> = {
  hook: {
    role: 'hook', title: 'Shuruaat — Sawal',
    visuals: ['aerial', 'host', 'location', 'archival', 'map', 'document'],
    research: ['Shuruaat wala daava sabse pakka rakho — primary source se verify', 'Hook mein number/tareekh ho to source link description ke liye note karo'],
    lines: [
      '{topic} ki kahani wahan se shuru hoti hai, jahan sabse kam log dekhte hain.',
      'Ek sawal hai jo {topic} ko lekar har koi poochhta hai, par jawab aadha milta hai.',
      'Aaj hum {topic} ko upar se nahi, andar se dekhenge — shuruaat se ant tak.',
      'Jo dikhta hai woh poori kahani nahi hoti. {topic} ke peeche ek aur duniya hai.',
      'Ye kahani ek jagah, ek samay aur kuch faislon ki hai — {topic} ki kahani.',
      'Ruko. {topic} par aage badhne se pehle ye samajhna zaroori hai ki shuruaat kahan hui thi.',
      'Har badi kahani ke peeche ek chhota sa pal hota hai. {topic} mein woh pal ye tha.',
      'Log {topic} ka naam jaante hain, par uski asal kahani kam logon ko pata hai.',
      'Aaj ka safar lamba hai, par har mod par ek naya sach khulega.',
      'Sochho, agar woh ek faisla alag hota, to {topic} ki kahani kuch aur hoti.',
      'Ye sirf jaankari nahi hai, ye ek safar hai — {topic} ke saath, kadam dar kadam.',
      'Shuruaat mein sab aasan lagta tha. Phir kahani ne mod liya.',
    ],
  },
  background: {
    role: 'background', title: 'Peeche Ki Kahani',
    visuals: ['map', 'timeline', 'archival', 'location', 'document', 'aerial'],
    research: ['Tareekh aur jagah official/record source se verify karo', 'Purani photo/archive use ho to permission/licence pakka karo', 'Map par jagah sahi dikhe, andaze se pin mat lagao'],
    lines: [
      'Peeche chalte hain. {topic} ki jad us samay mein hai jab haalaat bilkul alag the.',
      'Us daur ko samjhe bina aaj ki baat samajh nahi aayegi.',
      'Map par dekho — kahani yahan se shuru hokar dheere-dheere phailti gayi.',
      'Samay ke saath log badle, jagah badli, par sawal wahi raha.',
      'Jo kagaz aur record bache hain, woh is daur ki gawahi dete hain.',
      'Har saal ek nayi parat judti gayi, aur {topic} badi kahani banta gaya.',
      'Us samay ke faisle chhote lage the, asar bada nikla.',
      'Kuch naam samne aaye, kuch peeche reh gaye — dono ka hissa hai is kahani mein.',
      'Jagah wahi thi, par uska matlab badal raha tha.',
      'Ye woh daur tha jab {topic} ki neev pad rahi thi, chupchaap.',
      'Aankdon se zyada zaroori hai us samay ka mahaul samajhna.',
      'Yahin se woh raasta nikla jo aaj tak jaata hai.',
    ],
  },
  kahani: {
    role: 'kahani', title: 'Asal Kahani',
    visuals: ['location', 'archival', 'document', 'aerial', 'timeline', 'chart'],
    research: ['Har bade daave ke peeche source rakho, bina source wala daava script se hatao', 'Number chart mein dikhao to asal number verify karke hi likho'],
    lines: [
      'Ab asal kahani par aate hain. {topic} ka sabse bada hissa yahin hai.',
      'Ek ke baad ek ghatna judi, aur tasveer saaf hoti gayi.',
      'Jo log is kahani ke beech mein the, unke liye ye roz ka sangharsh tha.',
      'Bahar se sab seedha lagta hai, andar har kadam par rukawat thi.',
      'Ek faisla, phir uska asar, phir agla faisla — yahi is kahani ki lay hai.',
      'Kuch cheezein kagaz par thi, kuch sirf logon ki yaadon mein.',
      'Yahan kahani tez hoti hai, kyunki samay kisi ka intezaar nahi karta.',
      'Jo jeeta woh bhi thaka, jo haara woh bhi kuch seekh gaya.',
      'Is mod par {topic} sirf ek naam nahi raha, ek pehchan ban gaya.',
      'Chhoti jeetein judti gayin, aur ek din bada badlaav dikha.',
      'Har ghatna ke peeche ek wajah thi, aur har wajah ke peeche ek insaan.',
      'Kahani yahan rukti nahi — sabse mushkil hissa abhi baaki hai.',
    ],
  },
  sangharsh: {
    role: 'sangharsh', title: 'Sangharsh Aur Rukawat',
    visuals: ['location', 'document', 'archival', 'chart', 'aerial', 'timeline'],
    research: ['Vivaad wala hissa dono paksh ke source se check karo, ek-tarfa daava mat karo', 'Kisi vyakti par aarop ho to pakka saboot bina naam mat lo'],
    lines: [
      'Har kahani mein ek daur aata hai jab sab rukta hua lagta hai.',
      'Rukawatein sirf bahar se nahi aayin, andar bhi sawal uthe.',
      'Paisa, samay aur bharosa — teeno ki pariksha ek saath hui.',
      'Kuch log peeche hate, kuch aur mazbooti se khade ho gaye.',
      'Galtiyan bhi hui, aur unhi galtiyon ne raasta dikhaya.',
      'Ye woh hissa hai jo aam taur par kahani se kaat diya jaata hai. Hum nahi kaatenge.',
      'Dabav badha, par kahani ka sur nahi toota.',
      'Jo bacha, wahi asal taakat thi — baaki sab dikhawa tha.',
      'Sangharsh ne {topic} ko kamzor nahi kiya, use asal roop diya.',
      'Ek pal aisa bhi aaya jab ant paas lagne laga tha.',
      'Phir bhi kaam ruka nahi. Yahi is kahani ki sabse badi baat hai.',
      'Is daur ko samajh liya, to aage ka mod khud samajh aa jayega.',
    ],
  },
  mod: {
    role: 'mod', title: 'Mod — Badlaav',
    visuals: ['chart', 'map', 'location', 'timeline', 'aerial', 'document'],
    research: ['Badlaav wala number/tareekh do source se mila kar pakka karo', 'Chart ka scale sahi rakho, bada dikhane ke liye ghumao mat'],
    lines: [
      'Phir woh mod aaya jisne {topic} ki disha badal di.',
      'Badlaav ek din mein nahi aaya, par dikhai ek din mein diya.',
      'Aankde bolne lage, aur log sunne lage.',
      'Jo kal tak mushkil tha, woh aaj aam hone laga.',
      'Is mod ke baad kahani pehle jaisi nahi rahi.',
      'Nayi peedhi aayi, naye tareeke aaye, purani seekh saath rahi.',
      'Map par phir dekho — kahani ab kahan tak pahunch chuki thi.',
      'Safalta ke saath nayi zimmedari bhi aayi.',
      'Kuch cheezein chhooti, kuch nayi mili — yahi badlaav ka hisaab hai.',
      'Log ab {topic} ko nayi nazar se dekhne lage the.',
      'Ye mod jeet ka elaan nahi tha, ek nayi shuruaat thi.',
      'Aage ki kahani isi mod se nikli hai.',
    ],
  },
  ant: {
    role: 'ant', title: 'Aaj Aur Ant',
    visuals: ['aerial', 'location', 'host', 'map', 'chart', 'archival'],
    research: ['Aaj ki sthiti taaza source se check karo, purani jaankari mat chalao', 'Description mein saare source link aur AI disclosure pakka rakho'],
    lines: [
      'Aaj {topic} jahan khada hai, wahan tak ka safar aasan nahi tha.',
      'Kahani khatm nahi hoti, woh har din aage badhti hai.',
      'Peeche dekho to har mod, har rukawat, har jeet ek dhaage mein bandhi lagti hai.',
      'Asli seekh ye hai — badi kahani ek din mein nahi banti.',
      'Jo aaj dikh raha hai, woh kal ke faislon ka nateeja hai.',
      'Aur jo kal hoga, uski neev aaj pad rahi hai.',
      'Is kahani ko yaad rakhna, kyunki ye sirf {topic} ki nahi, hum sab ki hai.',
      'Sawal ab bhi wahi hai, par jawab pehle se saaf hai.',
      'Safar yahan rukta hai, kahani nahi.',
      'Agar ye kahani achhi lagi, to use aage badhao — kisi aur ko sunao.',
      'Agli documentary mein ek nayi kahani, ek naya safar milega.',
      'Dhanyavaad saath chalne ke liye. Kahani abhi baaki hai.',
    ],
  },
}

const CHAPTER_SETS: Record<number, string[]> = {
  3: ['hook', 'kahani', 'ant'],
  4: ['hook', 'background', 'mod', 'ant'],
  5: ['hook', 'background', 'kahani', 'mod', 'ant'],
  6: ['hook', 'background', 'kahani', 'sangharsh', 'mod', 'ant'],
}

const VISUAL_HI: Record<VisualType, string> = {
  host: 'Host camera ke saamne, locked character, documentary andaaz',
  aerial: 'Upar se lamba aerial shot, jagah ka poora mahaul',
  map: 'Map par jagah aur raasta, dheere zoom hota hua',
  timeline: 'Timeline par samay aage badhta hua, saal ke nishan',
  chart: 'Chart mein number badhte-ghatte hue, saaf bada graph',
  archival: 'Purani photo/archive jaisa mahaul, sepia roshni',
  location: 'Asal jagah ka lamba shot, mahaul aur log door se',
  document: 'Kagaz/dastavej ka close mahaul, mohar aur likhai dhundli',
}
const VISUAL_EN: Record<VisualType, string> = {
  host: 'documentary host presenting to camera in a real location, cinematic light',
  aerial: 'cinematic aerial drone view of the place, golden hour, slow forward move, no people close to camera',
  map: 'stylized documentary map of the region with a glowing route line, parchment and gold tones, no readable words',
  timeline: 'documentary timeline wall with glowing year markers and photos, shallow depth, no readable words',
  chart: 'clean documentary data chart with rising gold bars on dark background, no readable numbers or words',
  archival: 'archival photograph style scene, sepia tones, grain, historical atmosphere, people distant and small',
  location: 'cinematic wide location shot, real environment, people distant and small, documentary realism',
  document: 'old documents and letters on a wooden desk, candle light, handwriting blurred and unreadable',
}

export interface DocumentaryOptions {
  seed?: number
  character: CharacterLock
  topic: string
  durationSec?: number
}

/** Ek line -> lambi documentary ka poora plan: chapter, narration,
 *  B-roll storyboard prompt, research checklist, credit hisaab. */
export function writeDocumentary(ideaRaw: string, opts: DocumentaryOptions): Plan {
  const idea = (ideaRaw || 'Meri documentary').trim().slice(0, 140)
  const topic = opts.topic || idea
  const totalSec = normalizeDocumentaryDuration(opts.durationSec, idea)
  const seed = (opts.seed ?? (Date.now() ^ Math.floor(Math.random() * 1e9))) >>> 0
  const r = rng(hash(idea.toLowerCase()) ^ seed)
  const sceneCount = Math.round(totalSec / DOCUMENTARY_SCENE_SEC)
  const chapterCount = totalSec <= 120 ? 3 : totalSec <= 300 ? 4 : totalSec <= 480 ? 5 : 6
  const roles = CHAPTER_SETS[chapterCount].map(k => ROLES[k])

  // Scene chapter mein barabar banto, bache hue pehle chapters ko.
  const base = Math.floor(sceneCount / chapterCount)
  const extra = sceneCount % chapterCount
  const chapters: DocumentaryChapter[] = []
  const scenes: Scene[] = []
  let sceneId = 0
  roles.forEach((role, ci) => {
    const count = base + (ci < extra ? 1 : 0)
    const lines = shuffled(r, role.lines)
    const from = sceneId + 1
    for (let i = 0; i < count; i++) {
      sceneId++
      const isFirst = sceneId === 1
      const isLast = sceneId === sceneCount
      const visualType: VisualType = isFirst || isLast ? 'host' : role.visuals[i % role.visuals.length]
      const voiceLine = lines[i % lines.length].replaceAll('{topic}', topic)
      const imagePrompt = visualType === 'host'
        ? qcImagePrompt(
            `cinematic documentary still: ${opts.character.lookEn || opts.character.name}, looking at camera, real location background, medium shot waist up, landscape, identical face and outfit every scene, no text, no watermark`,
            opts.character, '16:9').prompt
        : qcBrollPrompt(
            `cinematic documentary still, ${VISUAL_EN[visualType]}, related to ${topic}, landscape 16:9, photorealistic, no text, no watermark, no logo`,
            '16:9').prompt
      scenes.push({
        id: sceneId,
        title: `Chapter ${ci + 1} · ${role.title}`,
        voiceLine,
        visual: `${VISUAL_HI[visualType]} — ${topic}`,
        imagePrompt,
        durationSec: DOCUMENTARY_SCENE_SEC,
        status: 'ready',
        chapter: role.title,
        visualType,
      })
    }
    chapters.push({
      id: ci + 1, title: role.title, role: role.role,
      sceneFrom: from, sceneTo: sceneId,
      durationSec: count * DOCUMENTARY_SCENE_SEC,
      research: role.research,
    })
  })

  const credits = documentaryCredits(totalSec)
  const researchChecklist = [
    'Har tareekh, number aur naam primary/official source se verify karo — bina verify kiye narration mein mat bolo',
    'Description mein genuine source link do (Vaibhav ka source-link niyam)',
    'Purani photo/archive/map use ho to permission/licence pakka karo, kisi ka copyright wala clip mat uthao',
    'AI disclosure ON rakho, video documentary style hai par visuals AI se bane hain',
    'Kisi vyakti/samudaay par daava ho to dono paksh check karo, objectionable angle bilkul nahi',
  ]
  return {
    mode: 'documentary',
    title: idea,
    hook: scenes[0]?.voiceLine ?? idea,
    scenes,
    totalSec,
    credits: credits.storyboard,
    animationCredits: credits.animation,
    character: opts.character,
    caption: `${topic} — poori documentary, shuruaat se aaj tak.`,
    hashtags: ['#Documentary', '#HindiDocumentary', '#Mugtee'],
    angle: 'documentary long-form',
    topic,
    seed,
    documentary: {
      style: 'documentary-long',
      chapters,
      researchChecklist,
      renderNote: `Lamba video chapter-wise banta hai: ek chapter chuno, uska MP4 banao, phir agla chapter. Kul ${chapters.length} chapter, ${sceneCount} scene, ${Math.round(totalSec / 60)} minute, Landscape 16:9.`,
      creditsStoryboard: credits.storyboard,
      creditsAnimation: credits.animation,
    },
  }
}
