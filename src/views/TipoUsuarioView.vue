<script setup>
/* =============================================
   TipoUsuarioView — Elegir tipo de cuenta
   Ruta: /tipo-usuario
   candidato → /registro   |   empresa → /empresa/registro
   Legacy: public/legacy/html/tipo_usuario.html
   ============================================= */
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const tipo = ref('candidato')

const opciones = [
  {
    valor: 'candidato',
    titulo: 'Candidato',
    texto: 'Busca oportunidades de empleo y postula a ofertas.',
    ruta: '/registro',
    icono: ['<circle cx="12" cy="8" r="4"/>', '<path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>'],
  },
  {
    valor: 'empresa',
    titulo: 'Empresa',
    texto: 'Publica ofertas de empleo y gestiona candidatos.',
    ruta: '/empresa/registro',
    icono: [
      '<rect x="2" y="7" width="20" height="15" rx="2"/>',
      '<path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>',
      '<line x1="12" y1="12" x2="12" y2="17"/>',
      '<line x1="9" y1="14" x2="15" y2="14"/>',
    ],
  },
]

function continuar() {
  router.push(opciones.find((o) => o.valor === tipo.value).ruta)
}
</script>

<template>
  <div class="main-content" style="flex-direction:column; gap:0.75rem;">
    <div style="width:100%; max-width:420px;">
      <div class="card">
        <p style="font-size:0.75rem; font-weight:600; letter-spacing:0.06em; text-transform:uppercase; color:var(--texto-suave); margin-bottom:0.5rem;">
          Registro · Tipo de cuenta
        </p>
        <h1 class="card-title" style="font-size:1.3rem; margin-bottom:0.4rem;">¿Cómo deseas registrarte?</h1>
        <p style="font-size:0.85rem; color:var(--texto-suave); margin-bottom:1.25rem;">
          Elige el tipo de cuenta para comenzar tu registro en la Bolsa de Empleo ULEAM.
        </p>

        <div
          v-for="o in opciones"
          :key="o.valor"
          class="tipo-opcion"
          :class="{ seleccionada: tipo === o.valor }"
          role="radio"
          tabindex="0"
          :aria-checked="tipo === o.valor"
          @click="tipo = o.valor"
          @keydown.enter.prevent="tipo = o.valor"
          @keydown.space.prevent="tipo = o.valor"
        >
          <svg class="tipo-opcion-icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" v-html="o.icono.join('')" />
          <div class="tipo-opcion-texto">
            <strong>{{ o.titulo }}</strong>
            <span>{{ o.texto }}</span>
          </div>
          <div class="tipo-radio" :class="{ activo: tipo === o.valor }"></div>
        </div>

        <div style="display:flex; justify-content:flex-end; margin-top:1rem;">
          <button class="btn-continuar-tipo" @click="continuar">Continuar →</button>
        </div>

        <RouterLink to="/login" class="link-volver">← Volver a iniciar sesión</RouterLink>
      </div>

      <p class="ayuda mt-2">¿Necesitas ayuda? <a href="#">Contactar a soporte</a></p>
    </div>
  </div>
</template>