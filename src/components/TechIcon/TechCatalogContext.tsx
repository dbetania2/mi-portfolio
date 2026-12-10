'use client'

import { createContext, useContext } from 'react'
import type { TechCatalogMap } from '@/lib/catalog'
import { techIcons, techCategories } from '@/lib/techIcons'

const defaultMap: TechCatalogMap = Object.keys(techCategories).reduce(
  (acc, name) => {
    acc[name] = {
      icon_url: techIcons[name] || null,
      category: techCategories[name],
      short_name: name === 'Google App Script' ? 'GAS' : null,
    }
    return acc
  },
  {} as TechCatalogMap
)

const TechCatalogContext = createContext<TechCatalogMap>(defaultMap)

export function TechCatalogProvider({
  catalog,
  children,
}: {
  catalog: TechCatalogMap
  children: React.ReactNode
}) {
  return (
    <TechCatalogContext.Provider value={catalog}>
      {children}
    </TechCatalogContext.Provider>
  )
}

export function useTechCatalog(): TechCatalogMap {
  return useContext(TechCatalogContext)
}

