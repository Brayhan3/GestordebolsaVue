/* =============================================
   useValidaciones.js
   Funciones puras de public/legacy/js/validaciones.js.
   Lo que tocaba el DOM (marcarCampo, abrirModal, mostrarAviso...)
   ya no hace falta: en Vue se maneja con estado reactivo (errores.campo = true).
   ============================================= */
import { reactive } from 'vue'

export const estaVacio = (valor) => String(valor ?? '').trim() === ''
export const esCorreoValido = (correo) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)
export const esTelefonoValido = (tel) => /^\d{10}$/.test(String(tel).trim())

/**
 * Valida un objeto de formulario contra reglas simples.
 * Ej.: const { errores, validar } = useValidaciones()
 *      validar(form, { titulo: 'requerido', correo: 'correo' })
 */
export function useValidaciones() {
  const errores = reactive({})

  function validar(form, reglas) {
    let valido = true
    for (const [campo, regla] of Object.entries(reglas)) {
      const valor = form[campo]
      let error = false
      if (regla === 'requerido') error = estaVacio(valor)
      if (regla === 'correo') error = !esCorreoValido(valor)
      if (regla === 'telefono') error = !esTelefonoValido(valor)
      errores[campo] = error
      if (error) valido = false
    }
    return valido
  }

  function limpiar() {
    Object.keys(errores).forEach((k) => delete errores[k])
  }

  return { errores, validar, limpiar, estaVacio, esCorreoValido, esTelefonoValido }
}
