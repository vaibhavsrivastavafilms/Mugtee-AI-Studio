'use client'

import { useRouter } from 'next/navigation'
import { ArrowRight, Sparkles } from 'lucide-react'
import { CinematicHomeHeader } from '@/components/home/CinematicHomeHeader'
import { CinematicHero } from '@/components/home/CinematicHero'
import { MugteeWorldBackground } from '@/components/home/MugteeWorldBackground'
import {
  DemoVideo,
  ShowcaseCarousel,
  BeforeAfterSlider,
  CreatorShowcase,
  AutoPlayVideo,
} from '@/components/home/video'
import {
  goldButton,
  outlineGoldButton,
  STUDIO_DIRECTOR,
  STUDIO_ENTRY,
  STUDIO_QUICK,
} from '@/components/home/cinematic-home-styles'
import {
  DIRECTOR_DEMO,
  EXAMPLE_DEMOS,
  QUICK_CUT_DEMO,
  WATCH_CREATE_DEMO,
} from '@/lib/home/landing-demos'
import { authLoginHref, persistModeEntry } from '@/lib/create/mode-selection'
import { useAuthHydration } from '@/lib/auth/use-auth-hydration'
import { cn } from '@/lib/utils'

/** V7 landing — show finished film, don't explain features. */
export default function CinematicHomePage() {
  const router = useRouter()
  const { ready, user } = useAuthHydration()

  const goStudio = () => router.push(STUDIO_ENTRY)

  const goQuick = () => {
    persistModeEntry('quick')
    if (!ready) return
    router.push(user ? STUDIO_QUICK : authLoginHref('quick'))
  }

  const goDirector = () => {
    persistModeEntry('director')
    if (!ready) return
    router.push(user ? STUDIO_DIRECTOR : authLoginHref('director'))
  }

  return (
    <div data-cinematic-home className="min-h-[100dvh] overflow-x-clip bg-[#050505] text-white">
      <MugteeWorldBackground />
      <CinematicHomeHeader />
      <CinematicHero />

      <main className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:px-8">
        {/* Foster Home — imaginary doston ka ghar */}
        <section id="foster-home" className="py-14 sm:py-20" aria-labelledby="foster-heading">
          <p className="text-center text-[10px] font-semibold uppercase tracking-[0.24em] text-[#D4AF37]">Mugtee Foster Home</p>
          <h2 id="foster-heading" className="mt-3 text-center font-display text-3xl text-white sm:text-5xl">Imaginary doston ka ghar</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-base leading-7 text-[#B8B8B8]">Mugtee har imaginary dost ko foster karta hai — chehra, awaaz, kahani aur ek channel. Dost badalta nahi, har video mein wahi pehchan rehti hai.</p>
          <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Mugtee', 'Ghar ka host. Black-gold robot, funny dost, editing sikhata hai.'],
              ['Pui Pui', 'Chhoti si dost. Khel, gaana aur roz ki chhoti khushi.'],
              ['Champ', 'Sadak se sofa tak. Har dog champ hai, bas ghar chahiye.'],
              ['Vachasvi', 'Apni pehchan wali dost. Kahani uski, awaaz uski.'],
            ].map(([name, line]) => (
              <li key={name} className="rounded-[1.5rem] border border-[rgba(212,175,55,0.18)] bg-[#141414]/90 p-5">
                <h3 className="font-display text-2xl text-[#D4AF37]">{name}</h3>
                <p className="mt-2 text-sm leading-6 text-[#B8B8B8]">{line}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* 100 Channel Training Ground */}
        <section id="training-ground" className="py-14 sm:py-20" aria-labelledby="training-heading">
          <p className="text-center text-[10px] font-semibold uppercase tracking-[0.24em] text-[#D4AF37]">Training Ground</p>
          <h2 id="training-heading" className="mt-3 text-center font-display text-3xl text-white sm:text-5xl">100 channel, ek training ground</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-base leading-7 text-[#B8B8B8]">Ye 100 channel Mugtee ki training ground hain. Har channel par ek dost seekhta hai — kahani kehna, sach batana, logon tak pahunchna.</p>
          <div className="mt-10 grid gap-3 sm:grid-cols-2">
            <div className="rounded-[1.5rem] border border-[rgba(212,175,55,0.25)] bg-[#191919]/90 p-7 text-center">
              <p className="font-display text-5xl text-[#D4AF37]">50</p>
              <h3 className="mt-2 font-display text-2xl text-white">India channel</h3>
              <p className="mt-2 text-sm leading-6 text-[#B8B8B8]">Hindi mein gyaan, kahani aur roz ka system.</p>
            </div>
            <div className="rounded-[1.5rem] border border-[rgba(212,175,55,0.25)] bg-[#191919]/90 p-7 text-center">
              <p className="font-display text-5xl text-[#D4AF37]">50</p>
              <h3 className="mt-2 font-display text-2xl text-white">USA channel</h3>
              <p className="mt-2 text-sm leading-6 text-[#B8B8B8]">English mein system, paisa aur zindagi ki samajh.</p>
            </div>
          </div>
        </section>


        {/* Mugtee Ecosystem — sach wali sthiti ke saath */}
        <section id="ecosystem" className="py-14 sm:py-20" aria-labelledby="ecosystem-heading">
          <p className="text-center text-[10px] font-semibold uppercase tracking-[0.24em] text-[#D4AF37]">Mugtee Ecosystem</p>
          <h2 id="ecosystem-heading" className="mt-3 text-center font-display text-3xl text-white sm:text-5xl">Ek Mugtee, poora ecosystem</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-base leading-7 text-[#B8B8B8]">Mugtee sirf ek website nahi hai. Foster home ke dost, unki training ground, banane wala studio aur Premiere se jodne wala Bridge — sab ek hi kahani ke hisse hain.</p>
          <ul className="mt-10 grid gap-3 sm:grid-cols-2">
            {[
              ['Mugtee', 'Poora ecosystem aur foster home ka host.', 'Yahi kahani'],
              ['AI Studio', 'Banane wala hissa — script, storyboard, voice, video.', 'Ban raha hai'],
              ['mugtee.in', 'Ye website — ghar ka darwaza, sab yahin se shuru.', 'Tum yahin ho'],
              ['Mugtee Bridge', 'Premiere Pro se jodne wala — bolo, timeline par edit ho.', 'Test chal raha hai'],
              ['100 Channel', 'Doston ki training ground — 50 India, 50 USA.', 'Ban rahe hain'],
              ['Video Tool', 'Ek line se video ka aasan raasta.', 'Pehla roop taiyaar'],
            ].map(([name, line, status]) => (
              <li key={name} className="rounded-[1.5rem] border border-[rgba(212,175,55,0.18)] bg-[#141414]/90 p-5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-2xl text-white">{name}</h3>
                  <span className="rounded-full border border-[rgba(212,175,55,0.35)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#D4AF37]">{status}</span>
                </div>
                <p className="mt-2 text-sm leading-6 text-[#B8B8B8]">{line}</p>
              </li>
            ))}
          </ul>
          <p className="mx-auto mt-6 max-w-lg text-center text-sm text-[#888888]">Jo taiyaar nahi hai, use taiyaar nahi likha hai. Jaise jaise hissa pakka hoga, yahan sthiti badalti jayegi.</p>
        </section>

        {/* Video Tool */}
        <section id="video-tool" className="py-14 text-center sm:py-20" aria-labelledby="tool-heading">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#D4AF37]">Video Tool</p>
          <h2 id="tool-heading" className="mt-3 font-display text-3xl text-white sm:text-5xl">Ek line likho, video banao</h2>
          <p className="mx-auto mt-3 max-w-lg text-base leading-7 text-[#B8B8B8]">Script, storyboard, voice aur animation — step by step, bina login shuru karo.</p>
          <a href="/video-tool" className={cn(goldButton, 'mt-7 min-h-12 px-7 py-3')}>Video tool kholo<ArrowRight className="h-3.5 w-3.5" aria-hidden /></a>
        </section>

        {/* Mugtee Bridge */}
        <section id="bridge" className="py-14 sm:py-20" aria-labelledby="bridge-heading">
          <div className="mx-auto max-w-2xl rounded-[2rem] border border-[rgba(212,175,55,0.28)] bg-[#141414]/90 p-8 text-center sm:p-10">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#D4AF37]">Mugtee Bridge</p>
            <h2 id="bridge-heading" className="mt-3 font-display text-3xl text-white sm:text-5xl">Premiere Pro, baat karke chalao</h2>
            <p className="mx-auto mt-3 max-w-md text-base leading-7 text-[#B8B8B8]">WhatsApp par bolo ya likho, Bridge tumhari timeline par edit kar dega. Editor tum, haath Mugtee ka.</p>
            <a href="https://mugtee-bridge.vercel.app" className={cn(outlineGoldButton, 'mt-7 min-h-12 px-7 py-3')}>Bridge dekho<ArrowRight className="h-3.5 w-3.5" aria-hidden /></a>
            <a href="/monetisation.html" className={cn(outlineGoldButton, 'mt-3 min-h-12 px-7 py-3')}>100 Channel Monetisation<ArrowRight className="h-3.5 w-3.5" aria-hidden /></a>
          </div>
        </section>

        {/* Style Templates */}
        <section id="style-templates" className="py-14 sm:py-20" aria-labelledby="style-heading">
          <p className="text-center text-[10px] font-semibold uppercase tracking-[0.24em] text-[#D4AF37]">Style Templates</p>
          <h2 id="style-heading" className="mt-3 text-center font-display text-3xl text-white sm:text-5xl">Pick a style. The agent edits.</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-base leading-7 text-[#B8B8B8]">A template is not just an import. Mugtee's agent understands styling: colour, music, text and pacing, all matched to the style you pick.</p>
          <div className="mx-auto mt-8 grid max-w-4xl gap-4 sm:grid-cols-3">
            {[
              ['Style 1 · Commercial', 'Bold text, mass appeal. The video that grabs attention in the first second.'],
              ['Style 2 · Aesthetic', 'Clean, beautiful, premium. A calm feel that is a pleasure to watch.'],
              ['Style 3 · Kids', 'Colourful and full of fun. A different feel, a different world for kids.'],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-[1.5rem] border border-[rgba(212,175,55,0.28)] bg-[#141414]/90 p-6 text-center">
                <h3 className="font-display text-xl text-white">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#B8B8B8]">{desc}</p>
              </div>
            ))}
          </div>
          <p className="mx-auto mt-8 max-w-xl text-center text-base leading-7 text-[#B8B8B8]">Add your footage or idea and the agent builds the full edit. A one-minute video is tagged into eight parts, so you only change what you want, never the whole edit. Retry any part for a new version. Each retry costs tokens, that is the only cost.</p>
        </section>

        {/* Mugtee Universe */}
        <section id="universe" className="py-14 text-center sm:py-20" aria-labelledby="universe-heading">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#D4AF37]">Mugtee Universe</p>
          <h2 id="universe-heading" className="mt-3 font-display text-3xl text-white sm:text-5xl">Made here. Watched here.</h2>
          <p className="mx-auto mt-3 max-w-lg text-base leading-7 text-[#B8B8B8]">Pick a style, speak or type, and the agent edits. Retry what you do not like. Then publish to the Mugtee Universe feed, or to Instagram and YouTube.</p>
        </section>

        {/* Tools */}
        <section id="tools" className="py-14 sm:py-20" aria-labelledby="tools-heading">
          <p className="text-center text-[10px] font-semibold uppercase tracking-[0.24em] text-[#D4AF37]">Tools</p>
          <h2 id="tools-heading" className="mt-3 text-center font-display text-3xl text-white sm:text-5xl">Everything inside Mugtee</h2>
          <div className="mx-auto mt-8 grid max-w-4xl gap-4 sm:grid-cols-3">
            {[
              ['Mugtee Bridge', 'Edit Premiere Pro by speaking on WhatsApp. Voice notes, editor jargon, podcast reels.'],
              ['Mugtee Universe', 'Pick a style, the agent edits, publish to the feed. Made here, watched here.'],
              ['Bring Your Own Token', 'Bring your Pollinations token and create free, or buy a token pack from Mugtee.'],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-[1.5rem] border border-[rgba(212,175,55,0.28)] bg-[#141414]/90 p-6 text-center">
                <h3 className="font-display text-xl text-white">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#B8B8B8]">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Watch Mugtee Create */}
        <section id="watch" className="py-14 sm:py-20" aria-labelledby="watch-heading">
          <h2
            id="watch-heading"
            className="text-center font-display text-3xl text-white sm:text-5xl"
          >
            Watch Mugtee create
          </h2>
          <div className="mx-auto mt-8 max-w-4xl">
            <DemoVideo demo={WATCH_CREATE_DEMO} preload="metadata" />
          </div>
        </section>

        {/* PANCH System — naam wala framework */}
        <section id="panch-system" className="py-14 sm:py-20" aria-labelledby="panch-heading">
          <p className="text-center text-[10px] font-semibold uppercase tracking-[0.24em] text-[#D4AF37]">
            Mugtee ka apna system
          </p>
          <h2
            id="panch-heading"
            className="mt-3 text-center font-display text-3xl text-white sm:text-5xl"
          >
            PANCH System. Paanch step, ek film.
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-center text-base text-[#B8B8B8]">
            Shak hai to sawaal seedha hai: idea se film kaise? Jawab ye paanch
            step hain, har step screen par dikhta hai.
          </p>
          <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              ['1', 'Socho', 'Ek line mein idea likho, bas itna hi kaam tumhara hai.'],
              ['2', 'Likho', 'Mugtee script aur scene tod kar deta hai.'],
              ['3', 'Dikhao', 'Storyboard pehle, pasand aaye tabhi aage badho.'],
              ['4', 'Banao', 'Voice, animation aur edit ek hi jagah judta hai.'],
              ['5', 'Bhejo', 'Reel export karo aur jahan chaaho wahan daalo.'],
            ].map(([step, title, line]) => (
              <li
                key={step}
                className="rounded-[1.5rem] border border-[rgba(212,175,55,0.18)] bg-[#191919]/90 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.55)]"
              >
                <span className="font-display text-3xl text-[#D4AF37]">{step}</span>
                <h3 className="mt-2 font-display text-xl text-white">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#B8B8B8]">{line}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Quick Cut */}
        <section
          id="quick-cut"
          className="grid items-center gap-8 py-14 lg:grid-cols-[1.05fr_0.95fr] sm:py-20"
          aria-labelledby="quick-heading"
        >
          <AutoPlayVideo
            src={QUICK_CUT_DEMO.src}
            poster={QUICK_CUT_DEMO.poster}
            aspect="vertical"
            preload="none"
            className="mx-auto w-full max-w-sm"
          />
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#93C5FD]">
              Quick Cut
            </p>
            <h2
              id="quick-heading"
              className="mt-3 font-display text-3xl leading-tight text-white sm:text-5xl"
            >
              From idea to reel in under a minute.
            </h2>
            <p className="mt-4 max-w-md text-base leading-7 text-[#B8B8B8]">
              Speed without losing the cinematic finish.
            </p>
            <button
              type="button"
              onClick={goQuick}
              className={cn(goldButton, 'mt-7 min-h-12 px-6 py-3')}
            >
              Try Quick Cut
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>
        </section>

        {/* Director Mode */}
        <section
          id="director"
          className="grid items-center gap-8 py-14 lg:grid-cols-[0.95fr_1.05fr] sm:py-20"
          aria-labelledby="director-heading"
        >
          <div className="order-2 lg:order-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#D4AF37]">
              Director Mode
            </p>
            <h2
              id="director-heading"
              className="mt-3 font-display text-3xl leading-tight text-white sm:text-5xl"
            >
              Direct every frame like a film set.
            </h2>
            <p className="mt-4 max-w-md text-base leading-7 text-[#B8B8B8]">
              Storyboard, timeline, voice, and export — one suite.
            </p>
            <button
              type="button"
              onClick={goDirector}
              className={cn(outlineGoldButton, 'mt-7 min-h-12 px-6 py-3')}
            >
              Open Director Mode
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>
          <div className="order-1 lg:order-2">
            <AutoPlayVideo
              src={DIRECTOR_DEMO.src}
              poster={DIRECTOR_DEMO.poster}
              aspect="video"
              preload="none"
            />
          </div>
        </section>

        {/* Example creations */}
        <section id="examples" className="py-14 sm:py-20" aria-labelledby="examples-heading">
          <h2
            id="examples-heading"
            className="font-display text-3xl text-white sm:text-5xl"
          >
            Example creations
          </h2>
          <p className="mt-3 max-w-lg text-base text-[#B8B8B8]">
            Finished reels. Real styles.
          </p>
          <ShowcaseCarousel demos={EXAMPLE_DEMOS} className="mt-8" />
        </section>

        {/* Before vs After */}
        <section id="before-after" className="py-14 sm:py-20" aria-labelledby="before-heading">
          <h2
            id="before-heading"
            className="text-center font-display text-3xl text-white sm:text-5xl"
          >
            Before vs after
          </h2>
          <p className="mx-auto mt-3 max-w-md text-center text-base text-[#B8B8B8]">
            One line in. A finished film out.
          </p>
          <div className="mx-auto mt-8 max-w-4xl">
            <BeforeAfterSlider
              beforeText="A rainy night in Mumbai that still feels like home."
              afterPoster={WATCH_CREATE_DEMO.poster}
            />
          </div>
        </section>

        {/* Testimonials */}
        <section id="stories" className="py-14 sm:py-20" aria-labelledby="stories-heading">
          <h2
            id="stories-heading"
            className="text-center font-display text-3xl text-white sm:text-5xl"
          >
            Creators, briefly
          </h2>
          <CreatorShowcase className="mt-10" />
        </section>

        {/* Keyword CTA — payoff */}
        <section id="keyword" className="py-14 sm:py-20" aria-labelledby="keyword-heading">
          <div className="mx-auto max-w-2xl rounded-[2rem] border border-[rgba(212,175,55,0.28)] bg-[#191919]/90 p-8 text-center shadow-[0_24px_80px_rgba(0,0,0,0.55)] sm:p-10">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#D4AF37]">
              Aakhri step ka keyword
            </p>
            <h2 id="keyword-heading" className="mt-3 font-display text-4xl text-white sm:text-5xl">
              Keyword hai: MUGTEE
            </h2>
            <p className="mx-auto mt-3 max-w-md text-base leading-7 text-[#B8B8B8]">
              Jahan bhi Mugtee ka video dekho, comment mein MUGTEE likho.
              Checklist kuch chhupa kar nahi rakhi, yahin hai:
            </p>
            <ul className="mx-auto mt-6 max-w-sm space-y-2 text-left text-sm leading-6 text-[#B8B8B8]">
              <li>☐ Ek line idea taiyaar rakho</li>
              <li>☐ Storyboard pass karke hi aage badho</li>
              <li>☐ Voice aur scene ka match check karo</li>
              <li>☐ Export se pehle poora video dekho</li>
              <li>☐ Pasand aaye tabhi post karo</li>
            </ul>
            <button
              type="button"
              onClick={goStudio}
              className={cn(goldButton, 'mt-8 min-h-12 px-7 py-3')}
            >
              Bina login shuru karo
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="py-14 sm:py-20" aria-labelledby="pricing-heading">
          <div className="mx-auto max-w-xl rounded-[2rem] border border-[rgba(212,175,55,0.18)] bg-[#191919]/90 p-8 text-center shadow-[0_24px_80px_rgba(0,0,0,0.55)]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#D4AF37]">
              Pricing
            </p>
            <h2 id="pricing-heading" className="mt-3 font-display text-4xl text-white">
              Free to begin
            </h2>
            <p className="mt-3 text-base text-[#B8B8B8]">
              Create now. Upgrade when you ship more.
            </p>
            <button
              type="button"
              onClick={goStudio}
              className={cn(goldButton, 'mt-7 min-h-12 px-7 py-3')}
            >
              Enter studio
              <Sparkles className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-14 text-center sm:py-20">
          <h2 className="mx-auto max-w-3xl font-display text-4xl leading-tight text-white sm:text-5xl">
            Our story is ready when you are.
          </h2>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={goStudio}
              className={cn(goldButton, 'min-h-12 px-7 py-3')}
            >
              Watch & create
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={goQuick}
              className={cn(outlineGoldButton, 'min-h-12 px-6 py-3')}
            >
              Export a reel
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-[rgba(212,175,55,0.12)] px-4 py-8 text-center text-sm text-[#888888]">
        <p>Mugtee — imaginary doston ka foster home. 100 channel, ek training ground.</p>
      </footer>
    </div>
  )
}
