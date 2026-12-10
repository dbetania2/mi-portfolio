import { supabase } from '@/lib/supabase'
import { techIcons, techCategories, TechCategory } from '@/lib/techIcons'

export interface TechnologyItem {
  id: number
  name: string
  short_name: string | null
  category: TechCategory
  icon_url: string | null
}

export interface CategoryItem {
  id: number
  name: string
  slug: string
  order_index: number
}

export type TechCatalogMap = Record<
  string,
  {
    icon_url: string | null
    category: TechCategory
    short_name: string | null
  }
>

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  { id: 1, name: 'Desarrollo', slug: 'desarrollo', order_index: 1 },
  { id: 2, name: 'Automatización', slug: 'automatizacion', order_index: 2 },
  { id: 3, name: 'Datos', slug: 'datos', order_index: 3 },
]

export function buildFallbackTechMap(): TechCatalogMap {
  const map: TechCatalogMap = {}
  const allNames = new Set([
    ...Object.keys(techCategories),
    ...Object.keys(techIcons),
  ])

  allNames.forEach((name) => {
    map[name] = {
      icon_url: techIcons[name] || null,
      category: techCategories[name] || 'Tools',
      short_name: name === 'Google App Script' ? 'GAS' : null,
    }
  })

  return map
}

export async function getPublicTechCatalogMap(): Promise<TechCatalogMap> {
  try {
    const { data, error } = await supabase
      .from('technologies')
      .select('name, short_name, category, icon_url')
      .order('name', { ascending: true })

    if (error || !data || data.length === 0) {
      return buildFallbackTechMap()
    }

    const map: TechCatalogMap = {}
    for (const row of data) {
      map[row.name] = {
        icon_url: row.icon_url || null,
        category: (row.category as TechCategory) || 'Tools',
        short_name: row.short_name || null,
      }
    }
    return map
  } catch {
    return buildFallbackTechMap()
  }
}

export async function getPublicCategories(): Promise<CategoryItem[]> {
  try {
    const { data, error } = await supabase
      .from('categories')
      .select('id, name, slug, order_index')
      .order('order_index', { ascending: true })

    if (error || !data || data.length === 0) {
      return DEFAULT_CATEGORIES
    }

    return data
  } catch {
    return DEFAULT_CATEGORIES
  }
}

