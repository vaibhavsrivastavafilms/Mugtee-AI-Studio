import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'Login',
  description: 'Mugtee mein login karo aur apna channel banana shuru karo.',
  alternates: { canonical: '/login' },
  openGraph: { title: 'Login · Mugtee', description: 'Mugtee mein login karo aur apna channel banana shuru karo.', url: '/login' },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
