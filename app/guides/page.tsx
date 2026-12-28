import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, BookOpen } from 'lucide-react'
import { GUIDES } from '@/lib/guides-data'

export const metadata: Metadata = {
  title: 'Mugtee Guide — Hindi AI video banana seekho',
  description: 'Storyboard, character lock, awaaz, credit aur publish tak — Mugtee ke asal anubhav se bane Hindi guide.',
}

// Guide ka naksha (28 Dec 2026, AdSense taiyaari): 20 asal guide ka
// kram. Sirf taiyaar guide par link hai; baaki jhootha page nahi banaya.
const ROADMAP = [
  'Hindi AI video kaise banayein — storyboard pehle, credit baad mein',
  'Character lock kya hai aur chehra har scene mein ek jaisa kaise rakhein',
  'Storyboard scene-shot wise kaise banayein',
  '35 second Shorts ki script kaise likhein',
  '2D, 3D Pixar, Realistic ya Documentary — sahi video type kaise chunein',
  'Vertical ya Landscape — format kab kaun sa',
  '360, 720 ya 1080 quality aur credit ka hisaab',
  'Hindi awaaz saaf kaise aaye — voice chunav aur sync',
  'Baccho ki rhyme video kaise banayein',
  'Geeta Gyan jaisi roz wali series ka system',
  'Dukaan ke liye 15 second ka ad video',
  'Documentary ka chapter-wise script',
  'Thumbnail ke 3 shabd wala niyam',
  'Video freeze ho ya awaaz aage nikal jaye to kya karein',
  'Credit waste rokne ki checklist',
  'Apne character ki photo se animation',
  'YouTube aur Instagram par ek saath post karna',
  'AI video par disclosure aur source link',
  'Channel ke pehle 30 din ka plan',
  'Sample video dekh kar apna pehla video banana',
]

export default function GuidesPage() {
  return (
    <main className="min-h-screen bg-background text-luxe">
      <div className="container max-w-3xl mx-auto px-5 sm:px-6 py-14">
        <div className="inline-flex items-center gap-2 text-[11px] tracking-[0.25em] uppercase text-gold-300 mb-4">
          <BookOpen className="w-4 h-4" /> Mugtee Guide
        </div>
        <h1 className="font-display text-4xl sm:text-5xl leading-tight mb-4">
          Hindi AI video banana, <span className="text-gold-gradient">asal anubhav se</span>
        </h1>
        <p className="text-luxe/70 leading-relaxed mb-10">
          Ye guide copy-paste salah nahi hain. Mugtee par roz video banate hue jo galti hui,
          jo sudhaar kaam aaya, wahi yahan seedhi bhasha mein likha hai — taki aapka credit
          aur samay waste na ho.
        </p>

        <Link href="/guides/hindi-ai-video-kaise-banayein" className="block glass rounded-2xl border border-gold-soft hover:border-gold-500/40 p-6 transition mb-10">
          <div className="text-[10px] tracking-[0.25em] uppercase text-gold-300 mb-2">Pehla guide · 8 minute</div>
          <h2 className="font-display text-2xl sm:text-3xl mb-2">{ROADMAP[0]}</h2>
          <p className="text-sm text-luxe/70 leading-relaxed">
            Ek line ke idea se storyboard, character lock, awaaz, credit hisaab aur download
            tak ka poora raasta, un galtiyon ke saath jo asal user ke saath hui.
          </p>
          <span className="inline-flex items-center gap-1.5 mt-4 text-[12px] tracking-wider uppercase text-gold-300">
            Guide padho <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>

        <h2 className="font-display text-2xl mb-4">Saare guide</h2>
        <div className="grid sm:grid-cols-2 gap-4 mb-12">
          {GUIDES.map((guide) => (
            <Link
              key={guide.slug}
              href={`/guides/${guide.slug}`}
              className="block glass rounded-2xl border border-white/[0.06] hover:border-gold-500/40 p-5 transition"
            >
              <h3 className="font-display text-lg leading-snug mb-2">{guide.title}</h3>
              <p className="text-[13px] text-luxe/65 leading-relaxed">{guide.description}</p>
              <span className="inline-flex items-center gap-1.5 mt-3 text-[11px] tracking-wider uppercase text-gold-300">
                Guide padho <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          ))}
        </div>

        <h2 className="font-display text-2xl mb-4">Aage ke guide ka naksha</h2>
        <ol className="space-y-2.5 text-sm text-luxe/75 leading-relaxed list-decimal pl-5">
          {ROADMAP.slice(1).map((title) => (
            <li key={title}>{title}</li>
          ))}
        </ol>

        <footer className="mt-14 pt-6 border-t border-white/[0.06] flex flex-wrap gap-5 text-[11px] tracking-wider uppercase text-muted-foreground">
          <Link href="/" className="hover:text-gold-300">Home</Link>
          <Link href="/director" className="hover:text-gold-300">Video banao</Link>
          <Link href="/plans" className="hover:text-gold-300">Plans</Link>
          <Link href="/about" className="hover:text-gold-300">About</Link>
          <Link href="/contact" className="hover:text-gold-300">Contact</Link>
          <Link href="/privacy" className="hover:text-gold-300">Privacy</Link>
          <Link href="/terms" className="hover:text-gold-300">Terms</Link>
        </footer>
      </div>
    </main>
  )
}
