// Prompt QC — generation se PEHLE prompt ki jaanch aur sudhaar.
// Vaibhav ka lock (28 Dec 2026): "QC karke hi prompt dalo taki waste
// na ho generation" + "ye Mugtee mein bhi implement karo taki prompt
// se generation proper aaye".
//
// Wajah: Shlok 79 mein Arjun ke DO sar ban gaye — prompt mein ginti
// (exactly kitne log) aur shareer ke niyam (ek sar, ek chehra) the
// hi nahi. Pehle bhi: Arjun frame se gayab (ek character wala
// prompt), pehchan 420 char par kat gayi, side-profile se chehra
// badla. Ye module har generation prompt ko jaanchta hai, kami
// khud theek karta hai, aur report deta hai — generation tabhi
// chalega jab prompt QC pass ho.

export interface PromptQcResult {
  prompt: string
  /** 0-100 — kitna pakka prompt hai. */
  score: number
  pass: boolean
  /** Kya-kya sudhara gaya (user ko dikhane layak, Hinglish). */
  fixes: string[]
  /** Jo kami reh gayi aur khud theek nahi ho payi. */
  warnings: string[]
}

export interface PromptQcCharacter {
  name: string
  look?: string
  lookEn?: string
}

const MAX_LEN = 420 // image route prompt 420 par kaat-ta hai — pehchan+gender+niyam iske andar pakke, katai background se

// Shot jo chehra badal dete hain ya doosra character gayab karte hain.
const BAD_SHOTS: Array<[RegExp, string]> = [
  [/\bclose[- ]?up\b/gi, 'close-up shot hataya (chehra badalta hai)'],
  [/\bside profile\b/gi, 'side profile hataya (chehra badalta hai)'],
  [/\bback view\b|\bfrom behind\b/gi, 'peeche wala shot hataya (chehra nahi dikhta)'],
  [/\bover[- ]the[- ]shoulder\b/gi, 'over-shoulder shot hataya (doosra character gayab hota hai)'],
  [/\blarge in (the )?center\b|\bmain character\b/gi, 'ek-character wala shot hataya (baaki gayab ho jaate hain)'],
  [/\bfull body\b/gi, 'full body hataya (chehra chhota padta hai)'],
  [/\bwide shot\b|\bextreme long shot\b/gi, 'wide shot hataya (chehra chhota padta hai)'],
  [/\bsilhouette\b/gi, 'silhouette hataya (chehra nahi dikhta)'],
  [/\bstatue\b/gi, 'statue shabd hataya (murti ban jaati hai)'],
]

// Ginti: prompt/character se pakka karo kitne log frame mein hain.
export function expectedPeople(character: PromptQcCharacter, prompt: string): number | null {
  const hay = `${character.name} ${character.lookEn || ''} ${prompt}`.toLowerCase()
  if (/\btwo (male|female|men|women|people|warriors|persons|characters|friends|brothers|sisters)\b|\bdo (male|log|warrior|aadmi)\b/.test(hay)) return 2
  if (/\bthree (male|female|men|women|people|warriors|persons|characters)\b/.test(hay)) return 3
  if (/family|parivaar|crowd|group of/.test(hay)) return null // parivaar/bheed — ginti pakki nahi
  if (/\baur\b|\band\b/.test(character.name.toLowerCase())) return 2
  return 1
}

function anatomyClause(count: number | null): string {
  if (count === 1) return 'exactly one character, one head, one face, no duplicate, no extra person'
  if (count === 2) return 'exactly two people side by side, each one head one face, no third person, no duplicate'
  if (count && count > 2) return `exactly ${count} people, each one head one face, no extra person, no duplicate`
  return 'each person one head one face, no duplicate faces'
}

function dedupeSegments(parts: string[]): string[] {
  const seen = new Set<string>()
  return parts.filter(p => {
    const key = p.toLowerCase().replace(/\s+/g, ' ').trim()
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  })
}


