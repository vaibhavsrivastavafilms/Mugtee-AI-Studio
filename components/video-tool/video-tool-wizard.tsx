'use client'

import { useMemo, useState } from 'react'
import {
  Clapperboard,
  Download,
  Film,
  Hourglass,
  LayoutGrid,
  Mic,
  PenLine,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react'

/**
 * Mugtee.in Sasta Video Tool — free raasta MVP (19 Dec 2026, Vaibhav 1A).
 * Ye sirf flow UI hai. Asli generation backend abhi joda nahi gaya hai:
 * koi paid API, credit ya secret is file mein nahi hai.
 * Har step par cost saaf dikhta hai, paid option par pehle cost + OK ka note.
 */

type Character = {
  id: string
  name: string
  channel: string
  note: string
}

const CHARACTERS: Character[] = [
  { id: 'mugtee', name: 'Mugtee', channel: 'Mugtee AI', note: 'Black-gold robot, real editing room, Agastya voice' },
  { id: 'sixty', name: 'Sixty Uncle-Aunty', channel: 'Sixty & Smart India', note: '60+ couple, Sanjay + Dulari Didi voice' },
  { id: 'puipui', name: 'Pui Pui', channel: 'Pui Pui Rhymes / Family', note: 'Yellow dress, red bow, sirf baby sounds' },
  { id: 'champ', name: 'Champ', channel: 'Dog Adoption India', note: 'Indie puppy, red collar, ek hi mastikhor voice' },
  { id: 'devpushp', name: 'DevpushP', channel: 'DevpushP', note: 'Golden deity, mantra sung only, no text' },
  { id: 'vachasvi', name: 'Vachasvi', channel: 'Vachasvi', note: 'Emerald blazer, Aisha voice, same face har scene' },
]

const STEPS = [
  { id: 1, label: 'Script', icon: PenLine, cost: '₹0' },
  { id: 2, label: 'Character', icon: UserRound, cost: '₹0' },
  { id: 3, label: 'Storyboard', icon: LayoutGrid, cost: '₹0' },
  { id: 4, label: 'Voice', icon: Mic, cost: '₹0 se shuru' },
  { id: 5, label: 'Animation', icon: Hourglass, cost: '₹0 free quota' },
  { id: 6, label: 'Download', icon: Download, cost: '₹0' },
] as const

function splitScenes(script: string): string[] {
  const lines = script
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean)
  if (lines.length > 1) return lines.slice(0, 8)
  const sentences = script
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
  return (sentences.length ? sentences : [script.trim()]).filter(Boolean).slice(0, 8)
}

