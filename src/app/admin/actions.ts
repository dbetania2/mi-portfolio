'use server'

import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

export type ProjectStatus = 'en_desarrollo' | 'finalizado' | 'archivado'

export interface EditableProject {
  id?: number
  title: string
  slug: string
  category: string
  role?: string
  completed_at?: string | null
  short_description: string
  description: string
  tech_stack: string[]
  image_url: string
  images: string[]
  github_url: string
  live_url: string
  status: ProjectStatus
  is_published: boolean
  featured: boolean
  order_index: number
  created_at?: string
}

const SESSION_COOKIE_NAME = 'admin_session'
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7 // 7 días

function signSessionPayload(expiresAtMs: number, secret: string): string {
  return createHmac('sha256', secret)
    .update(`dai_admin_v1:${expiresAtMs}`)
    .digest('hex')
}

function safeCompareStrings(a: string, b: string): boolean {
  const hashA = createHash('sha256').update(a).digest()
  const hashB = createHash('sha256').update(b).digest()
  return timingSafeEqual(hashA, hashB)
}

export async function validateSafeUrl(
  raw: string | null | undefined,
  allowLocalPath = false
): Promise<{ ok: boolean; value: string | null; error?: string }> {
  const trimmed = (raw || '').trim()
  if (!trimmed) return { ok: true, value: null }

  if (allowLocalPath && trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return { ok: true, value: trimmed }
  }

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        ok: false,
        value: null,
        error: 'Las URLs solo pueden usar https:// o http://',
      }
    }
    return { ok: true, value: trimmed }
  } catch {
    return {
      ok: false,
      value: null,
      error: `URL inválida: "${trimmed}"`,
    }
  }
}

// Verifica los magic bytes reales del archivo para evitar archivos disfrazados
function detectSafeRasterMime(
  buf: Buffer
): { mime: string; ext: string } | null {
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return { mime: 'image/png', ext: 'png' }
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' }
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mime: 'image/webp', ext: 'webp' }
  }
  if (
    buf.length >= 6 &&
    (buf.subarray(0, 6).toString('ascii') === 'GIF87a' ||
      buf.subarray(0, 6).toString('ascii') === 'GIF89a')
  ) {
    return { mime: 'image/gif', ext: 'gif' }
  }
  return null
}

// ── AUTENTICACIÓN ADMIN CON FIRMA HMAC-SHA256 ──
export async function loginAdmin(
  password: string
): Promise<{ success: boolean; error?: string }> {
  const configuredPass = process.env.ADMIN_PASSWORD

  if (!configuredPass) {
    return {
      success: false,
      error: 'ADMIN_PASSWORD no está configurado en el servidor.',
    }
  }

  if (safeCompareStrings(password.trim(), configuredPass.trim())) {
    const expiresAtMs = Date.now() + SESSION_TTL_SECONDS * 1000
    const sig = signSessionPayload(expiresAtMs, configuredPass.trim())
    const token = `${expiresAtMs}.${sig}`

    const cookieStore = await cookies()
    cookieStore.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: SESSION_TTL_SECONDS,
      path: '/',
    })
    return { success: true }
  }

  return { success: false, error: 'Contraseña incorrecta.' }
}

export async function logoutAdmin(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE_NAME)
}

export async function checkAdminAuth(): Promise<boolean> {
  const configuredPass = process.env.ADMIN_PASSWORD?.trim()
  if (!configuredPass) return false

  const cookieStore = await cookies()
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value
  if (!rawToken) return false

  const dotIdx = rawToken.indexOf('.')
  if (dotIdx <= 0) return false

  const expiresStr = rawToken.slice(0, dotIdx)
  const providedSig = rawToken.slice(dotIdx + 1)
  const expiresAtMs = Number(expiresStr)

  if (!Number.isFinite(expiresAtMs) || expiresAtMs <= Date.now()) {
    return false
  }

  const expectedSig = signSessionPayload(expiresAtMs, configuredPass)
  if (providedSig.length !== expectedSig.length) return false

  return timingSafeEqual(
    Buffer.from(providedSig, 'utf8'),
    Buffer.from(expectedSig, 'utf8')
  )
}

