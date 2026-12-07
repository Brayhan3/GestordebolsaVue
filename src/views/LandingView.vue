<script setup>
/* =============================================
   LandingView — página de inicio pública (landing page)
   Ruta: /
   Migrada desde public/legacy/html/landing.html

   Tiene su propio header y footer, por eso la ruta
   usa meta.layoutPropio y App.vue no pinta NavBar/SiteFooter.
   ============================================= */
import logo from '@/assets/img/LOGO-ULEAM-HORIZONTAL.png'
import imgHero from '@/assets/img/Landing_1.jpg'
import imgEmpresas from '@/assets/img/Landing_2.jpg'

/* Contenido repetitivo como datos → se pinta con v-for */
const beneficios = [
  { icono: '🔍', titulo: 'Oportunidades con contexto',
    texto: 'Busca por cargo, empresa o ubicación y revisa modalidad, jornada y sueldo aproximado.' },
  { icono: '📋', titulo: 'Decisiones mejor informadas',
    texto: 'Conoce qué se espera del puesto y qué herramientas y habilidades son relevantes.' },
  { icono: '📁', titulo: 'Tu búsqueda, organizada',
    texto: 'Reúne tu formación en el perfil y consulta el estado de tus postulaciones en un solo lugar.' },
]

const pasos = [
  { num: '01', titulo: 'Crea tu cuenta',
    texto: 'Regístrate e ingresa a la bolsa de empleo de la universidad.' },
  { num: '02', titulo: 'Completa tu perfil',
    texto: 'Añade tu formación, experiencia y habilidades para presentar tu trayectoria.' },
  { num: '03', titulo: 'Explora y postula',
    texto: 'Revisa los requisitos de cada oferta y sigue tus solicitudes desde tu cuenta.' },
]

const anio = new Date().getFullYear()
</script>

