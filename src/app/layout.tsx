import type { Metadata } from 'next'
import { Geist, Geist_Mono, Fraunces } from 'next/font/google'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

const fraunces = Fraunces({
  variable: '--font-display-warm',
  subsets: ['latin'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'RotaKit — Faire Dienstplanung für Gemeinden & Vereine',
  description:
    'Schlanke Dienstplanung für Technik-Teams, Kirchengemeinden und Vereine: Umfragen ohne Login, fairer Auto-Scheduler und Kalender-Abo.',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="de"
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('rotakit-theme')==='bunt')document.documentElement.dataset.theme='bunt'}catch(e){}`,
          }}
        />
        {children}
      </body>
    </html>
  )
}
