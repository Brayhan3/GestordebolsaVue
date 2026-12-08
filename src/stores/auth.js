/* =============================================
   stores/auth.js — sesión y usuario actual
   Roles: 'candidato' | 'empresa'  (los que usa router/index.js)
   Ahora: login contra CUENTAS_PRUEBA (sin backend).
   Siguiente paso: reemplazar el bloque "TODO Supabase" dentro de login().
   ============================================= */
import { defineStore } from 'pinia'
import { supabase } from '@/lib/supabase'
import { guardarArchivo, eliminarArchivosDeUsuario, nuevoId } from '@/lib/archivosDB'

const CLAVE = 'uleam_sesion_demo'
const CLAVE_CUENTAS = 'uleam_cuentas_registradas' // candidatos creados desde /registro (solo demo)

/* Cuentas de prueba — las mismas de credenciales.txt */
const CUENTAS_PRUEBA = [
  { id: 'demo-candidato', nombre: 'Brayhan Torres',       correo: 'candidato@uleam.edu.ec', clave: 'Candidato123', rol: 'candidato' },
  { id: 'demo-empresa',   nombre: 'Consultora Horizonte', correo: 'empresa@horizonte.com',  clave: 'Empresa123',   rol: 'empresa' },
]

function leerSesion() {
  try { return JSON.parse(localStorage.getItem(CLAVE)) } catch { return null }
}

function leerCuentas() {
  try { return JSON.parse(localStorage.getItem(CLAVE_CUENTAS)) || [] } catch { return [] }
}

/* Hash SHA-256 para no guardar la contraseña en claro (Supabase Auth lo reemplaza) */
async function hashClave(clave) {
  if (!globalThis.crypto?.subtle) return clave
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(clave))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    usuario: leerSesion(), // { id, nombre, correo, rol }
    cargando: false,
    error: null,
  }),

  getters: {
    estaAutenticado: (s) => !!s.usuario,
    rol: (s) => s.usuario?.rol ?? null,
    /* Página de inicio según el rol */
    rutaInicio: (s) => (s.usuario?.rol === 'empresa' ? '/empresa' : '/ofertas'),
  },

  actions: {
    guardarSesion(usuario) {
      this.usuario = usuario
      try { localStorage.setItem(CLAVE, JSON.stringify(usuario)) } catch { /* ignorar */ }
    },
    
    /* Devuelve el usuario si entra; lanza Error con mensaje legible si falla */
    async login(correo, clave) {
      this.cargando = true
      this.error = null
      try {
        /* TODO Supabase:
           const { data, error } = await supabase.auth.signInWithPassword({ email: correo, password: clave })
           if (error) throw new Error('Correo o contraseña incorrectos.')
           → leer el rol de la tabla perfiles y armar { id, nombre, correo, rol } */
        const mail = String(correo).trim().toLowerCase()
        let cuenta = CUENTAS_PRUEBA.find((c) => c.correo === mail && c.clave === clave)
        if (!cuenta) {
          const h = await hashClave(clave)
          cuenta = leerCuentas().find((c) => c.correo === mail && c.claveHash === h)
        }
        if (!cuenta) throw new Error('Correo o contraseña incorrectos.')

        const usuario = { id: cuenta.id, nombre: cuenta.nombre, correo: cuenta.correo, rol: cuenta.rol }
        this.guardarSesion(usuario)
        return usuario
      } catch (e) {
        this.error = e.message
        throw e
      } finally {
        this.cargando = false
      }
    },

    /* Registra un candidato: guarda sus archivos (IndexedDB) y su cuenta, y abre sesión.
       datos: { nombre, correo, clave, telefono, direccion, ciudad, cedula,
                formacion: { pregrado, maestria, certificado }  → textos
                archivos:  { cv, pregrado, maestria, certificado } → File[] }
       TODO Supabase: supabase.auth.signUp(...) + insert en perfiles + Storage para los archivos */
    async registrar(datos) {
      this.cargando = true
      this.error = null
      const id = nuevoId()
      try {
        const correo = datos.correo.trim().toLowerCase()
        const existe = CUENTAS_PRUEBA.some((c) => c.correo === correo) || leerCuentas().some((c) => c.correo === correo)
        if (existe) throw new Error('Ya existe una cuenta con ese correo.')

        for (const [categoria, lista] of Object.entries(datos.archivos ?? {})) {
          for (const archivo of lista) await guardarArchivo(id, categoria, archivo)
        }

        const cuenta = {
          id, correo, nombre: datos.nombre, rol: 'candidato',
          claveHash: await hashClave(datos.clave),
          perfil: {
            telefono: datos.telefono, direccion: datos.direccion,
            ciudad: datos.ciudad, cedula: datos.cedula, formacion: datos.formacion,
          },
          creado: new Date().toISOString(),
        }
        localStorage.setItem(CLAVE_CUENTAS, JSON.stringify([...leerCuentas(), cuenta]))

        const usuario = { id, nombre: cuenta.nombre, correo, rol: 'candidato' }
        this.guardarSesion(usuario)
        return usuario
      } catch (e) {
        await eliminarArchivosDeUsuario(id).catch(() => {}) // no dejar archivos huérfanos
        this.error = e.name === 'QuotaExceededError'
          ? 'No hay espacio suficiente en el navegador para guardar los archivos.'
          : e.message
        throw new Error(this.error)
      } finally {
        this.cargando = false
      }
    },

    /* ¿Ya existe una cuenta (de prueba o registrada) con este correo? */
    correoExiste(correo) {
      const mail = String(correo).trim().toLowerCase()
      return CUENTAS_PRUEBA.some((c) => c.correo === mail) || leerCuentas().some((c) => c.correo === mail)
    },

    /* Crea credenciales de acceso sin abrir sesión (la usa stores/empresas.js).
       TODO Supabase: supabase.auth.signUp({ email, password }) */
    async crearCuenta({ id, correo, nombre, rol, clave, perfil = {} }) {
      const mail = String(correo).trim().toLowerCase()
      if (this.correoExiste(mail)) throw new Error('Ya existe una cuenta con ese correo.')
      const cuenta = {
        id, correo: mail, nombre, rol, perfil,
        claveHash: await hashClave(clave),
        creado: new Date().toISOString(),
      }
      localStorage.setItem(CLAVE_CUENTAS, JSON.stringify([...leerCuentas(), cuenta]))
      return cuenta
    },

    async logout() {
      if (supabase) await supabase.auth.signOut()
      this.usuario = null
      try { localStorage.removeItem(CLAVE) } catch { /* ignorar */ }
    },
  },
})