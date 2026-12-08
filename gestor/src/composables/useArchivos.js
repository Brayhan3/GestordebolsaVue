/* =============================================
   useArchivos.js — reglas de validación y manejo de archivos
   Cambia MAX_MB para ajustar el límite en toda la app.
   ============================================= */
export const MAX_MB = 5
export const MAX_BYTES = MAX_MB * 1024 * 1024
export const MAX_CV = 1
export const MAX_ARCHIVOS = 5 // máximo de ítems/archivos por categoría (uno a la vez)

export const ACEPTA_DOCS = '.pdf,.jpg,.jpeg,.png'
export const ACEPTA_CV = '.pdf,.doc,.docx'

export function formatearTamano(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/* Devuelve un mensaje de error, o null si el archivo es válido */
export function validarArchivo(file, accept = ACEPTA_DOCS) {
  if (!file) return 'No se seleccionó ningún archivo.'

  const permitidas = accept.split(',')
  const ext = '.' + (file.name.split('.').pop() || '').toLowerCase()
  if (!permitidas.includes(ext)) {
    return `"${file.name}": formato no permitido. Usa ${permitidas.join(', ').replace(/\./g, '').toUpperCase()}.`
  }
  if (file.size === 0) return `"${file.name}" está vacío.`
  if (file.size > MAX_BYTES) {
    return `"${file.name}" pesa ${formatearTamano(file.size)} y el máximo es ${MAX_MB} MB.`
  }
  return null
}

/* Valida y retorna un único archivo para el CV (1 sola opción) */
export function procesarArchivoCV(file) {
  const error = validarArchivo(file, ACEPTA_CV)
  if (error) return { archivo: null, error }
  return { archivo: file, error: null }
}

/* Agrega un único archivo a una lista existente (uno a la vez) */
export function agregarArchivoALista(listaActual = [], file, accept = ACEPTA_DOCS, limite = MAX_ARCHIVOS) {
  if (listaActual.length >= limite) {
    return {
      lista: listaActual,
      error: `Solo puedes agregar hasta ${limite} archivos en esta sección.`,
    }
  }

  const error = validarArchivo(file, accept)
  if (error) {
    return { lista: listaActual, error }
  }

  return {
    lista: [...listaActual, file],
    error: null,
  }
}

/* Abre un File en otra pestaña (previsualización) */
export function verArchivo(file) {
  const url = URL.createObjectURL(file)
  window.open(url, '_blank')
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}