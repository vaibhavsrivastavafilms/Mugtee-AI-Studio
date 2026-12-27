import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'Director Mode',
  description: 'Idea likho, Mugtee script, storyboard, character, Hindi voice aur music ke saath poori vertical film bana deta hai.',
  alternates: { canonical: '/director' },
  openGraph: { title: 'Director Mode · Mugtee', description: 'Idea likho, Mugtee script, storyboard, character, Hindi voice aur music ke saath poori vertical film bana deta hai.', url: '/director' },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
