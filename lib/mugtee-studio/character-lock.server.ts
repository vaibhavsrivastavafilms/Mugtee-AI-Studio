import 'server-only'
import { geminiCheckCharacterImage } from './gemini.server'
import { genderLockClause } from './prompt-qc'
export { genderLockClause }

// Character lock sakht (Vaibhav, 28 Dec 2026 raat): Krishna-Arjun ki
// jagah do ladkiyan ban gayi. Ab:
//   1. Prompt mein gender/umar ka sakht clause — male character par
//      "adult men only, no women no girls", female par ulta.
//   2. Bani image vision QC se jaanchi jaati hai; galat character =
//      reject, naye seed + aur sakht prompt se dobara (max 3 try).
//   3. Teen try mein bhi galat ho to saaf error — galat image user
//      ko kabhi nahi dikhegi, credit bhi nahi katega.

export interface LockCharacter { name: string; look: string; lookEn?: string }

export interface LockedImageResult<T> {
  image: T
  attempts: number
  qc: 'pass' | 'unverified'
  qcReason: string
}

/**
 * Image banao -> vision QC -> galat ho to reject + dobara.
 * generate(attempt, extraLock) har try par nayi image de.
 * QC chal hi na paye (Gemini band) to pehli image 'unverified'
 * label ke saath jaati hai — jhootha pass nahi bolte.
 */
export async function generateWithCharacterLock<T extends { buffer: Buffer }>(
  character: LockCharacter,
  sceneLine: string,
  generate: (attempt: number, extraLock: string) => Promise<T | null>,
  maxAttempts = 3,
): Promise<LockedImageResult<T> | { image: null; attempts: number; qc: 'fail'; qcReason: string }> {
  let lastReason = ''
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    // Pehli try par extraLock khaali: gender clause base prompt ke
    // QC tail mein pehle se hai. Upar se jodne par prompt 420 se
    // lamba hokar aakhir ke niyam kat jaate the (28 Dec QC).
    const extraLock = attempt === 1
      ? ''
      : `STRICT character lock, previous image rejected (${lastReason || 'wrong character'}), ${genderLockClause(character)}, show only ${character.name}: ${character.lookEn || character.look}`
    const img = await generate(attempt, extraLock)
    if (!img) return { image: null, attempts: attempt, qc: 'fail', qcReason: 'image route down' }
    const check = await geminiCheckCharacterImage(img.buffer, character, sceneLine).catch(() => null)
    if (!check) return { image: img, attempts: attempt, qc: 'unverified', qcReason: 'vision QC nahi chala' }
    if (check.pass) return { image: img, attempts: attempt, qc: 'pass', qcReason: check.reason }
    lastReason = check.reason || 'wrong character'
    // Galat character reject — agla try naye seed se.
  }
  return { image: null, attempts: maxAttempts, qc: 'fail', qcReason: lastReason }
}
