'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight, Play } from 'lucide-react'
import { useCinematicMotionInitial } from '@/components/home/cinematic-home-motion'
import { cn } from '@/lib/utils'
import { useRouter } from 'next/navigation'
import {
  ghostButton,
  goldButton,
  STUDIO_ENTRY,
} from '@/components/home/cinematic-home-styles'
import { MugteeCompanionCharacter } from '@/components/home/MugteeCompanionCharacter'

type CinematicHeroProps = {
  className?: string
}

export function CinematicHero({ className }: CinematicHeroProps) {
  const router = useRouter()
  const fadeUpH1 = useCinematicMotionInitial({ opacity: 0, y: 10 })
  const fadeIn = useCinematicMotionInitial({ opacity: 0 })
  const fadeUp = useCinematicMotionInitial({ opacity: 0, y: 8 })

  return (
    <section
      className={cn(
        'relative overflow-hidden px-4 pt-16 pb-14 text-center sm:pt-24 sm:pb-16',
        className
      )}
    >
      <div
        className="pointer-events-none absolute left-1/2 top-8 -z-10 h-80 w-80 -translate-x-1/2 rounded-full bg-[#D4AF37]/[0.12] blur-3xl"
        aria-hidden
      />
      <motion.div
        initial={fadeUp}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
        className="opacity-90"
      >
        <MugteeCompanionCharacter size="sm" mood="hello" />
      </motion.div>

      <motion.h1
        initial={fadeUpH1}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65 }}
        className="mx-auto mt-6 max-w-4xl font-display text-5xl leading-[0.98] text-white sm:text-6xl lg:text-[5.25rem]"
      >
        Ek line. Poori film taiyaar.
      </motion.h1>

      <motion.p
        initial={fadeIn}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.08 }}
        className="mx-auto mt-5 max-w-xl text-base leading-7 text-[#B8B8B8] sm:text-lg"
      >
        Mugtee imaginary doston ka foster home hai. Har dost yahan ghar,
        awaaz aur kahani paata hai — aur 100 channel uski training ground
        hain. Ek line likho, film yahin se shuru hoti hai.
      </motion.p>

      <motion.div
        initial={fadeUp}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.14 }}
        className="mt-9 flex flex-wrap items-center justify-center gap-3"
      >
        <button
          type="button"
          onClick={() => router.push(STUDIO_ENTRY)}
          className={cn(goldButton, 'min-h-12 px-7 py-3')}
        >
          Start creating
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </button>
        <Link href="#watch" className={cn(ghostButton, 'min-h-12 px-6 py-3')}>
          Pehle demo dekho
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden />
        </Link>
      </motion.div>

      <motion.dl
        initial={fadeIn}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.22 }}
        className="mx-auto mt-10 grid max-w-lg grid-cols-3 gap-3 text-center"
        aria-label="Mugtee proof"
      >
        {[
          ['1 line', 'idea se shuru'],
          ['5 step', 'PANCH system'],
          ['100', 'channel training ground'],
        ].map(([value, label]) => (
          <div
            key={label}
            className="rounded-2xl border border-[rgba(212,175,55,0.18)] bg-[#141414]/80 px-3 py-4"
          >
            <dt className="sr-only">{label}</dt>
            <dd className="font-display text-2xl text-[#D4AF37]">{value}</dd>
            <dd className="mt-1 text-[11px] uppercase tracking-[0.14em] text-[#888888]">
              {label}
            </dd>
          </div>
        ))}
      </motion.dl>
    </section>
  )
}
