<template>
  <section class="no-encontrada">
    <p class="eyebrow">Error 404</p>
    <h1 class="page-title">Página no encontrada</h1>
    <p><RouterLink to="/">Volver al inicio</RouterLink></p>
  </section>
</template>

<style scoped>
.no-encontrada {
  max-width: 760px; margin: 3rem auto; padding: 2rem;
  background: var(--blanco); border: 1px solid var(--borde); border-radius: var(--radio);
}
.no-encontrada p { color: var(--texto-suave); font-size: 0.92rem; line-height: 1.6; }
</style>