/** Gender/umar sakht lock (28 Dec raat: Krishna-Arjun ki jagah do
 *  ladkiyan ban gayi). Prompt mein saaf manaahi jaati hai. */
export function genderLockClause(character: PromptQcCharacter): string {
  const hay = `${character.name} ${character.lookEn || ''} ${character.look || ''}`.toLowerCase()
  if (/\b(baby|bacch|bachch|infant|toddler)\b|pui pui/.test(hay)) {
    return 'exactly one baby toddler, small child proportions, no adult, no grown woman'
  }
  if (/\b(two male|male warriors|both men|two men|adult men)\b/.test(hay) ||
      /krishna|arjun|hanuman/.test(hay)) {
    return 'adult men only, masculine male faces, no women, no girls, no female characters'
  }
  if (/\b(woman|female|girl|lady|aunty|didi|maa|dadi|nani|saree)\b/.test(hay) &&
      !/\b(male|men|man|warrior)\b/.test(hay)) {
    return 'female character only as described, no man, no boy'
  }
  if (/\b(male|man|boy|uncle|bhaiya)\b/.test(hay)) {
    return 'male character only as described, no woman, no girl'
  }
  return 'character gender and age exactly as described, never changed'
}

/** Image/storyboard prompt QC: jaancho, sudharo, report do. */
export function qcImagePrompt(
  rawPrompt: string,
  character: PromptQcCharacter,
  aspect: '9:16' | '16:9' = '9:16',
): PromptQcResult {
  const fixes: string[] = []
  const warnings: string[] = []
  let prompt = String(rawPrompt || '').replace(/\s+/g, ' ').trim()

  // 1. Gair-English akshar (Devanagari) free image model ko bhatkate hain.
  if (/[^\x00-\x7F]/.test(prompt)) {
    prompt = prompt.replace(/[^\x00-\x7F]+/g, ' ').replace(/\s+/g, ' ').trim()
    fixes.push('Hindi akshar hataye (image model English samajhta hai)')
  }

  // 2. Kharab shot hatayo.
  for (const [re, note] of BAD_SHOTS) {
    if (re.test(prompt)) { prompt = prompt.replace(re, ''); fixes.push(note) }
  }
  prompt = prompt.replace(/\s*,\s*,+/g, ',').replace(/\s+/g, ' ').trim()

  // 3. Character pehchan prompt mein hai kya? Na ho to sabse pehle jodo.
  const lookEn = (character.lookEn || '').trim()
  const identityWords = lookEn.toLowerCase().split(/[^a-z]+/).filter(w => w.length > 4)
  const present = identityWords.filter(w => prompt.toLowerCase().includes(w)).length
  if (lookEn && present < Math.min(3, identityWords.length)) {
    prompt = `${lookEn}, ${prompt}`
    fixes.push('character ki pehchan prompt ke shuru mein jodi (lock)')
  }
  if (!lookEn) warnings.push('character ka English look nahi hai — pehchan kamzor rahegi')

  // 4. Zaroori hisse: ginti+shareer, framing, chehra lock, no text.
  const count = expectedPeople(character, prompt)
  if (count === 1 && /two-shot/i.test(prompt)) {
    prompt = prompt.replace(/medium two-shot/gi, 'medium shot')
    fixes.push('ek character par two-shot hataya')
  }
  const required: Array<[RegExp, string, string]> = [
    [/exactly (one|two|three|\d+)|each person one head/i, anatomyClause(count), 'ginti aur ek-sar-ek-chehra niyam joda (do sar wali galti band)'],
    [/facing camera|looking at camera/i, 'facing camera', 'camera ki taraf chehra joda'],
    [/medium (two-)?shot|waist up/i, count === 2 ? 'medium two-shot waist up' : 'medium shot waist up', 'medium shot framing jodi (har scene wahi)'],
    [/identical face|same face/i, 'identical face and outfit every scene', 'chehra-kapde lock joda'],
    [/no text/i, 'no text, no watermark', 'no text/watermark joda'],
    [/no women|no man|no adult|never changed/i, genderLockClause(character), 'gender/umar sakht lock joda (galat character band)'],
    [aspect === '9:16' ? /vertical/i : /landscape/i, aspect === '9:16' ? 'vertical' : 'landscape', 'aspect joda'],
  ]
  const additions: string[] = []
  for (const [re, clause, note] of required) {
    if (!re.test(prompt)) { additions.push(clause); fixes.push(note) }
  }

  // 5. Lambai seema: pehchan aur niyam kabhi nahi kat-te, background
  //    wale hisse pehle kat-te hain (27 Dec: 530 char par pehchan kati).
  let parts = dedupeSegments(prompt.split(',').map(p => p.trim()).filter(Boolean))
  const tail = additions.join(', ')
  const budget = MAX_LEN - (tail ? tail.length + 2 : 0)
  // Pehle 3 hisse (pehchan) pakke; beech se background ghatao.
  while (parts.join(', ').length > budget && parts.length > 3) {
    parts.splice(3, 1)
    if (!fixes.includes('lamba prompt chhota kiya (pehchan bachakar)')) {
      fixes.push('lamba prompt chhota kiya (pehchan bachakar)')
    }
  }
  let finalPrompt = [parts.join(', '), tail].filter(Boolean).join(', ')
  if (finalPrompt.length > MAX_LEN) {
    // Aakhri upaay: shabd seema par kaato, beech shabd nahi.
    finalPrompt = finalPrompt.slice(0, MAX_LEN).replace(/\s+\S*$/, '')
    warnings.push('prompt bahut lamba tha, seema par kata')
  }

  // Score: har zaroori hissa maujood = ank.
  const checks = [
    /exactly (one|two|three|\d+)|each person one head/i,
    /one head/i, /facing camera|looking at camera/i,
    /medium (two-)?shot|waist up/i, /identical face|same face/i,
    /no text/i, aspect === '9:16' ? /vertical/i : /landscape/i,
  ]
  const hit = checks.filter(re => re.test(finalPrompt)).length
  const score = Math.round((hit / checks.length) * 100) - (lookEn ? 0 : 15)
  return { prompt: finalPrompt, score: Math.max(0, score), pass: score >= 80, fixes, warnings }
}

