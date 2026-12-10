'use server'

import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabaseAdmin'
import { checkAdminAuth, validateSafeUrl } from './actions'
import type { TechCategory } from '@/lib/techIcons'

export interface AdminTechnology {
  id?: number
  name: string
  short_name: string | null
  category: TechCategory
  icon_url: string | null
  usage_count?: number
}

export interface AdminCategory {
  id?: number
  name: string
  slug: string
  order_index: number
  usage_count?: number
}

const STORAGE_TECH_PREFIX = '/storage/v1/object/public/projects/'

function extractStoragePath(url: string | null | undefined): string | null {
  if (!url) return null
  const idx = url.indexOf(STORAGE_TECH_PREFIX)
  if (idx === -1) return null
  const relPath = url.slice(idx + STORAGE_TECH_PREFIX.length)
  // Solo borrar íconos alojados bajo tech-icons/ para nunca tocar portadas ni locales
  return relPath.startsWith('tech-icons/') ? relPath : null
}

function revalidateAllPublic() {
  revalidatePath('/', 'layout')
  revalidatePath('/')
  revalidatePath('/projects')
}

// ── OBTENER TECNOLOGÍAS CON CONTEO DE USO ──
export async function getAdminTechnologies(): Promise<AdminTechnology[]> {
  const isAuth = await checkAdminAuth()
  if (!isAuth) return []

  const [{ data: techs, error }, { data: projects }] = await Promise.all([
    supabaseAdmin
      .from('technologies')
      .select('id, name, short_name, category, icon_url')
      .order('name', { ascending: true }),
    supabaseAdmin.from('projects').select('tech_stack'),
  ])

  if (error || !techs) {
    console.error('Error al cargar tecnologías:', error)
    return []
  }

  const counts: Record<string, number> = {}
  for (const p of projects || []) {
    if (Array.isArray(p.tech_stack)) {
      for (const t of p.tech_stack) {
        counts[t] = (counts[t] || 0) + 1
      }
    }
  }

  return techs.map((t) => ({
    id: t.id,
    name: t.name,
    short_name: t.short_name || null,
    category: (t.category as TechCategory) || 'Tools',
    icon_url: t.icon_url || null,
    usage_count: counts[t.name] || 0,
  }))
}

// ── CREAR O EDITAR TECNOLOGÍA (CON RENOMBRADO EN CASCADA node -> Node) ──
export async function saveTechnology(
  tech: AdminTechnology
): Promise<{ success: boolean; error?: string }> {
  const isAuth = await checkAdminAuth()
  if (!isAuth) return { success: false, error: 'No autorizado.' }

  const cleanName = tech.name.trim()
  if (!cleanName) {
    return { success: false, error: 'El nombre de la herramienta es obligatorio.' }
  }

  const cleanShort = tech.short_name?.trim() || null
  const iconCheck = await validateSafeUrl(tech.icon_url, true)
  if (!iconCheck.ok) {
    return { success: false, error: iconCheck.error }
  }
  const cleanIcon = iconCheck.value
  const cleanCategory: TechCategory = tech.category || 'Tools'

  try {
    // Buscar si existe otra fila con el mismo nombre (insensible a mayúsculas)
    const { data: existingList } = await supabaseAdmin
      .from('technologies')
      .select('id, name, short_name, category, icon_url')

    const conflictRow = (existingList || []).find(
      (row) =>
        row.name.trim().toLowerCase() === cleanName.toLowerCase() &&
        row.id !== tech.id
    )

    if (!tech.id) {
      // ── CREACIÓN ──
      if (conflictRow) {
        return {
          success: false,
          error: `Ya existe "${conflictRow.name}" en el catálogo. Podés editarla desde la lista.`,
        }
      }

      const { error } = await supabaseAdmin.from('technologies').insert([
        {
          name: cleanName,
          short_name: cleanShort,
          category: cleanCategory,
          icon_url: cleanIcon,
        },
      ])

      if (error) throw error
      revalidateAllPublic()
      return { success: true }
    }

    // ── EDICIÓN / RENOMBRADO ──
    const currentRow = (existingList || []).find((r) => r.id === tech.id)
    if (!currentRow) {
      return { success: false, error: 'No se encontró la herramienta a editar.' }
    }

    const oldName = currentRow.name
    const oldIcon = currentRow.icon_url

    if (conflictRow) {
      // Caso Fusión: ej. se renombró "node" a "Node.js" y "Node.js" ya existía en otra fila
      await replaceTechInAllProjects(oldName, conflictRow.name)

      // Si la fila destino no tenía ícono/alias y esta sí, los aprovechamos
      const mergedIcon = conflictRow.icon_url || cleanIcon
      const mergedShort = conflictRow.short_name || cleanShort

      await supabaseAdmin
        .from('technologies')
        .update({
          icon_url: mergedIcon,
          short_name: mergedShort,
          category: cleanCategory,
        })
        .eq('id', conflictRow.id)

      await supabaseAdmin.from('technologies').delete().eq('id', tech.id)

      if (oldIcon && oldIcon !== mergedIcon) {
        const oldPath = extractStoragePath(oldIcon)
        if (oldPath) await supabaseAdmin.storage.from('projects').remove([oldPath])
      }

      revalidateAllPublic()
      return { success: true }
    }

    // Caso Normal (incluye cambio de mayúsculas ej. "node" -> "Node" en la misma fila)
    const { error: updateErr } = await supabaseAdmin
      .from('technologies')
      .update({
        name: cleanName,
        short_name: cleanShort,
        category: cleanCategory,
        icon_url: cleanIcon,
      })
      .eq('id', tech.id)

    if (updateErr) throw updateErr

    // Si cambió el nombre (incluso solo mayúsculas: "node" !== "Node"), actualizar proyectos
    if (oldName !== cleanName) {
      await replaceTechInAllProjects(oldName, cleanName)
    }

    // Limpiar ícono anterior de Storage si fue reemplazado o quitado
    if (oldIcon && oldIcon !== cleanIcon) {
      const oldPath = extractStoragePath(oldIcon)
      if (oldPath) {
        await supabaseAdmin.storage.from('projects').remove([oldPath])
      }
    }

    revalidateAllPublic()
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Error al guardar herramienta'
    return { success: false, error: msg }
  }
}

