import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: { default: 'Coffezy – онлайн магазин за кафе', template: '%s | Coffezy' },
  description: 'Кафе на зърна, мляно, капсули и аксесоари от водещи марки – за дома и за бизнеса. Доставка с Еконт и Спиди.',
  manifest: '/site.webmanifest'
}
export const viewport = { themeColor: '#38180F' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bg">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Commissioner:wght@300;400;500;600&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  )
}