/** Documentary B-roll prompt QC: map/timeline/chart/archival shot mein
 *  character zabardasti nahi ghusana — wahan jagah aur tathya hero hai.
 *  Niyam: landscape, no text/logo, log door-chhote (ek sar ek chehra),
 *  padhne layak shabd nahi (galat text ban jaata hai). */
export function qcBrollPrompt(
  rawPrompt: string,
  aspect: '9:16' | '16:9' = '16:9',
): PromptQcResult {
  const fixes: string[] = []
  const warnings: string[] = []
  let prompt = String(rawPrompt || '').replace(/\s+/g, ' ').trim()
  if (/[^\x00-\x7F]/.test(prompt)) {
    prompt = prompt.replace(/[^\x00-\x7F]+/g, ' ').replace(/\s+/g, ' ').trim()
    fixes.push('Hindi akshar hataye (image model English samajhta hai)')
  }
  const required: Array<[RegExp, string, string]> = [
    [/documentary/i, 'cinematic documentary still', 'documentary style joda'],
    [aspect === '9:16' ? /vertical/i : /landscape/i, aspect === '9:16' ? 'vertical 9:16' : 'landscape 16:9', 'aspect joda'],
    [/no text/i, 'no text, no watermark, no logo, no readable words', 'no text/logo joda (galat shabd nahi banenge)'],
    [/distant|no people|empty/i, 'people distant and small, each one head one face, no duplicate', 'log door-chhote rakhe (do sar wali galti band)'],
    [/photorealistic|realistic/i, 'photorealistic', 'asal jaisa mahaul joda'],
  ]
  const additions: string[] = []
  for (const [re, clause, note] of required) {
    if (!re.test(prompt)) { additions.push(clause); fixes.push(note) }
  }
  let parts = dedupeSegments(prompt.split(',').map(p => p.trim()).filter(Boolean))
  const tail = additions.join(', ')
  const budget = MAX_LEN - (tail ? tail.length + 2 : 0)
  while (parts.join(', ').length > budget && parts.length > 2) {
    parts.splice(2, 1)
    if (!fixes.includes('lamba prompt chhota kiya (style bachakar)')) {
      fixes.push('lamba prompt chhota kiya (style bachakar)')
    }
  }
  let finalPrompt = [parts.join(', '), tail].filter(Boolean).join(', ')
  if (finalPrompt.length > MAX_LEN) {
    finalPrompt = finalPrompt.slice(0, MAX_LEN).replace(/\s+\S*$/, '')
    warnings.push('prompt bahut lamba tha, seema par kata')
  }
  const checks = [/documentary/i, aspect === '9:16' ? /vertical/i : /landscape/i, /no text/i, /photorealistic/i]
  const hit = checks.filter(re => re.test(finalPrompt)).length
  const score = Math.round((hit / checks.length) * 100)
  return { prompt: finalPrompt, score, pass: score >= 80, fixes, warnings }
}

