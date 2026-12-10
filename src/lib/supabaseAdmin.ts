import { createClient, SupabaseClient } from '@supabase/supabase-js'

if (typeof window !== 'undefined') {
  throw new Error(
    'Seguridad: supabaseAdmin es exclusivo del servidor y nunca debe importarse en el cliente.'
  )
}

let cachedAdminClient: SupabaseClient | null = null

function getAdminClient(): SupabaseClient {
  if (cachedAdminClient) return cachedAdminClient

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error(
      'Falta configurar SUPABASE_SERVICE_ROLE_KEY en las variables de entorno del servidor.'
    )
  }

  cachedAdminClient = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })

  return cachedAdminClient
}

// Proxy perezoso solo-servidor: exige SUPABASE_SERVICE_ROLE_KEY sin caer jamás en ANON_KEY
export const supabaseAdmin = new Proxy({} as SupabaseClient, {
  get(_target, prop, receiver) {
    const client = getAdminClient()
    const value = Reflect.get(client, prop, receiver)
    return typeof value === 'function' ? value.bind(client) : value
  },
})
