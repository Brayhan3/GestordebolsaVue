<script setup>
/* =============================================
   RegistroEmpresaConfirmacionView — Aviso de registro completado
   Ruta: /empresa/registro/confirmacion  (solo tras registrarse; ver beforeEnter del router)
   La confirmación es solo visual: no se envía ningún correo.
   Legacy: public/legacy/html/solicitud_enviada.html
   ============================================= */
import { onBeforeUnmount } from 'vue'
import { useEmpresasStore } from '@/stores/empresas'

const empresas = useEmpresasStore()
const registro = empresas.ultimo // { empresa, responsable }

/* Al salir de la pantalla se olvida el registro reciente */
onBeforeUnmount(() => empresas.limpiarUltimo())

const pasos = [
  'Tus datos de compañía y de representante quedaron registrados.',
  'Inicia sesión con tu correo corporativo y la contraseña que creaste.',
  'Publica tus primeras ofertas y gestiona a los candidatos.',
]
</script>

<template>
  <div v-if="registro" class="main-content">
    <div style="width:100%; max-width:480px;">
      <div class="card" style="text-align:center;">
        <div class="icono-exito">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#1e8449" stroke-width="2.5"><path d="M20 6L9 17l-5-5" /></svg>
        </div>

        <h1 class="card-title" style="font-size:1.3rem;">Registro completado</h1>
        <p class="texto">
          Recibimos la información de <strong>{{ registro.empresa.nombreComercial }}</strong>.
          Tu cuenta de compañía ya está activa.
        </p>

        <div class="aviso exito activo" style="text-align:left; margin-bottom:1.25rem;">
          Confirmación registrada para <strong>{{ registro.responsable.correo }}</strong>.
          Ya puedes iniciar sesión con ese correo y tu contraseña.
          <small class="nota">Simulación: no se envía ningún correo real.</small>
        </div>

        <dl class="resumen">
          <div><dt>Razón social</dt><dd>{{ registro.empresa.razonSocial }}</dd></div>
          <div><dt>RUC</dt><dd>{{ registro.empresa.ruc }}</dd></div>
          <div><dt>Sector</dt><dd>{{ registro.empresa.sector }}</dd></div>
          <div><dt>Ciudad</dt><dd>{{ registro.empresa.ciudad }}</dd></div>
          <div><dt>Representante</dt><dd>{{ registro.responsable.nombre }} · {{ registro.responsable.cargo }}</dd></div>
        </dl>

        <div style="text-align:left; margin-bottom:1.75rem;">
          <p style="font-size:0.82rem; font-weight:600; margin-bottom:0.75rem;">¿Qué sigue?</p>
          <div class="pasos">
            <div v-for="(p, i) in pasos" :key="i" class="paso">
              <span class="paso-num">{{ i + 1 }}</span>
              <p>{{ p }}</p>
            </div>
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:0.75rem;">
          <RouterLink
            :to="{ name: 'login', query: { correo: registro.responsable.correo } }"
            class="btn btn-primary"
            style="justify-content:center;"
          >Ir al inicio de sesión</RouterLink>
          <RouterLink to="/" class="btn btn-secondary" style="justify-content:center;">Volver al inicio</RouterLink>
        </div>
      </div>

      <p class="ayuda mt-2">¿Necesitas ayuda? <a href="#">Contactar a soporte</a></p>
    </div>
  </div>
</template>

<style scoped>
.icono-exito {
  width: 64px; height: 64px; border-radius: 50%; background: #eafaf1;
  display: flex; align-items: center; justify-content: center; margin: 0 auto 1.25rem;
}
.texto { font-size: 0.88rem; color: var(--texto-suave); margin-bottom: 0.75rem; line-height: 1.6; }
.nota { display: block; margin-top: 0.35rem; opacity: 0.8; }

.resumen { text-align: left; margin: 0 0 1.5rem; border: 1px solid var(--borde); border-radius: var(--radio); }
.resumen > div { display: flex; justify-content: space-between; gap: 1rem; padding: 0.5rem 0.85rem; font-size: 0.83rem; }
.resumen > div + div { border-top: 1px solid var(--borde); }
.resumen dt { color: var(--texto-suave); flex-shrink: 0; }
.resumen dd { margin: 0; text-align: right; font-weight: 500; min-width: 0; overflow-wrap: anywhere; }

.pasos { display: flex; flex-direction: column; gap: 0.65rem; }
.paso { display: flex; gap: 0.75rem; align-items: flex-start; }
.paso p { margin: 0; font-size: 0.83rem; color: var(--texto-suave); line-height: 1.5; }
.paso-num {
  width: 22px; height: 22px; border-radius: 50%; background: var(--rojo); color: var(--blanco);
  font-size: 0.7rem; font-weight: 700; display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
</style>