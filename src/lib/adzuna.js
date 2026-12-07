/* =============================================
   lib/adzuna.js — ofertas externas (opcional)
   API: https://developer.adzuna.com  (requiere registro gratuito)
   Configura VITE_ADZUNA_APP_ID y VITE_ADZUNA_APP_KEY en .env.
   Comprueba en la documentación de Adzuna qué países cubre antes de usarla.
   ============================================= */
import axios from 'axios'

const APP_ID = import.meta.env.VITE_ADZUNA_APP_ID
const APP_KEY = import.meta.env.VITE_ADZUNA_APP_KEY

/* TODO: ajustar país y parámetros según la documentación */
export async function buscarOfertasExternas({ pais = 'us', texto = '', pagina = 1 } = {}) {
  if (!APP_ID || !APP_KEY) return []
  const { data } = await axios.get(
    `https://api.adzuna.com/v1/api/jobs/${pais}/search/${pagina}`,
    { params: { app_id: APP_ID, app_key: APP_KEY, what: texto } },
  )
  return data.results ?? []
}
