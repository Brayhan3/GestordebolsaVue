/* =============================================
   lib/supabase.js — cliente de Supabase
   Configura VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env
   (ver .env.example). Si faltan, exporta null y la app usa datos de ejemplo.
   ============================================= */
import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = url && key ? createClient(url, key) : null

if (!supabase) {
  console.info('[supabase] Sin configurar: usando datos de ejemplo de src/data/datos.js')
}
