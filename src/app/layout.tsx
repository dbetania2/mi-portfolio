import type { Metadata } from 'next'
import './globals.css'
import SiteShell from '@/components/layout/SiteShell'
import { TechCatalogProvider } from '@/components/TechIcon/TechCatalogContext'
import { getPublicTechCatalogMap } from '@/lib/catalog'
import { Analytics } from '@vercel/analytics/next'

export const metadata: Metadata = {
  metadataBase: new URL('https://daianadg-portfolio.vercel.app'),
  title: 'Daiana Del Grecco | Desarrolladora Full Stack & Automatización',
  description:
    'Portfolio con proyectos de desarrollo web Full Stack, automatización de procesos y diseño de interfaces.',

  // Configuración del Favicon SVG
  icons: {
    icon: [
      {
        url: '/DG.svg',
        type: 'image/svg+xml',
      },
    ],
    shortcut: '/DG.svg',
    apple: '/DG.svg',
  },

  openGraph: {
    title: 'Daiana Del Grecco',
    description:
      'Desarrollo web, automatización de procesos y diseño de interfaces.',
    url: 'daianadg-portfolio.vercel.app', 
    siteName: 'Portfolio Daiana',
    images: [
      {
        url: '/og.png',
        width: 1200,
        height: 630,
        alt: 'Portfolio de Daiana Del Grecco',
      },
    ],
    locale: 'es_AR',
    type: 'website',
  },

  twitter: {
    card: 'summary_large_image',
    title: 'Daiana Del Grecco',
    description:
      'Portfolio de desarrollo web, automatización y diseño de interfaces.',
    images: ['/og.png'],
  },
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const isMaintenance =
    process.env.MAINTENANCE_MODE === 'true' ||
    process.env.NEXT_PUBLIC_MAINTENANCE_MODE === 'true'

  const techCatalog = await getPublicTechCatalogMap()

  return (
    <html lang="es" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                const theme = localStorage.getItem('theme') || 'dark';
                document.documentElement.setAttribute('data-theme', theme);
              })()
            `,
          }}
        />
      </head>
      <body>
        <TechCatalogProvider catalog={techCatalog}>
          <SiteShell isMaintenance={isMaintenance}>{children}</SiteShell>
        </TechCatalogProvider>
        <Analytics />
      </body>
    </html>
  )
}
