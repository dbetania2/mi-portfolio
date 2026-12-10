'use client'

import { usePathname } from 'next/navigation'
import Navbar from '@/components/navbar/Navbar'
import Footer from '@/components/footer/Footer'
import ChatBot from '@/components/chat/ChatBot'
import Maintenance from '@/components/maintenance/Maintenance'
import PageDecorations from './PageDecorations'

interface SiteShellProps {
  isMaintenance: boolean
  children: React.ReactNode
}

export default function SiteShell({
  isMaintenance,
  children,
}: SiteShellProps) {
  const pathname = usePathname()
  const isStandaloneAdmin = pathname?.startsWith('/admin')

  if (isStandaloneAdmin) {
    return <>{children}</>
  }

  if (isMaintenance) {
    return <Maintenance />
  }

  return (
    <>
      <PageDecorations />
      <Navbar />
      {children}
      <Footer />
      <ChatBot />
    </>
  )
}

