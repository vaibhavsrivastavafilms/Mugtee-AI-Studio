import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'Highlight Maker',
  description: 'Lamba video do, Mugtee best hisse chun kar 30-60 second ka vertical highlight bana deta hai, caption ke saath.',
  alternates: { canonical: '/highlight' },
  openGraph: { title: 'Highlight Maker · Mugtee', description: 'Lamba video do, Mugtee best hisse chun kar 30-60 second ka vertical highlight bana deta hai, caption ke saath.', url: '/highlight' },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