// ── OBTENER TODOS LOS PROYECTOS (ADMIN) ──
export async function getAdminProjects(): Promise<EditableProject[]> {
  const isAuth = await checkAdminAuth()
  if (!isAuth) return []

  const { data, error } = await supabaseAdmin
    .from('projects')
    .select('*')
    .order('order_index', { ascending: true })

  if (error) {
    console.error('Error al cargar proyectos admin:', error)
    return []
  }

  return (data || []).map((p) => ({
    id: p.id,
    title: p.title || '',
    slug: p.slug || '',
    category: p.category || 'desarrollo',
    role: p.role || '',
    completed_at: p.completed_at ? String(p.completed_at).slice(0, 10) : null,
    short_description: p.short_description || '',
    description: p.description || '',
    tech_stack: Array.isArray(p.tech_stack) ? p.tech_stack : [],
    image_url: p.image_url || '',
    images: Array.isArray(p.images) ? p.images : [],
    github_url: p.github_url || '',
    live_url: p.live_url || '',
    status: (p.status as ProjectStatus) || 'finalizado',
    is_published: p.is_published ?? true,
    featured: Boolean(p.featured),
    order_index: Number(p.order_index) || 0,
    created_at: p.created_at || '',
  }))
}

// ── GUARDAR O ACTUALIZAR PROYECTO ──
export async function saveProject(
  project: EditableProject
): Promise<{ success: boolean; project?: EditableProject; error?: string }> {
  const isAuth = await checkAdminAuth()
  if (!isAuth) {
    return { success: false, error: 'No autorizado. Por favor inicia sesión.' }
  }

  const cleanTitle = project.title.trim()
  const cleanSlug = project.slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/(^-|-$)/g, '')

  if (!cleanTitle || !cleanSlug) {
    return { success: false, error: 'El nombre y el slug son obligatorios.' }
  }

  // Validar URLs contra esquemas peligrosos (javascript:, data:, etc.)
  const coverCheck = await validateSafeUrl(project.image_url, true)
  if (!coverCheck.ok) return { success: false, error: coverCheck.error }

  const githubCheck = await validateSafeUrl(project.github_url, false)
  if (!githubCheck.ok) return { success: false, error: githubCheck.error }

  const liveCheck = await validateSafeUrl(project.live_url, false)
  if (!liveCheck.ok) return { success: false, error: liveCheck.error }

  const validatedGallery: string[] = []
  for (const img of project.images || []) {
    const imgCheck = await validateSafeUrl(img, true)
    if (!imgCheck.ok) return { success: false, error: imgCheck.error }
    if (imgCheck.value) validatedGallery.push(imgCheck.value)
  }

  // Sincronizar etiquetas nuevas con technologies y normalizar mayúsculas
  const { data: catalogTechs } = await supabaseAdmin
    .from('technologies')
    .select('name')

  const knownByLower = new Map<string, string>()
  for (const row of catalogTechs || []) {
    knownByLower.set(row.name.trim().toLowerCase(), row.name)
  }

  const normalizedStack: string[] = []
  const newToInsert: { name: string; category: string; icon_url: null }[] = []

  for (const rawTag of project.tech_stack || []) {
    const trimmed = rawTag.trim()
    if (!trimmed) continue
    const lower = trimmed.toLowerCase()
    const canonical = knownByLower.get(lower)
    if (canonical) {
      if (!normalizedStack.includes(canonical)) normalizedStack.push(canonical)
    } else {
      knownByLower.set(lower, trimmed)
      normalizedStack.push(trimmed)
      newToInsert.push({ name: trimmed, category: 'Tools', icon_url: null })
    }
  }

  if (newToInsert.length > 0) {
    await supabaseAdmin.from('technologies').insert(newToInsert)
  }

  const allowedStatuses: ProjectStatus[] = [
    'en_desarrollo',
    'finalizado',
    'archivado',
  ]
  const safeStatus: ProjectStatus = allowedStatuses.includes(project.status)
    ? project.status
    : 'finalizado'

  const payload = {
    title: cleanTitle,
    slug: cleanSlug,
    category: project.category.trim(),
    role: project.role?.trim() || null,
    completed_at: project.completed_at || null,
    short_description: project.short_description.trim(),
    description: project.description.trim(),
    tech_stack: normalizedStack,
    image_url: coverCheck.value,
    images: validatedGallery,
    github_url: githubCheck.value,
    live_url: liveCheck.value,
    status: safeStatus,
    is_published: Boolean(project.is_published),
    featured: Boolean(project.featured),
    order_index: Number(project.order_index) || 0,
  }

  try {
    if (project.id) {
      const { data, error } = await supabaseAdmin
        .from('projects')
        .update(payload)
        .eq('id', project.id)
        .select()
        .single()

      if (error) throw error

      revalidatePath('/')
      revalidatePath('/projects')
      revalidatePath(`/projects/${cleanSlug}`)

      return { success: true, project: data }
    }

    const { data, error } = await supabaseAdmin
      .from('projects')
      .insert([payload])
      .select()
      .single()

    if (error) throw error

    revalidatePath('/')
    revalidatePath('/projects')

    return { success: true, project: data }
  } catch (err: unknown) {
    const errorMsg =
      err instanceof Error ? err.message : 'Error al guardar en Supabase'
    return { success: false, error: errorMsg }
  }
}