<template>
  <!-- HEADER -->
  <header class="site-header header-landing">
    <RouterLink to="/" class="logo">
      <img :src="logo" alt="ULEAM" style="width:150px;">
    </RouterLink>
    <nav>
      <a href="#ofertas">Buscar ofertas</a>
      <a href="#como-empezar">Cómo empezar</a>
    </nav>
    <div class="header-acciones">
      <RouterLink to="/login" class="btn-ingresar">Ingresar</RouterLink>
      <RouterLink to="/tipo-usuario" class="btn-crear">Crear cuenta</RouterLink>
    </div>
  </header>

  <main>
    <!-- ── HERO ── -->
    <section class="hero-landing">
      <div>
        <p class="landing-eyebrow">Bolsa de Empleo · ULEAM</p>
        <h1>Tu formación, tu próximo paso profesional.</h1>
        <p>
          Un espacio para conectar tu trayectoria universitaria con el mundo laboral.
          Explora ofertas, conoce sus requisitos y postula con información clara.
        </p>
        <div class="hero-acciones">
          <RouterLink to="/tipo-usuario" class="btn-crear btn-grande">Crear mi cuenta →</RouterLink>
          <RouterLink to="/login" class="btn-ingresar btn-grande">Ya tengo cuenta</RouterLink>
        </div>
        <p class="hero-nota">🎓 Para estudiantes y graduados de la ULEAM</p>
      </div>

      <div class="hero-img">
        <img :src="imgHero" alt="Candidata en entrevista">
        <div class="hero-img-caption">
          <strong>El siguiente capítulo comienza contigo</strong>
          Tu experiencia y tus conocimientos tienen un lugar.
        </div>
      </div>
    </section>

    <hr class="landing-divider">

    <!-- ── BENEFICIOS ── -->
    <section class="landing-seccion">
      <p class="landing-eyebrow">Un espacio para avanzar</p>
      <h2 class="landing-h2">Más claridad en cada paso de tu búsqueda</h2>
      <div class="beneficios-grid">
        <div v-for="b in beneficios" :key="b.titulo" class="beneficio-card">
          <div class="beneficio-icono">{{ b.icono }}</div>
          <h3>{{ b.titulo }}</h3>
          <p>{{ b.texto }}</p>
        </div>
      </div>
    </section>

    <hr class="landing-divider">

    <!-- ── PASOS ── -->
    <section id="como-empezar" class="landing-seccion">
      <p class="landing-eyebrow">Cómo empezar</p>
      <div class="pasos-encabezado">
        <h2 class="landing-h2" style="margin-bottom:0;">De tu perfil a una nueva oportunidad</h2>
        <span>Un recorrido sencillo, a tu ritmo.</span>
      </div>
      <div class="pasos-grid">
        <div v-for="p in pasos" :key="p.num" class="paso-card">
          <span class="paso-num">{{ p.num }}</span>
          <h3>{{ p.titulo }}</h3>
          <p>{{ p.texto }}</p>
        </div>
      </div>
    </section>

    <hr class="landing-divider">

    <!-- ── FORMACIÓN + PREVIEW OFERTA ── -->
    <section id="ofertas" class="landing-seccion">
      <p class="landing-eyebrow">De lo que sabes a lo que viene</p>
      <div class="formacion-layout">
        <div class="formacion-texto">
          <h2>Tu formación es el punto de partida</h2>
          <p>
            Añade tus estudios al perfil y contrástalos con los requisitos de cada oferta.
            Conocer las responsabilidades y los aprendizajes del puesto te ayuda a decidir dónde postular.
          </p>
          <div class="formacion-nota">
            ℹ La capacitación depende de cada oferta. Revísala en la empresa específica en el detalle del puesto.
          </div>
        </div>

        <!-- Ejemplo de cómo se ve una oferta detallada -->
        <div class="preview-oferta">
          <p class="preview-oferta-label">Detalle de oferta · Ejemplo</p>
          <h3>Coordinador/a de proyectos</h3>
          <div class="preview-bloque">
            <strong>Lo que se espera del trabajo</strong>
            <p>Coordinar proyectos, seguir el avance y comunicar resultados al equipo.</p>
          </div>
          <div class="preview-bloque">
            <strong>Qué hay que aprender</strong>
            <p>Metodologías ágiles, seguimiento de hitos y herramientas de gestión de proyectos.</p>
          </div>
          <div class="preview-capacitacion">
            Capacitación de la empresa: no especificada en esta oferta de ejemplo.
          </div>
        </div>
      </div>
    </section>

    <hr class="landing-divider">

    <!-- ── BLOQUE EMPRESAS ── -->
    <section style="padding: 3rem 2rem;">
      <div class="empresas-bloque">
        <div>
          <p class="landing-eyebrow">Para empresas</p>
          <h2>Acerca tus oportunidades al talento universitario</h2>
          <p>
            Presenta las necesidades de tu equipo y los requisitos de tus vacantes a la comunidad ULEAM.
            El vínculo entre universidad y trabajo empieza con información clara.
          </p>
          <RouterLink to="/empresa/registro" class="btn-crear btn-grande">Registrar mi empresa →</RouterLink>
        </div>
        <div class="empresas-img" style="overflow:hidden;">
          <img :src="imgEmpresas" alt="Reunión de empresa" style="width:100%;height:100%;object-fit:cover;">
        </div>
      </div>
    </section>
  </main>

  <!-- ── FOOTER ── -->
  <footer class="footer-landing">
    <div class="footer-landing-grid">
      <div>
        <img :src="logo" alt="ULEAM" style="width:120px; margin-bottom:0.5rem;">
      </div>
      <div>
        <div class="footer-landing-titulo">Bolsa de Empleo ULEAM</div>
        <p class="footer-landing-desc">Un punto de encuentro entre la formación universitaria y el mundo del trabajo.</p>
      </div>
      <nav class="footer-landing-nav">
        <a href="#ofertas">Buscar ofertas</a>
        <RouterLink to="/empresa/registro">Para empresas</RouterLink>
      </nav>
    </div>
    <div class="footer-landing-copy">
      <span>© {{ anio }} ULEAM · Universidad Laica Eloy Alfaro de Manabí</span>
      <div style="display:flex; gap:1.5rem;">
        <a href="#">Privacidad</a>
        <a href="#">Términos de uso</a>
      </div>
    </div>
  </footer>
</template>

<style scoped>
/* Estilos solo de esta vista (antes eran style="" sueltos en el HTML) */
.btn-grande {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.65rem 1.3rem;
  font-size: 0.92rem;
}

/* La imagen llena la tarjeta y el texto queda encima, abajo */
.hero-img img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.hero-img-caption { position: relative; }

.pasos-encabezado {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.pasos-encabezado span { font-size: 0.82rem; color: var(--texto-suave); }

/* El header de la landing en celular: ocultar los enlaces de ancla */
@media (max-width: 700px) {
  .header-landing nav { display: none; }
  .site-header { padding: 0 1rem; }
}
</style>