export default function VideoToolWizard() {
  const [step, setStep] = useState(1)
  const [topic, setTopic] = useState('')
  const [script, setScript] = useState('')
  const [characterId, setCharacterId] = useState('mugtee')
  const [storyboardPassed, setStoryboardPassed] = useState(false)
  const [voice, setVoice] = useState<'kokoro' | 'elevenlabs'>('kokoro')
  const [paidOk, setPaidOk] = useState(false)

  const character = CHARACTERS.find((c) => c.id === characterId) ?? CHARACTERS[0]
  const scenes = useMemo(() => splitScenes(script), [script])
  const scriptChars = script.trim().length
  const elevenCredits = scriptChars
  const totalCost = voice === 'elevenlabs' ? `${elevenCredits} credits` : '₹0'

  const canNext =
    step === 1
      ? topic.trim().length > 0 && scriptChars >= 20
      : step === 3
        ? storyboardPassed
        : step === 4
          ? voice === 'kokoro' || paidOk
          : true

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
      {/* Hook: vaada + cost sach, pehle screen par */}
      <div className="text-center">
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[rgba(212,175,55,0.35)] bg-[#191919] px-3 py-1.5">
          <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden />
          <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#B8B8B8]">
            Free raasta · ₹0 per video
          </span>
        </div>
        <h1 className="font-display text-4xl leading-[1.1] text-white sm:text-5xl">
          Script likho. <span className="text-[#D4AF37]">Video banao.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-[#B8B8B8]">
          Locked character, storyboard pass, phir animation. Har step par cost pehle dikhega —
          free raaste par ₹0, paid option par pehle cost, phir tumhara OK.
        </p>
      </div>

      {/* Step bar */}
      <ol className="mt-10 grid grid-cols-3 gap-2 sm:grid-cols-6" aria-label="Video tool steps">
        {STEPS.map((s) => {
          const Icon = s.icon
          const active = step === s.id
          const done = step > s.id
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setStep(s.id)}
                className={`flex w-full flex-col items-center gap-1 rounded-2xl border px-2 py-3 text-center transition ${
                  active
                    ? 'border-[#D4AF37] bg-[rgba(212,175,55,0.12)] text-white'
                    : done
                      ? 'border-[rgba(212,175,55,0.35)] bg-[#141414] text-[#D4AF37]'
                      : 'border-white/10 bg-[#101010] text-[#8A8A8A]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden />
                <span className="text-xs font-semibold">
                  {s.id}. {s.label}
                </span>
                <span className="text-[10px] uppercase tracking-wider opacity-80">{s.cost}</span>
              </button>
            </li>
          )
        })}
      </ol>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
        {/* Step panel */}
        <section className="rounded-[2rem] border border-white/10 bg-[#101010] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.55)] sm:p-8">
          {step === 1 && (
            <div>
              <h2 className="flex items-center gap-2 text-xl font-semibold text-white">
                <PenLine className="h-5 w-5 text-[#D4AF37]" aria-hidden /> 1. Topic aur script likho
              </h2>
              <p className="mt-2 text-sm text-[#B8B8B8]">Cost: ₹0. Har line ek scene banegi, zyada se zyada 8 scene.</p>
              <label className="mt-6 block text-sm font-medium text-white" htmlFor="vt-topic">
                Topic
              </label>
              <input
                id="vt-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Jaise: LIC mein paisa pada hai, muft check karo"
                className="mt-2 w-full rounded-xl border border-white/10 bg-[#050505] px-4 py-3 text-white placeholder:text-[#666] focus:border-[#D4AF37] focus:outline-none"
              />
              <label className="mt-5 block text-sm font-medium text-white" htmlFor="vt-script">
                Script (har line ek scene)
              </label>
              <textarea
                id="vt-script"
                value={script}
                onChange={(e) => {
                  setScript(e.target.value)
                  setStoryboardPassed(false)
                }}
                rows={8}
                placeholder={'Pehli line hook ki.\nDoosri line baat ki.\nAakhri line comment wala sawaal.'}
                className="mt-2 w-full rounded-xl border border-white/10 bg-[#050505] px-4 py-3 text-white placeholder:text-[#666] focus:border-[#D4AF37] focus:outline-none"
              />
              <p className="mt-2 text-xs text-[#8A8A8A]">
                {scriptChars} characters · {scenes.length} scene banege
              </p>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="flex items-center gap-2 text-xl font-semibold text-white">
                <UserRound className="h-5 w-5 text-[#D4AF37]" aria-hidden /> 2. Locked character chuno
              </h2>
              <p className="mt-2 text-sm text-[#B8B8B8]">
                Cost: ₹0. Character har scene mein wahi rahega, badlega nahi. Yahi sabse bada niyam hai.
              </p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {CHARACTERS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCharacterId(c.id)}
                    className={`rounded-2xl border p-4 text-left transition ${
                      characterId === c.id
                        ? 'border-[#D4AF37] bg-[rgba(212,175,55,0.12)]'
                        : 'border-white/10 bg-[#050505] hover:border-[rgba(212,175,55,0.4)]'
                    }`}
                  >
                    <span className="block font-semibold text-white">{c.name}</span>
                    <span className="mt-1 block text-xs uppercase tracking-wider text-[#D4AF37]">{c.channel}</span>
                    <span className="mt-2 block text-sm text-[#B8B8B8]">{c.note}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="flex items-center gap-2 text-xl font-semibold text-white">
                <LayoutGrid className="h-5 w-5 text-[#D4AF37]" aria-hidden /> 3. Storyboard pass karo
              </h2>
              <p className="mt-2 text-sm text-[#B8B8B8]">
                Cost: ₹0. Animation se pehle storyboard pass pakka hai. Neeche scene ka naksha hai,
                asli storyboard tasveer backend judne par yahi aayegi.
              </p>
              {scenes.length === 0 ? (
                <p className="mt-6 rounded-xl border border-white/10 bg-[#050505] p-4 text-sm text-[#B8B8B8]">
                  Pehle step 1 mein script likho, scene yahan banege.
                </p>
              ) : (
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {scenes.map((scene, i) => (
                    <div key={i} className="rounded-2xl border border-white/10 bg-[#050505] p-4">
                      <div className="flex aspect-[9/16] max-h-40 w-full items-center justify-center rounded-xl bg-gradient-to-br from-[#1c1c1c] to-[#050505] text-[#D4AF37]">
                        <Clapperboard className="h-8 w-8" aria-hidden />
                      </div>
                      <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
                        Scene {i + 1} · {character.name}
                      </p>
                      <p className="mt-1 text-sm leading-6 text-[#E8E8E8]">{scene}</p>
                    </div>
                  ))}
                </div>
              )}
              <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-xl border border-[rgba(212,175,55,0.35)] bg-[rgba(212,175,55,0.08)] p-4">
                <input
                  type="checkbox"
                  checked={storyboardPassed}
                  onChange={(e) => setStoryboardPassed(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#D4AF37]"
                />
                <span className="text-sm text-white">
                  Storyboard pass hai. Character, scene aur order sahi hai, ab aage badho.
                </span>
              </label>
            </div>
          )}

          {step === 4 && (
            <div>
              <h2 className="flex items-center gap-2 text-xl font-semibold text-white">
                <Mic className="h-5 w-5 text-[#D4AF37]" aria-hidden /> 4. Voice chuno
              </h2>
              <p className="mt-2 text-sm text-[#B8B8B8]">Cost pehle, generation baad mein. Paid par tumhara OK pakka.</p>
              <div className="mt-6 grid gap-3">
                <button
                  type="button"
                  onClick={() => setVoice('kokoro')}
                  className={`rounded-2xl border p-4 text-left ${
                    voice === 'kokoro'
                      ? 'border-[#D4AF37] bg-[rgba(212,175,55,0.12)]'
                      : 'border-white/10 bg-[#050505]'
                  }`}
                >
                  <span className="flex items-center justify-between font-semibold text-white">
                    Kokoro free voice <span className="text-[#D4AF37]">₹0</span>
                  </span>
                  <span className="mt-1 block text-sm text-[#B8B8B8]">
                    Apne computer par banti hai. Hindi chalti hai, lekin ElevenLabs jitni saaf nahi.
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setVoice('elevenlabs')}
                  className={`rounded-2xl border p-4 text-left ${
                    voice === 'elevenlabs'
                      ? 'border-[#D4AF37] bg-[rgba(212,175,55,0.12)]'
                      : 'border-white/10 bg-[#050505]'
                  }`}
                >
                  <span className="flex items-center justify-between font-semibold text-white">
                    ElevenLabs proper Hindi <span className="text-[#D4AF37]">{elevenCredits} credits</span>
                  </span>
                  <span className="mt-1 block text-sm text-[#B8B8B8]">
                    Locked character ki asli voice. Lagbhag 1 credit per character, kul {elevenCredits} credits
                    is script par.
                  </span>
                </button>
              </div>
              {voice === 'elevenlabs' && (
                <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-[rgba(212,175,55,0.35)] bg-[rgba(212,175,55,0.08)] p-4">
                  <input
                    type="checkbox"
                    checked={paidOk}
                    onChange={(e) => setPaidOk(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[#D4AF37]"
                  />
                  <span className="text-sm text-white">
                    Cost samajh gaya: {elevenCredits} credits lagenge. Mera OK hai, tabhi voice banao.
                  </span>
                </label>
              )}
            </div>
          )}

          {step === 5 && (
            <div>
              <h2 className="flex items-center gap-2 text-xl font-semibold text-white">
                <Film className="h-5 w-5 text-[#D4AF37]" aria-hidden /> 5. Animation queue
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#B8B8B8]">
                Cost: ₹0, Wan free quota se. Sach ye hai: free quota khatm ho sakta hai, queue lag sakti hai,
                kabhi server error bhi aata hai. Isliye time ka pakka vaada nahi hai — video queue mein lagega,
                bante hi milega. Jaldi chahiye to paid raasta baad mein judega, cost pehle dikhega.
              </p>
              <div className="mt-6 space-y-2">
                {scenes.map((scene, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#050505] px-4 py-3"
                  >
                    <span className="truncate text-sm text-[#E8E8E8]">
                      Scene {i + 1}: {scene}
                    </span>
                    <span className="shrink-0 rounded-full border border-[rgba(212,175,55,0.35)] px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                      Queue · ₹0
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 6 && (
            <div>
              <h2 className="flex items-center gap-2 text-xl font-semibold text-white">
                <Download className="h-5 w-5 text-[#D4AF37]" aria-hidden /> 6. Join aur download
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#B8B8B8]">
                Cost: ₹0. Saare scene FFmpeg se judenge, caption lagega, phir download milega.
                Sach: asli generation backend abhi joda nahi gaya hai, isliye download abhi band hai.
                Flow taiyaar hai, backend judte hi ye button chalega.
              </p>
              <div className="mt-6 rounded-2xl border border-white/10 bg-[#050505] p-5 text-sm leading-7 text-[#E8E8E8]">
                <p>
                  <span className="text-[#8A8A8A]">Topic:</span> {topic || '—'}
                </p>
                <p>
                  <span className="text-[#8A8A8A]">Character:</span> {character.name} ({character.channel})
                </p>
                <p>
                  <span className="text-[#8A8A8A]">Scene:</span> {scenes.length} · Storyboard{' '}
                  {storyboardPassed ? 'pass' : 'pass baaki'}
                </p>
                <p>
                  <span className="text-[#8A8A8A]">Voice:</span>{' '}
                  {voice === 'kokoro' ? 'Kokoro free (₹0)' : `ElevenLabs (${elevenCredits} credits)`}
                </p>
                <p>
                  <span className="text-[#8A8A8A]">Kul cost:</span>{' '}
                  <span className="font-semibold text-[#D4AF37]">{totalCost}</span>
                </p>
              </div>
              <button
                type="button"
                disabled
                className="mt-6 w-full cursor-not-allowed rounded-full bg-[#2a2a2a] px-6 py-3 font-semibold text-[#8A8A8A]"
              >
                Download — backend judna baaki hai
              </button>
            </div>
          )}

          {/* Nav */}
          <div className="mt-8 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep(Math.max(1, step - 1))}
              disabled={step === 1}
              className="rounded-full border border-white/15 px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              Peeche
            </button>
            {step < 6 ? (
              <button
                type="button"
                onClick={() => canNext && setStep(step + 1)}
                disabled={!canNext}
                className="rounded-full bg-[#D4AF37] px-6 py-2.5 text-sm font-bold text-black disabled:cursor-not-allowed disabled:opacity-40"
              >
                Aage badho
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-full bg-[#D4AF37] px-6 py-2.5 text-sm font-bold text-black"
              >
                Naya video shuru karo
              </button>
            )}
          </div>
          {step === 1 && !canNext && (
            <p className="mt-3 text-right text-xs text-[#8A8A8A]">Topic aur kam se kam 20 character ki script likho.</p>
          )}
          {step === 3 && !storyboardPassed && (
            <p className="mt-3 text-right text-xs text-[#8A8A8A]">Storyboard pass kiye bina animation nahi hoga.</p>
          )}
          {step === 4 && voice === 'elevenlabs' && !paidOk && (
            <p className="mt-3 text-right text-xs text-[#8A8A8A]">Paid voice par cost ka OK tick karo.</p>
          )}
        </section>

        {/* Cost summary */}
        <aside className="h-fit rounded-[2rem] border border-[rgba(212,175,55,0.25)] bg-[#141414] p-6">
          <h2 className="flex items-center gap-2 font-semibold text-white">
            <ShieldCheck className="h-5 w-5 text-[#D4AF37]" aria-hidden /> Cost ka hisaab
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-[#B8B8B8]">Script + character</dt>
              <dd className="font-semibold text-white">₹0</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#B8B8B8]">Storyboard</dt>
              <dd className="font-semibold text-white">₹0</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#B8B8B8]">Voice</dt>
              <dd className="font-semibold text-white">
                {voice === 'kokoro' ? '₹0' : `${elevenCredits} credits`}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#B8B8B8]">Animation (Wan free)</dt>
              <dd className="font-semibold text-white">₹0</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#B8B8B8]">Join + download</dt>
              <dd className="font-semibold text-white">₹0</dd>
            </div>
            <div className="flex justify-between border-t border-white/10 pt-3">
              <dt className="font-semibold text-white">Kul</dt>
              <dd className="font-bold text-[#D4AF37]">{totalCost}</dd>
            </div>
          </dl>
          <p className="mt-4 text-xs leading-5 text-[#8A8A8A]">
            Free quota ka vaada nahi hai. Queue aur server error ho sakta hai, time sach mein lagega.
            Paid kuch bhi lage to cost pehle, tumhara OK uske baad.
          </p>
        </aside>
      </div>
    </div>
  )
}