// ── ELIMINAR PROYECTO ──
export async function deleteProject(
  id: number
): Promise<{ success: boolean; error?: string }> {
  const isAuth = await checkAdminAuth()
  if (!isAuth) return { success: false, error: 'No autorizado.' }

  try {
    const { error } = await supabaseAdmin.from('projects').delete().eq('id', id)
    if (error) throw error

    revalidatePath('/')
    revalidatePath('/projects')
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Error al eliminar'
    return { success: false, error: msg }
  }
}

// ── DUPLICAR PROYECTO (CREA BORRADOR) ──
export async function duplicateProject(
  id: number
): Promise<{ success: boolean; project?: EditableProject; error?: string }> {
  const isAuth = await checkAdminAuth()
  if (!isAuth) return { success: false, error: 'No autorizado.' }

  try {
    const { data: original, error: fetchErr } = await supabaseAdmin
      .from('projects')
      .select('*')
      .eq('id', id)
      .single()

    if (fetchErr || !original) {
      throw new Error('No se encontró el proyecto a duplicar.')
    }

    const payload = {
      title: `${original.title} (Copia)`,
      slug: `${original.slug}-copia-${Math.floor(Math.random() * 1000)}`,
      category: original.category,
      role: original.role,
      completed_at: original.completed_at,
      short_description: original.short_description,
      description: original.description,
      tech_stack: original.tech_stack,
      image_url: original.image_url,
      images: original.images || [],
      github_url: original.github_url,
      live_url: original.live_url,
      status: original.status || 'finalizado',
      is_published: false,
      featured: false,
      order_index: (original.order_index || 0) + 1,
    }

    const { data: created, error: insertErr } = await supabaseAdmin
      .from('projects')
      .insert([payload])
      .select()
      .single()

    if (insertErr) throw insertErr

    revalidatePath('/')
    revalidatePath('/projects')
    return { success: true, project: created }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Error al duplicar proyecto'
    return { success: false, error: msg }
  }
}

// ── TOGGLE PUBLICACIÓN RÁPIDO ──
export async function togglePublishProject(
  id: number,
  is_published: boolean
): Promise<{ success: boolean; error?: string }> {
  const isAuth = await checkAdminAuth()
  if (!isAuth) return { success: false, error: 'No autorizado.' }

  try {
    const { error } = await supabaseAdmin
      .from('projects')
      .update({ is_published: Boolean(is_published) })
      .eq('id', id)

    if (error) throw error

    revalidatePath('/')
    revalidatePath('/projects')
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Error al cambiar publicación'
    return { success: false, error: msg }
  }
}

// ── SUBIDA SEGURA DE IMAGEN A SUPABASE STORAGE ──
export async function uploadProjectImage(
  formData: FormData
): Promise<{ success: boolean; url?: string; error?: string }> {
  const isAuth = await checkAdminAuth()
  if (!isAuth) return { success: false, error: 'No autorizado.' }

  try {
    const file = formData.get('file') as File | null
    if (!file) return { success: false, error: 'No se envió ningún archivo.' }

    const MAX_SIZE = 5 * 1024 * 1024
    if (file.size > MAX_SIZE) {
      return { success: false, error: 'El archivo supera el máximo de 5 MB.' }
    }

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    // Verificar firma binaria real (bloquea SVGs con scripts y archivos falsos)
    const detected = detectSafeRasterMime(buffer)
    if (!detected) {
      return {
        success: false,
        error: 'Formato no permitido. Subí únicamente imágenes PNG, JPG, WEBP o GIF.',
      }
    }

    const baseName = file.name
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 50)
    const fileName = `${Date.now()}-${baseName || 'img'}.${detected.ext}`

    const { error: uploadError } = await supabaseAdmin.storage
      .from('projects')
      .upload(fileName, buffer, {
        contentType: detected.mime,
        upsert: true,
      })

    if (uploadError) throw uploadError

    const { data: urlData } = supabaseAdmin.storage
      .from('projects')
      .getPublicUrl(fileName)

    return { success: true, url: urlData.publicUrl }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Error al subir la imagen'
    return { success: false, error: msg }
  }
}
