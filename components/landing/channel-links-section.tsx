'use client'
// Hamare Channel — sirf woh channel jin par asal video hai (28 Dec 2026 live jaanch).
import { motion } from 'framer-motion'
import { Youtube, ArrowUpRight } from 'lucide-react'
import { MUGTEE_CHANNELS, channelUrl } from '@/lib/marketing/channel-links'

const fadeUp = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as any },
}

export function ChannelLinksSection() {
  const india = MUGTEE_CHANNELS.filter((c) => c.country === 'India')
  const usa = MUGTEE_CHANNELS.filter((c) => c.country === 'USA')
  return (
    <section id="channels" className="relative px-5 sm:px-6 py-20 sm:py-28">
      <div className="container max-w-6xl mx-auto">
        <motion.div {...fadeUp} className="text-center max-w-2xl mx-auto mb-12 sm:mb-14">
          <div className="text-[10px] tracking-[0.35em] uppercase text-gold-300 mb-3">Mugtee se bane channel</div>
          <h2 className="font-display text-3xl sm:text-4xl leading-tight">
            Hamare <span className="text-gold-gradient">channel</span> dekho
          </h2>
          <p className="mt-4 text-sm sm:text-base text-luxe/65">
            {MUGTEE_CHANNELS.length} channel par video live hai. Naam dabao, seedha YouTube khulega.
          </p>
        </motion.div>
        {[
          { title: 'India', list: india },
          { title: 'USA', list: usa },
        ].map((group) => (
          <div key={group.title} className="mb-10">
            <div className="text-[11px] tracking-[0.3em] uppercase text-gold-300 mb-4">
              {group.title} · {group.list.length} channel
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {group.list.map((channel) => (
                <motion.a
                  key={channel.handle}
                  {...fadeUp}
                  href={channelUrl(channel)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-3 rounded-2xl bg-white/[0.025] border border-white/[0.06] p-4 hover:border-gold-500/40 hover:bg-gold-500/[0.06] transition"
                >
                  <span className="w-9 h-9 rounded-lg bg-gold-500/10 border border-gold-500/25 flex items-center justify-center shrink-0">
                    <Youtube className="w-4 h-4 text-gold-300" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-luxe truncate">{channel.name}</span>
                    <span className="block text-[11px] text-luxe/55 truncate">
                      {channel.handle} · {channel.videos} video
                    </span>
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-luxe/40 group-hover:text-gold-300 transition shrink-0" />
                </motion.a>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
