/* =============================================
   stores/empresas.js — compañías registradas + su responsable
   Temporal: se guarda en localStorage (sin correo real, confirmación solo visual).
   Las credenciales de acceso las crea auth.crearCuenta() → el login existente ya funciona.
   TODO Supabase:
     · tabla `empresas`      → this.registros[].empresa
     · tabla `responsables`  → this.registros[].responsable  (o columnas en `perfiles`)
     · supabase.auth.signUp  → dentro de auth.crearCuenta()
   ============================================= */
import { defineStore } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import { nuevoId } from '@/lib/archivosDB'

const CLAVE = 'uleam_empresas'
const CLAVE_ULTIMO = 'uleam_empresa_ultimo' // sessionStorage: sobrevive a F5 en la pantalla de confirmación

function leer() {
  try { return JSON.parse(localStorage.getItem(CLAVE)) || [] } catch { return [] }
}
function guardar(lista) {
  localStorage.setItem(CLAVE, JSON.stringify(lista))
}
function leerUltimoId() {
  try { return sessionStorage.getItem(CLAVE_ULTIMO) } catch { return null }
}

export const useEmpresasStore = defineStore('empresas', {
  state: () => ({
    registros: leer(), // [{ id, empresa, responsable, creado }]
    ultimoId: leerUltimoId(),
    cargando: false,
  }),

  getters: {
    ultimo: (s) => s.registros.find((r) => r.id === s.ultimoId) ?? null,
    porId: (s) => (id) => s.registros.find((r) => r.id === id) ?? null,
  },

  actions: {
    /* datos: { empresa: { nombreComercial, razonSocial, ruc, sector, ciudad, sitioWeb, direccion },
                responsable: { nombre, cargo, correo, telefono }, clave } */
    async registrar({ empresa, responsable, clave }) {
      const auth = useAuthStore()
      this.cargando = true
      const previos = this.registros
      try {
        if (previos.some((r) => r.empresa.ruc === empresa.ruc)) {
          throw new Error('Ya hay una compañía registrada con ese RUC.')
        }
        const correo = responsable.correo.trim().toLowerCase()
        if (auth.correoExiste(correo)) throw new Error('Ya existe una cuenta con ese correo.')

        const registro = {
          id: nuevoId(),
          empresa: { ...empresa },
          responsable: { ...responsable, correo },
          creado: new Date().toISOString(),
        }

        this.registros = [...previos, registro]
        guardar(this.registros)

        try {
          await auth.crearCuenta({
            id: registro.id, correo, nombre: empresa.nombreComercial, rol: 'empresa', clave,
            perfil: { ruc: empresa.ruc, responsable: responsable.nombre },
          })
        } catch (e) { // no dejar la compañía sin cuenta
          this.registros = previos
          guardar(previos)
          throw e
        }

        this.ultimoId = registro.id
        try { sessionStorage.setItem(CLAVE_ULTIMO, registro.id) } catch { /* ignorar */ }
        return registro
      } finally {
        this.cargando = false
      }
    },

    limpiarUltimo() {
      this.ultimoId = null
      try { sessionStorage.removeItem(CLAVE_ULTIMO) } catch { /* ignorar */ }
    },
  },
})