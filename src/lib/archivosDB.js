/* =============================================
   lib/archivosDB.js — archivos del candidato en Supabase Storage
   Mismas funciones que la versión de IndexedDB, así las vistas no cambian.

   - El contenido va al bucket privado "archivos" en <usuario_id>/<id>-<nombre>.
   - Los metadatos (nombre, categoría, tamaño…) van a la tabla `archivos`.
   - Permisos (RLS): cada usuario gestiona los suyos; la empresa solo puede
     leer los de quienes postularon a sus ofertas. Ver supabase/schema.sql.

   categoria: 'cv' | 'pregrado' | 'maestria' | 'certificado'
   - 'cv': solo 1 archivo activo por usuario (reemplaza el anterior al guardar)
   - 'pregrado' | 'maestria' | 'certificado': agrega de a 1 archivo a la vez
   ============================================= */
import { supabase } from '@/lib/supabase'

const BUCKET = 'archivos'
const META = 'id, categoria, nombre, tipo, tamano, fecha'

/* El bucket solo acepta estos tipos; se deduce de la extensión por si el navegador no lo informa */
const MIMES = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
}

function exigirSupabase() {
  if (!supabase) throw new Error('Supabase no está configurado. Revisa las claves del archivo .env.')
}

function traducir(error) {
  const m = String(error?.message ?? '')
  if (/exceeded the maximum allowed size|payload too large/i.test(m) || String(error?.statusCode) === '413') {
    return 'El archivo supera los 5 MB.'
  }
  if (/mime type/i.test(m)) return 'Ese tipo de archivo no está permitido (usa PDF, JPG, PNG o Word).'
  if (error?.code === '42501' || /row-level security|not authorized|unauthorized/i.test(m)) {
    return 'No tienes permiso para esta operación con archivos.'
  }
  if (/failed to fetch|network/i.test(m)) return 'No hay conexión con el servidor.'
  return m || 'No se pudo completar la operación con el archivo.'
}

/* Las rutas de Storage no admiten tildes, espacios ni símbolos: el nombre original queda en la tabla */
function nombreSeguro(nombre) {
  const limpio = nombre
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
  return limpio.slice(-80) || 'archivo' // se conserva el final para no perder la extensión
}

export function nuevoId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/* Guarda un File (1 a la vez); si la categoría es 'cv', reemplaza el CV anterior del usuario.
   Devuelve los metadatos: { id, categoria, nombre, tipo, tamano, fecha } */
export async function guardarArchivo(usuarioId, categoria, file) {
  exigirSupabase()

  if (categoria === 'cv') {
    for (const previo of await listarArchivos(usuarioId, 'cv')) await eliminarArchivo(previo.id)
  }

  const id = nuevoId()
  const ruta = `${usuarioId}/${id}-${nombreSeguro(file.name)}`
  const extension = (file.name.split('.').pop() || '').toLowerCase()
  const tipo = MIMES[extension] ?? file.type ?? 'application/octet-stream'

  const { error: errorSubida } = await supabase.storage.from(BUCKET).upload(ruta, file, { contentType: tipo })
  if (errorSubida) throw new Error(traducir(errorSubida))

  const { data, error } = await supabase
    .from('archivos')
    .insert({ id, usuario_id: usuarioId, categoria, nombre: file.name, tipo, tamano: file.size, ruta })
    .select(META)
    .single()
  if (error) {
    await supabase.storage.from(BUCKET).remove([ruta]).catch(() => {}) // no dejar el archivo sin registro
    throw new Error(traducir(error))
  }
  return data
}

/* Lista metadatos (sin el contenido) de un usuario, del más antiguo al más reciente;
   opcionalmente de una categoría */
export async function listarArchivos(usuarioId, categoria = null) {
  exigirSupabase()
  let consulta = supabase.from('archivos').select(META).eq('usuario_id', usuarioId).order('fecha', { ascending: true })
  if (categoria) consulta = consulta.eq('categoria', categoria)
  const { data, error } = await consulta
  if (error) throw new Error(traducir(error))
  return data
}

/* Devuelve { ...meta, blob } para descargar o previsualizar (undefined si no existe) */
export async function obtenerArchivo(id) {
  exigirSupabase()
  const { data: fila, error } = await supabase.from('archivos').select(`${META}, ruta`).eq('id', id).maybeSingle()
  if (error) throw new Error(traducir(error))
  if (!fila) return undefined

  const { data: blob, error: errorDescarga } = await supabase.storage.from(BUCKET).download(fila.ruta)
  if (errorDescarga) throw new Error(traducir(errorDescarga))

  const { ruta, ...meta } = fila
  return { ...meta, blob }
}

/* Borra el contenido y el registro; si ya no existe, no hace nada */
export async function eliminarArchivo(id) {
  exigirSupabase()
  const { data: fila, error } = await supabase.from('archivos').select('ruta').eq('id', id).maybeSingle()
  if (error) throw new Error(traducir(error))
  if (!fila) return

  const { error: errorBorrado } = await supabase.storage.from(BUCKET).remove([fila.ruta])
  if (errorBorrado) throw new Error(traducir(errorBorrado))
  const { error: errorFila } = await supabase.from('archivos').delete().eq('id', id)
  if (errorFila) throw new Error(traducir(errorFila))
}

export async function eliminarArchivosDeUsuario(usuarioId) {
  exigirSupabase()
  const { data, error } = await supabase.from('archivos').select('ruta').eq('usuario_id', usuarioId)
  if (error) throw new Error(traducir(error))
  if (!data.length) return

  const { error: errorBorrado } = await supabase.storage.from(BUCKET).remove(data.map((f) => f.ruta))
  if (errorBorrado) throw new Error(traducir(errorBorrado))
  const { error: errorFilas } = await supabase.from('archivos').delete().eq('usuario_id', usuarioId)
  if (errorFilas) throw new Error(traducir(errorFilas))
}