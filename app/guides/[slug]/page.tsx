import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { GUIDES } from '@/lib/guides-data'

// Guide page (28 Dec 2026, AdSense taiyaari): content lib/guides-data.ts
// mein hai, hamare asal anubhav se. Lamba pehla guide alag static page hai:
// /guides/hindi-ai-video-kaise-banayein

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const guide = GUIDES.find((g) => g.slug === slug)
  if (!guide) return {}
  return {
    title: `${guide.title} | Mugtee Guide`,
    description: guide.description,
  }
}

function Blocks({ blocks }: { blocks: string[] }) {
  const out: React.ReactNode[] = []
  let list: { ordered: boolean; items: string[] } | null = null
  const flush = (key: string) => {
    if (!list) return
    const items = list.items
    out.push(
      list.ordered ? (
        <ol key={key} className="list-decimal pl-5 space-y-2">
          {items.map((item) => <li key={item}>{item}</li>)}
        </ol>
      ) : (
        <ul key={key} className="list-disc pl-5 space-y-2">
          {items.map((item) => <li key={item}>{item}</li>)}
        </ul>
      ),
    )
    list = null
  }
  blocks.forEach((block, i) => {
    const ordered = block.match(/^\d+\.\s+(.*)$/)
    const bullet = block.match(/^[-*]\s+(.*)$/)
    if (ordered || bullet) {
      const isOrdered = Boolean(ordered)
      if (!list || list.ordered !== isOrdered) {
        flush(`list-${i}`)
        list = { ordered: isOrdered, items: [] }
      }
      list.items.push((ordered ?? bullet)![1])
      return
    }
    flush(`list-${i}`)
    out.push(<p key={i}>{block}</p>)
  })
  flush('list-end')
  return <>{out}</>
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const guide = GUIDES.find((g) => g.slug === slug)
  if (!guide) notFound()
  const related = GUIDES.filter((g) => g.slug !== slug).slice(0, 4)

  return (
    <main className="min-h-screen bg-background text-luxe">
      <article className="container max-w-3xl mx-auto px-5 sm:px-6 py-12">
        <Link href="/guides" className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.25em] uppercase text-luxe/70 hover:text-gold-300 mb-8">
          <ArrowLeft className="w-3.5 h-3.5" /> Saare guide
        </Link>
        <div className="text-[10px] tracking-[0.3em] uppercase text-gold-300 mb-3">Mugtee Guide · 28 December 2026</div>
        <h1 className="font-display text-4xl sm:text-5xl leading-[1.12] mb-8">{guide.title}</h1>

        {guide.sections.map((section, i) => (
          <section key={i} className="mb-9">
            {section.heading && (
              <h2 className="font-display text-2xl sm:text-3xl leading-tight mb-3">{section.heading}</h2>
            )}
            <div className="space-y-3 text-[15px] text-luxe/80 leading-relaxed">
              <Blocks blocks={section.blocks} />
            </div>
          </section>
        ))}

        <div className="rounded-3xl p-8 glass-strong border border-gold-500/40 text-center mb-12">
          <h2 className="font-display text-2xl mb-2">Pehla video storyboard se shuru karo</h2>
          <p className="text-luxe/65 text-sm mb-5 max-w-md mx-auto">
            Ek line likho, storyboard muft dekho, OK ho tabhi video banao.
          </p>
          <Link href="/director" className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-gold-gradient text-black text-sm font-medium shadow-gold-glow hover:opacity-90 transition">
            Video banao <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <h2 className="font-display text-2xl mb-4">Aur guide padho</h2>
        <ul className="space-y-2.5 text-sm leading-relaxed mb-4">
          <li>
            <Link href="/guides/hindi-ai-video-kaise-banayein" className="text-luxe/80 hover:text-gold-300">
              Hindi AI video kaise banayein — storyboard pehle, credit baad mein
            </Link>
          </li>
          {related.map((g) => (
            <li key={g.slug}>
              <Link href={`/guides/${g.slug}`} className="text-luxe/80 hover:text-gold-300">{g.title}</Link>
            </li>
          ))}
        </ul>

        <footer className="mt-14 pt-6 border-t border-white/[0.06] flex flex-wrap gap-5 text-[11px] tracking-wider uppercase text-muted-foreground">
          <Link href="/guides" className="hover:text-gold-300">Guide</Link>
          <Link href="/" className="hover:text-gold-300">Home</Link>
          <Link href="/plans" className="hover:text-gold-300">Plans</Link>
          <Link href="/about" className="hover:text-gold-300">About</Link>
          <Link href="/contact" className="hover:text-gold-300">Contact</Link>
          <Link href="/privacy" className="hover:text-gold-300">Privacy</Link>
          <Link href="/terms" className="hover:text-gold-300">Terms</Link>
        </footer>
      </article>
    </main>
  )
}