async function replaceTechInAllProjects(oldName: string, newName: string) {
  const { data: projects } = await supabaseAdmin
    .from('projects')
    .select('id, tech_stack')

  for (const p of projects || []) {
    if (Array.isArray(p.tech_stack) && p.tech_stack.includes(oldName)) {
      const updatedStack = Array.from(
        new Set(p.tech_stack.map((t: string) => (t === oldName ? newName : t)))
      )
      await supabaseAdmin
        .from('projects')
        .update({ tech_stack: updatedStack })
        .eq('id', p.id)
    }
  }
}

// ── ELIMINAR TECNOLOGÍA ──
export async function deleteTechnology(
  id: number
): Promise<{ success: boolean; error?: string }> {
  const isAuth = await checkAdminAuth()
  if (!isAuth) return { success: false, error: 'No autorizado.' }

  try {
    const { data: current } = await supabaseAdmin
      .from('technologies')
      .select('id, name, icon_url')
      .eq('id', id)
      .single()

    if (!current) return { success: false, error: 'Herramienta no encontrada.' }

    // Quitar de los proyectos que la tuvieran asignada
    const { data: projects } = await supabaseAdmin
      .from('projects')
      .select('id, tech_stack')

    for (const p of projects || []) {
      if (Array.isArray(p.tech_stack) && p.tech_stack.includes(current.name)) {
        const filtered = p.tech_stack.filter((t: string) => t !== current.name)
        await supabaseAdmin
          .from('projects')
          .update({ tech_stack: filtered })
          .eq('id', p.id)
      }
    }

    // Limpiar archivo en Storage si corresponde
    const storagePath = extractStoragePath(current.icon_url)
    if (storagePath) {
      await supabaseAdmin.storage.from('projects').remove([storagePath])
    }

    const { error } = await supabaseAdmin
      .from('technologies')
      .delete()
      .eq('id', id)

    if (error) throw error

    revalidateAllPublic()
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Error al eliminar herramienta'
    return { success: false, error: msg }
  }
}

// ── SUBIR ÍCONO PNG / SVG A SUPABASE STORAGE ──
export async function uploadTechIcon(
  formData: FormData
): Promise<{ success: boolean; url?: string; error?: string }> {
  const isAuth = await checkAdminAuth()
  if (!isAuth) return { success: false, error: 'No autorizado.' }

  try {
    const file = formData.get('file') as File | null
    if (!file) return { success: false, error: 'No se seleccionó ningún archivo.' }

    const MAX_SIZE = 1024 * 1024 // 1 MB para íconos
    if (file.size > MAX_SIZE) {
      return { success: false, error: 'El ícono supera 1 MB. Usá un PNG o SVG liviano.' }
    }

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    // Verificar firma binaria real (bloquea SVGs con scripts y archivos disfrazados)
    let detected: { mime: string; ext: string } | null = null
    if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
      detected = { mime: 'image/png', ext: 'png' }
    } else if (buffer.length >= 12 && buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') {
      detected = { mime: 'image/webp', ext: 'webp' }
    } else if (buffer.length >= 6 && (buffer.subarray(0, 6).toString('ascii') === 'GIF87a' || buffer.subarray(0, 6).toString('ascii') === 'GIF89a')) {
      detected = { mime: 'image/gif', ext: 'gif' }
    } else if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      detected = { mime: 'image/jpeg', ext: 'jpg' }
    }

    if (!detected) {
      return {
        success: false,
        error: 'Formato inválido. Subí únicamente imágenes PNG, WEBP, GIF o JPG.',
      }
    }

    const baseName = file.name
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .toLowerCase()
      .slice(0, 40)
    const filePath = `tech-icons/${Date.now()}-${baseName || 'icon'}.${detected.ext}`

    const { error: uploadError } = await supabaseAdmin.storage
      .from('projects')
      .upload(filePath, buffer, {
        contentType: detected.mime,
        upsert: true,
      })

    if (uploadError) throw uploadError

    const { data: urlData } = supabaseAdmin.storage
      .from('projects')
      .getPublicUrl(filePath)

    return { success: true, url: urlData.publicUrl }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Error al subir ícono'
    return { success: false, error: msg }
  }
}

