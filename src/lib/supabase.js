/* =============================================
   lib/supabase.js — cliente de Supabase
   Configura en .env (en la raíz del proyecto):
     VITE_SUPABASE_URL
     VITE_SUPABASE_PUBLISHABLE_KEY   (o VITE_SUPABASE_ANON_KEY, es la misma clave pública)
   Si faltan, exporta null y los stores lanzan "Supabase no está configurado".
   ============================================= */
import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = url && key ? createClient(url, key) : null

if (!supabase) {
  console.warn('[supabase] Faltan VITE_SUPABASE_URL o la clave pública en .env. Reinicia npm run dev tras crearlo.')
}