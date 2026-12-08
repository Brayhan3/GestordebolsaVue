/* =============================================
   router/index.js
   Una ruta por vista + guard de autenticación.
   meta.requiresAuth → hay que haber iniciado sesión
   meta.rol          → 'candidato' o 'empresa'
   meta.layoutPropio → la vista trae su propio header/footer (landing)
   ============================================= */
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useEmpresasStore } from '@/stores/empresas'
import { useOfertasStore } from '@/stores/ofertas'
import { useSolicitudesStore } from '@/stores/solicitudes'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  /* Enlaces con #ancla bajan suave hasta la sección; el resto vuelve arriba */
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, behavior: 'smooth', top: 16 }
    return { top: 0 }
  },
  routes: [
    { path: '/', name: 'landing', component: () => import('@/views/LandingView.vue'), meta: { layoutPropio: true } },
    { path: '/tipo-usuario', name: 'tipo-usuario', component: () => import('@/views/TipoUsuarioView.vue') },
    { path: '/login', name: 'login', component: () => import('@/views/LoginView.vue') },
    { path: '/registro', name: 'registro', component: () => import('@/views/RegistroView.vue') },
    { path: '/ofertas', name: 'ofertas', component: () => import('@/views/IndexView.vue'), meta: { requiresAuth: true, rol: 'candidato' } },
    { path: '/ofertas/:id', name: 'oferta', component: () => import('@/views/OfertaView.vue'), meta: { requiresAuth: true, rol: 'candidato' } },
    { path: '/postulaciones', name: 'solicitudes', component: () => import('@/views/SolicitudesView.vue'), meta: { requiresAuth: true, rol: 'candidato' } },
    { path: '/perfil', name: 'perfil', component: () => import('@/views/PerfilView.vue'), meta: { requiresAuth: true, rol: 'candidato' } },
    { path: '/empresa/registro', name: 'empresa-registro', component: () => import('@/views/empresa/RegistroEmpresaView.vue') },
    {
      path: '/empresa/registro/confirmacion',
      name: 'empresa-registro-confirmacion',
      component: () => import('@/views/empresa/RegistroEmpresaConfirmacionView.vue'),
      /* Solo se llega aquí justo después de registrarse */
      beforeEnter: () => (useEmpresasStore().ultimo ? true : { name: 'empresa-registro' }),
    },
    { path: '/empresa', name: 'empresa-dashboard', component: () => import('@/views/empresa/DashboardView.vue'), meta: { requiresAuth: true, rol: 'empresa' } },
    { path: '/empresa/candidatos', name: 'empresa-candidatos', component: () => import('@/views/empresa/CandidatosView.vue'), meta: { requiresAuth: true, rol: 'empresa' } },
    { path: '/empresa/candidatos/:id', name: 'empresa-candidato', component: () => import('@/views/empresa/CandidatoDetalleView.vue'), meta: { requiresAuth: true, rol: 'empresa' } },
    { path: '/empresa/ofertas/nueva', name: 'empresa-oferta-nueva', component: () => import('@/views/empresa/CrearOfertaView.vue'), meta: { requiresAuth: true, rol: 'empresa' } },
    { path: '/empresa/ofertas/:id/editar', name: 'empresa-oferta-editar', component: () => import('@/views/empresa/EditarOfertaView.vue'), meta: { requiresAuth: true, rol: 'empresa' } },
    { path: '/empresa/perfil', name: 'empresa-perfil', component: () => import('@/views/empresa/PerfilEmpresaView.vue'), meta: { requiresAuth: true, rol: 'empresa' } },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/NotFoundView.vue') },
  ],
})

/* Guard global: protege rutas por sesión y por rol */
router.beforeEach(async (to) => {
  const auth = useAuthStore()

  if (to.meta.requiresAuth && !auth.estaAutenticado) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.meta.rol && auth.rol !== to.meta.rol) {
    /* Cada rol vuelve a su página de inicio */
    return auth.rol === 'empresa' ? { name: 'empresa-dashboard' } : { name: 'ofertas' }
  }

  /* Con sesión, las ofertas y las postulaciones se leen de Supabase una vez, antes de
     mostrar la vista. Si algo falla (sin red), se deja entrar y se reintenta en la
     próxima navegación. */
  const ofertas = useOfertasStore()
  const solicitudes = useSolicitudesStore()
  if (!auth.estaAutenticado) {
    ofertas.vaciar()
    solicitudes.vaciar()
  } else {
    const pendientes = []
    if (!ofertas.cargada) pendientes.push(ofertas.cargar())
    if (!solicitudes.cargada) pendientes.push(solicitudes.cargar())
    await Promise.allSettled(pendientes)
  }
})

export default router