/* =============================================
   lib/archivosDB.js — guarda archivos reales en el navegador (IndexedDB)
   Simula el almacenamiento de CV, certificados y títulos.
   localStorage no sirve: tiene ~5 MB en total; IndexedDB guarda Blobs grandes.
   Siguiente paso: reemplazar por Supabase Storage (misma firma de funciones).
   categoria: 'cv' | 'pregrado' | 'maestria' | 'certificado'
   - 'cv': solo 1 archivo activo por usuario (reemplaza el anterior al guardar)
   - 'pregrado' | 'maestria' | 'certificado': agrega de a 1 archivo a la vez
   ============================================= */
const DB_NOMBRE = 'uleam_bolsa'
const TABLA = 'archivos'

let conexion = null

function abrir() {
  if (!conexion) {
    conexion = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NOMBRE, 1)
      req.onupgradeneeded = () => {
        const tabla = req.result.createObjectStore(TABLA, { keyPath: 'id' })
        tabla.createIndex('usuarioId', 'usuarioId')
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => { conexion = null; reject(req.error) }
    })
  }
  return conexion
}

/* Crea la transacción y la petición en el mismo tick (IndexedDB lo exige) */
async function ejecutar(modo, fn) {
  const db = await abrir()
  const tabla = db.transaction(TABLA, modo).objectStore(TABLA)
  return new Promise((resolve, reject) => {
    const req = fn(tabla)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

const sinBlob = ({ blob, ...meta }) => meta

/* Fecha siempre creciente: dos archivos guardados en el mismo milisegundo no empatan,
   así el orden de subida se conserva al volver a listarlos. */
let ultimaFecha = 0
function fechaCreciente() {
  ultimaFecha = Math.max(Date.now(), ultimaFecha + 1)
  return new Date(ultimaFecha).toISOString()
}

export function nuevoId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/* Guarda un File (1 a la vez); si la categoría es 'cv', reemplaza el CV anterior del usuario */
export async function guardarArchivo(usuarioId, categoria, file) {
  if (categoria === 'cv') {
    const cvsPrevios = await listarArchivos(usuarioId, 'cv')
    await Promise.all(cvsPrevios.map((cv) => eliminarArchivo(cv.id)))
  }

  const registro = {
    id: nuevoId(), usuarioId, categoria,
    nombre: file.name, tipo: file.type, tamano: file.size,
    fecha: fechaCreciente(),
    blob: file,
  }
  await ejecutar('readwrite', (t) => t.add(registro))
  return sinBlob(registro)
}

/* Lista metadatos (sin el contenido) de un usuario; opcionalmente de una categoría */
export async function listarArchivos(usuarioId, categoria = null) {
  const todos = await ejecutar('readonly', (t) => t.index('usuarioId').getAll(usuarioId))
  return todos.filter((a) => !categoria || a.categoria === categoria).map(sinBlob)
}

/* Devuelve { ...meta, blob } para descargar o previsualizar */
export const obtenerArchivo = (id) => ejecutar('readonly', (t) => t.get(id))

export const eliminarArchivo = (id) => ejecutar('readwrite', (t) => t.delete(id))

export async function eliminarArchivosDeUsuario(usuarioId) {
  const archivos = await listarArchivos(usuarioId)
  await Promise.all(archivos.map((a) => eliminarArchivo(a.id)))
}