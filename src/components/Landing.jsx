import React from 'react'

// ============================================================
// LANDING · puerta de entrada de PatitasCV
// Vista pública (sin sesión): presenta el producto en segundos y
// ofrece dos caminos claros — crear cuenta / entrar, o mirar la
// vitrina de muestra en solo lectura.
// Sin imágenes ni librerías extra: todo CSS + emojis (bundle liviano).
// ============================================================

const FEATURES = [
  {
    emoji: '🆔',
    titulo: 'Credencial + DNI de mascota',
    texto: 'Credencial felina, canina o de lo que sea, con frente y dorso listos para imprimir y plastificar.'
  },
  {
    emoji: '🎭',
    titulo: 'Lo que realmente hace',
    texto: 'Un resumen con cariño y algo de verdad: horas de siesta, mañas y el sueldo que exige en latitas.'
  },
  {
    emoji: '⚔️',
    titulo: 'Batalla de Patitas',
    texto: 'Duelos absurdos (más siesta, más facha, más tragón) con veredicto y tarjeta para compartir.'
  },
  {
    emoji: '🏆',
    titulo: 'Empleado del Mes',
    texto: 'Diploma mensual para la mascota que más se esforzó en no hacer nada.'
  },
  {
    emoji: '💞',
    titulo: 'Modo Pareja / Familia',
    texto: 'Si son dos, la credencial se arma en dupla y la tarjeta sale con los dos nombres.'
  },
  {
    emoji: '🎁',
    titulo: 'Regalo y comunidad',
    texto: 'Regalá una credencial con dedicatoria, o pasá por el Muro y el Match Felino.'
  }
]

const PASOS = [
  { n: 1, emoji: '🐾', titulo: 'Elegí la mascota', texto: 'Gato, perro, ave, conejo u otra. Nombre, edad y ciudad.' },
  { n: 2, emoji: '🎲', titulo: 'Completá o sorprendete', texto: 'Cargá los datos con calma… o tocá “Sorprendeme” y listo.' },
  { n: 3, emoji: '📥', titulo: 'Descargá y compartí', texto: 'PDF A4, PNG, DNI y tarjetas divertidas. Todo desde el navegador.' }
]

function Landing({ onEntrar, onVitrina, onAliados }) {
  return (
    <main className="landing" aria-label="Presentación de PatitasCV">
      <section className="landing__hero">
        <div className="landing__badge">🐾 Credenciales para mascotas</div>

        <h1 className="landing__title">
          Tu mascota ya tiene<br />
          su <span className="landing__title-accent">credencial</span>
        </h1>

        <p className="landing__lead">
          Armá la credencial y el DNI de tu gato, perro, loro o conejo: piezas divertidas
          para compartir, imprimir y demostrar quién manda en casa.
        </p>

        <div className="landing__actions">
          <button type="button" className="btn btn-primary landing__cta" onClick={onEntrar}>
            ✨ Crear mi credencial
          </button>
          <button type="button" className="btn btn-secondary landing__cta" onClick={onVitrina}>
            👀 Ver la vitrina de muestra
          </button>
        </div>

        <p className="landing__note">
          La vitrina es solo lectura: podés mirar, probar fondos y salir cuando quieras.
        </p>

        <div className="landing__emblem" aria-hidden="true">
          <span className="landing__emblem-cat">😼</span>
          <span className="landing__emblem-tag">Jacinto · gato fundador</span>
        </div>
      </section>

      <section className="landing__features" aria-label="Qué podés hacer">
        <h2 className="landing__h2">Todo en un mismo lugar</h2>
        <div className="landing__grid">
          {FEATURES.map((f) => (
            <article className="landing__card" key={f.titulo}>
              <span className="landing__card-emoji" aria-hidden="true">{f.emoji}</span>
              <h3 className="landing__card-title">{f.titulo}</h3>
              <p className="landing__card-text">{f.texto}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="landing__pasos" aria-label="Cómo funciona">
        <h2 className="landing__h2">En tres pasos</h2>
        <ol className="landing__steps">
          {PASOS.map((p) => (
            <li className="landing__step" key={p.n}>
              <span className="landing__step-n" aria-hidden="true">{p.n}</span>
              <span className="landing__step-emoji" aria-hidden="true">{p.emoji}</span>
              <div>
                <h3 className="landing__step-title">{p.titulo}</h3>
                <p className="landing__step-text">{p.texto}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="landing__aliados" aria-label="Aliados y beneficios">
        <div className="landing__aliados-body">
          <h2 className="landing__aliados-title">🎟️ Beneficios de comercios locales</h2>
          <p className="landing__aliados-text">
            Veterinarias, peluquerías, paseadores y pet shops suman cupones para la comunidad.
            Si tenés un negocio del sector, podés postularte y aparecer cuando aprobemos tu alianza.
          </p>
        </div>
        <button type="button" className="btn btn-secondary landing__aliados-btn" onClick={onAliados}>
          🤝 Sumar mi negocio
        </button>
      </section>

      <section className="landing__final" aria-label="Empezá ahora">
        <h2 className="landing__final-title">¿Y la credencial de tu mascota?</h2>
        <p className="landing__final-text">Son dos minutos y queda mejor de lo que esperás.</p>
        <div className="landing__actions">
          <button type="button" className="btn btn-primary landing__cta" onClick={onEntrar}>
            Empezar gratis
          </button>
          <button type="button" className="btn btn-secondary landing__cta" onClick={onVitrina}>
            Mirar primero
          </button>
        </div>
      </section>

      <footer className="landing__foot">
        <p className="landing__foot-brand">🐾 PatitasCV — Credenciales para mascotas</p>
        <p className="landing__foot-sign">
          creado por{' '}
          <a
            href="https://www.instagram.com/jacinto.cards"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-ig-link"
          >
            <strong>@Jacinto.Cards</strong>
          </a>
        </p>
      </footer>
    </main>
  )
}

export default Landing