// ── OBTENER CATEGORÍAS CON CONTEO DE USO ──
export async function getAdminCategories(): Promise<AdminCategory[]> {
  const isAuth = await checkAdminAuth()
  if (!isAuth) return []

  const [{ data: cats, error }, { data: projects }] = await Promise.all([
    supabaseAdmin
      .from('categories')
      .select('id, name, slug, order_index')
      .order('order_index', { ascending: true }),
    supabaseAdmin.from('projects').select('category'),
  ])

  if (error || !cats) return []

  const counts: Record<string, number> = {}
  for (const p of projects || []) {
    const key = (p.category || '').trim().toLowerCase()
    if (key) counts[key] = (counts[key] || 0) + 1
  }

  return cats.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    order_index: c.order_index,
    usage_count: counts[c.slug.toLowerCase()] || 0,
  }))
}

// ── CREAR O EDITAR CATEGORÍA (CON ACTUALIZACIÓN EN CASCADA DE SLUG) ──
export async function saveCategory(
  cat: AdminCategory
): Promise<{ success: boolean; error?: string }> {
  const isAuth = await checkAdminAuth()
  if (!isAuth) return { success: false, error: 'No autorizado.' }

  const cleanName = cat.name.trim()
  const cleanSlug = cat.slug
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/(^-|-$)/g, '')

  if (!cleanName || !cleanSlug) {
    return { success: false, error: 'Nombre y slug son obligatorios.' }
  }

  try {
    if (!cat.id) {
      const { error } = await supabaseAdmin.from('categories').insert([
        {
          name: cleanName,
          slug: cleanSlug,
          order_index: Number(cat.order_index) || 0,
        },
      ])
      if (error) {
        if (error.code === '23505') {
          return { success: false, error: 'Ya existe una categoría con ese nombre o slug.' }
        }
        throw error
      }
      revalidateAllPublic()
      return { success: true }
    }

    const { data: current } = await supabaseAdmin
      .from('categories')
      .select('slug')
      .eq('id', cat.id)
      .single()

    const { error } = await supabaseAdmin
      .from('categories')
      .update({
        name: cleanName,
        slug: cleanSlug,
        order_index: Number(cat.order_index) || 0,
      })
      .eq('id', cat.id)

    if (error) {
      if (error.code === '23505') {
        return { success: false, error: 'Ya existe otra categoría con ese nombre o slug.' }
      }
      throw error
    }

    // Si cambió el slug, actualizar los proyectos asociados
    if (current && current.slug !== cleanSlug) {
      await supabaseAdmin
        .from('projects')
        .update({ category: cleanSlug })
        .eq('category', current.slug)
    }

    revalidateAllPublic()
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Error al guardar categoría'
    return { success: false, error: msg }
  }
}

// ── ELIMINAR CATEGORÍA (PROTEGIDA SI TIENE PROYECTOS) ──
export async function deleteCategory(
  id: number
): Promise<{ success: boolean; error?: string }> {
  const isAuth = await checkAdminAuth()
  if (!isAuth) return { success: false, error: 'No autorizado.' }

  try {
    const { data: current } = await supabaseAdmin
      .from('categories')
      .select('name, slug')
      .eq('id', id)
      .single()

    if (!current) return { success: false, error: 'Categoría no encontrada.' }

    const { count } = await supabaseAdmin
      .from('projects')
      .select('id', { count: 'exact', head: true })
      .eq('category', current.slug)

    if (count && count > 0) {
      return {
        success: false,
        error: `No se puede eliminar "${current.name}" porque hay ${count} proyecto(s) usándola. Cambiales la categoría primero.`,
      }
    }

    const { error } = await supabaseAdmin.from('categories').delete().eq('id', id)
    if (error) throw error

    revalidateAllPublic()
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Error al eliminar categoría'
    return { success: false, error: msg }
  }
}