/** Animation (image-to-video) prompt QC: harkat mein chehra na badle,
 *  naya sar/haath na bane, naya character na ghuse. */
export function qcAnimationPrompt(rawPrompt: string, character: PromptQcCharacter): PromptQcResult {
  const fixes: string[] = []
  const warnings: string[] = []
  let prompt = String(rawPrompt || '').replace(/\s+/g, ' ').trim()
  if (/[^\x00-\x7F]/.test(prompt)) {
    prompt = prompt.replace(/[^\x00-\x7F]+/g, ' ').replace(/\s+/g, ' ').trim()
    fixes.push('Hindi akshar hataye (animation model English samajhta hai)')
  }
  const count = expectedPeople(character, prompt)
  const required: Array<[RegExp, string, string]> = [
    [/same face|identical face/i, 'same face, hairstyle and outfit throughout', 'chehra lock joda'],
    [/one head/i, count === 2 ? 'exactly two people, each one head, no third person' : 'one head per person, no duplicate', 'ginti aur ek-sar niyam joda'],
    [/no new character|no extra person/i, 'no new characters enter the frame', 'naya character band kiya'],
    [/no morph|no face change|stable/i, 'no morphing, no face change, stable identity', 'chehra badalna band kiya'],
    [/motion|move|walk|gesture|push-in/i, 'natural full-body motion, gentle camera push-in', 'harkat jodi (freeze nahi hoga)'],
    [/no text/i, 'no text, no watermark', 'no text/watermark joda'],
    [/no women|no man|no adult|never changed/i, genderLockClause(character), 'gender/umar sakht lock joda (galat character band)'],
  ]
  const additions: string[] = []
  for (const [re, clause, note] of required) {
    if (!re.test(prompt)) { additions.push(clause); fixes.push(note) }
  }
  let finalPrompt = [prompt, additions.join(', ')].filter(Boolean).join(', ')
  if (finalPrompt.length > 800) {
    finalPrompt = finalPrompt.slice(0, 800).replace(/\s+\S*$/, '')
    warnings.push('animation prompt lamba tha, seema par kata')
  }
  const hit = required.filter(([re]) => re.test(finalPrompt)).length
  const score = Math.round((hit / required.length) * 100)
  return { prompt: finalPrompt, score, pass: score >= 80, fixes, warnings }
}

/** Negative prompt — jo kabhi nahi banna chahiye (do sar sabse upar). */
export const QC_NEGATIVE_PROMPT =
  'two heads, extra head, duplicate face, extra person, third person, ' +
  'extra arms, extra fingers, distorted hands, face change, outfit change, ' +
  'morphing, flicker, text, watermark, logo, static image'
