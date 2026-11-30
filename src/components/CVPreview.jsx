import React, { useState, useRef, useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
// Las librerías de captura/PDF son pesadas (≈1 MB): se cargan sólo al exportar,
// así el bundle inicial queda liviano y la app abre rápido.
let html2canvasCache = null
let jsPDFCache = null

async function cargarHtml2Canvas() {
  if (!html2canvasCache) {
    const mod = await import('html2canvas')
    html2canvasCache = mod.default || mod
  }
  return html2canvasCache
}

async function cargarJsPDF() {
  if (!jsPDFCache) {
    const mod = await import('jspdf')
    jsPDFCache = mod.jsPDF || mod.default || mod
  }
  return jsPDFCache
}
import { professionCombos, schedules, getSpeciesData, speciesSpecialtyWord, limpiarRasgo } from '../data/catOptions.js'
import { PALETTES } from '../data/themes.js'
import { crearPublicacion, uploadCatPhoto, isTestUserId, fetchBeneficiosActivos } from '../lib/supabaseClient.js'
import { getSponsor, SPONSOR_SLOTS, sponsorExample, getApprovedPartners } from '../data/sponsors.js'

// ------------------------------------------------------------
// <SponsorSlot /> · espacio para patrocinadores
// Desactivado por defecto: si `sponsorsConfig.enabled` es false
// devuelve `null` y no altera en absoluto el layout ni la captura
// de html2canvas. Para activarlo, edita src/data/sponsors.js.
// ------------------------------------------------------------
function SponsorSlot({ slot, variant = 'inline' }) {
  const sponsor = getSponsor(slot)
  if (!sponsor) return null

  return (
    <a
      className={`sponsor-slot sponsor-slot--${variant}`}
      href={sponsor.url}
      target="_blank"
      rel="noopener noreferrer sponsored"
      aria-label={`Patrocinador: ${sponsor.name}`}
      style={sponsor.accent ? { borderColor: sponsor.accent } : undefined}
    >
      <span className="sponsor-slot__emoji" aria-hidden="true">{sponsor.emoji || '🐾'}</span>
      <span className="sponsor-slot__text">
        <strong>{sponsor.name}</strong>
        {sponsor.tagline && <small>{sponsor.tagline}</small>}
        {sponsor.coupon && <em className="sponsor-slot__coupon">Cupón: {sponsor.coupon}</em>}
      </span>
      <span className="sponsor-slot__badge">Patrocinado</span>
    </a>
  )
}

// ------------------------------------------------------------
// Portal: los modales deben vivir en <body> para que ningún
// contenedor con backdrop-filter/transform los confine
// (position: fixed deja de ser relativo al viewport).
// Resguardo: si no hay document.body (SSR/tests), renderiza inline.
// ------------------------------------------------------------
function Portal({ children }) {
  if (typeof document === 'undefined' || !document.body) return children
  return createPortal(children, document.body)
}

// ============================================================
// PACK IMPRESO Y ENVÍO · simulador de pedido
// Precios de referencia en ARS. No hay pasarela de pago:
// el pedido se cierra por WhatsApp.
// ============================================================
const PACKS_IMPRESOS = [
  {
    id: 'digital',
    emoji: '📄',
    nombre: 'Solo digital',
    detalle: 'PDF A4 + credencial PNG listos para imprimir en casa',
    precio: 0
  },
  {
    id: 'dni',
    emoji: '🪪',
    nombre: 'DNI plastificado',
    detalle: 'DNI de mascota frente y dorso, impreso y plastificado',
    precio: 4500
  },
  {
    id: 'pack',
    emoji: '🎁',
    nombre: 'Pack completo',
    detalle: 'DNI plastificado + lámina A4 de la credencial',
    precio: 7900
  }
]

const ZONAS_ENVIO = [
  { id: 'retiro', emoji: '📍', nombre: 'Retiro en Alta Gracia', detalle: 'Coordinamos día y horario', precio: 0 },
  { id: 'cordoba', emoji: '🚚', nombre: 'Envío Córdoba', detalle: '2 a 4 días hábiles', precio: 1800 },
  { id: 'pais', emoji: '📦', nombre: 'Resto del país', detalle: '3 a 7 días hábiles', precio: 2900 }
]

const formatearPrecio = (valor) => (
  !valor || valor <= 0 ? 'Gratis' : `$${Number(valor).toLocaleString('es-AR')}`
)

function construirResumenPedido(pack, zona, formData) {
  const diseno = pack.precio
  const envio = zona.precio
  const total = diseno + envio

  return [
    '🖨️ Pedido PatitasCV',
    `Mascota: ${formData?.name || 'sin nombre'}`,
    '',
    `Pack: ${pack.nombre} — ${formatearPrecio(diseno)}`,
    `Envío: ${zona.nombre} — ${formatearPrecio(envio)}`,
    '—'.repeat(18),
    `Total estimado: ${formatearPrecio(total)}`,
    '',
    'Diseño incluido en todos los packs.',
    'Sin pasarela de pago: confirmamos por WhatsApp.',
    '',
    'creado por @Jacinto.Cards'
  ].join('\n')
}

// ============================================================
// LO QUE REALMENTE HACE · roast tierno por especie
// ============================================================
const REALIDAD_BANCOS = {
  gato: {
    titulares: [
      'Pequeño tigre con agenda de CEO',
      'Experto en ronronear a tiempo completo',
      'Especialista certificado en caos doméstico',
      'Vida interior: sofá y misterio',
      'Trabajador independiente del sofá'
    ],
    profesion: [
      (p) => `Dice ser ${p}. En la práctica, eso significa dormir cerca de la impresora.`,
      (p) => `Su cargo de ${p} lo ejerce con entrega total… desde arriba del teclado.`,
      (p) => `De ${p} tiene el título; de puntualidad, nada.`
    ],
    siesta: [
      (h) => `Duerme ${h} h por día y lo llama “carga creativa”.`,
      (h) => `Con ${h} h de siesta, su productividad es un concepto abstracto.`,
      (h) => `${h} h de sueño: récord mundial de no hacer nada con estilo.`
    ],
    comida: [
      (c) => `Se declara fan de ${c}; el resto de la cocina es decorativa.`,
      (c) => `Su relación con ${c} es más estable que cualquiera de sus horarios.`,
      (c) => `Por ${c} firma cualquier contrato, incluso uno de trabajo.`
    ],
    horario: [
      (h) => `Trabaja ${h}: justo el horario en que no molesta.`,
      (h) => `Su jornada ${h} consiste en mirar la pared con determinación.`,
      (h) => `En el turno ${h} atiende… siestas de clientes importantes.`
    ],
    caza: [
      (n) => `${n}: persigue el láser con más entusiasmo que responsabilidad.`,
      (n) => `Nivel ${n} en cacería. Las presas son de peluche, pero la actitud es real.`,
      (n) => `Certificado ${n} en acecho de hojas que se mueven solas.`
    ],
    sueldo: [
      (s) => `Pide ${s} y paga con miradas de desprecio premium.`,
      (s) => `Su pretensión de ${s} incluye buffet de croquetas y masajes.`,
      (s) => `Cobra ${s} por hora de siesta. No negocia.`
    ],
    genericas: [
      'Su currículum cabe en una servilleta y aun así da miedo.',
      'Se postula a todo, sobre todo a ocupar tu almohada.',
      'No tiene referencias: sus exhumanos nunca se van del todo.'
    ]
  },
  perro: {
    titulares: [
      'Gerente de entusiasmo sin límites',
      'Profesional certificado en mover la cola',
      'Experto en saludos con ataques de cariño',
      'El alma de la fiesta con cuatro patas'
    ],
    profesion: [
      (p) => `Dice ser ${p}; en realidad su especialidad es saludar como si volvieras de la guerra.`,
      (p) => `De ${p} tiene el cargo; de modales, la mitad.`,
      (p) => `Su práctica de ${p} incluye supervisar cada bolsa del supermercado.`
    ],
    siesta: [
      (h) => `Duerme ${h} h, pero se despierta al oír una bolsa de snacks a tres cuadras.`,
      (h) => `Con ${h} h de siesta, recarga energía para ladrarle a la moto.`,
      (h) => `${h} h de sueño y aún le quedan ganas de persecución.`
    ],
    comida: [
      (c) => `Se declara fan de ${c}; el resto de la cocina es un ensayo.`,
      (c) => `Por ${c} se sienta, da la pata y hasta firma el contrato.`,
      (c) => `Su amor por ${c} es el único dato no negociable de su CV.`
    ],
    horario: [
      (h) => `Trabaja ${h}: el resto del día lo dedica a paseos estratégicos.`,
      (h) => `Su jornada ${h} es pura emoción: paseo, siesta y vuelta al paseo.`,
      (h) => `En el turno ${h} atiende visitas con lengüetazos incluidos.`
    ],
    caza: [
      (n) => `${n}: persigue la pelota con compromiso de atleta olímpico.`,
      (n) => `Nivel ${n} en olfato: detecta tu sándwich a cien metros.`,
      (n) => `Certificado ${n} en excavar el jardín ajeno.`
    ],
    sueldo: [
      (s) => `Pide ${s} por hora de compañía. Y es barato.`,
      (s) => `Su pretensión de ${s} incluye paseo diario y dos mimos.`,
      (s) => `Cobra ${s} en snacks. No acepta transferencias.`
    ],
    genericas: [
      'Su currículum es impecable, aunque huele a parque.',
      'Se postula a todo y celebra cualquier entrevista moviendo la cola.',
      'Referencias: todo el barrio. Penalidades: ninguna.'
    ]
  },
  ave: {
    titulares: [
      'Cantante con agenda de gira mundial',
      'Especialista en despertar vecindarios',
      'Artista independiente de altura'
    ],
    profesion: [
      (p) => `Dice ser ${p}; su verdadera pasión es el micrófono improvisado de las 6 a.m.`,
      (p) => `De ${p} tiene el título; de volumen, de sobra.`,
      (p) => `Su práctica de ${p} incluye silbidos a la vecina.`
    ],
    siesta: [
      (h) => `Duerme ${h} h y aún así canta antes que tu alarma.`,
      (h) => `Con ${h} h de siesta, su concierto matinal está garantizado.`,
      (h) => `${h} h de sueño: su único horario respetable.`
    ],
    comida: [
      (c) => `Se declara fan de ${c}; lo demás lo tira al piso.`,
      (c) => `Su relación con ${c} es de tira y afloja: siempre gana.`,
      (c) => `Por ${c} silba tres canciones seguidas.`
    ],
    horario: [
      (h) => `Trabaja ${h}: el resto del día lo usa para afinar.`,
      (h) => `Su jornada ${h} es concierto privado para la familia.`,
      (h) => `En el turno ${h} atiende gritando. Es su forma de saludar.`
    ],
    caza: [
      (n) => `${n}: caza migas del mantel con puntería militar.`,
      (n) => `Nivel ${n} en talento: da órdenes a los humanos y le obedecen.`,
      (n) => `Certificado ${n} en escapar del hombro hacia la cortina.`
    ],
    sueldo: [
      (s) => `Pide ${s} y paga con trinos. Se acepta aunque no quieras.`,
      (s) => `Su pretensión de ${s} incluye jabón de baño propio.`,
      (s) => `Cobra ${s} en semillas. No da vueltos.`
    ],
    genericas: [
      'Su currículum tiene plumas y se nota.',
      'Se postula a todo lo que brille; el brillo es mutuo.',
      'Referencias: el espejo del living.'
    ]
  },
  otro: {
    titulares: [
      'Pequeño gigante de la madriguera',
      'Profesional del rebote y la siesta',
      'Especialista en roer cuerdas y agendas'
    ],
    profesion: [
      (p) => `Dice ser ${p}; en realidad, su fuerte es roer todo lo importante.`,
      (p) => `De ${p} tiene el título; de modales, ni el prospecto.`,
      (p) => `Su práctica de ${p} incluye excursiones de medianoche.`
    ],
    siesta: [
      (h) => `Duerme ${h} h al día y aun así parece ofendida.`,
      (h) => `Con ${h} h de siesta, su agenda está completa.`,
      (h) => `${h} h de sueño y cero culpa. Enseñen eso.`
    ],
    comida: [
      (c) => `Se declara fan de ${c}; el resto es relleno.`,
      (c) => `Su relación con ${c} es su único compromiso estable.`,
      (c) => `Por ${c} mueve los bigotes y acepta disculpas.`
    ],
    horario: [
      (h) => `Trabaja ${h}: el resto lo dedica a reordenar su heno.`,
      (h) => `Su jornada ${h} es pura exploración de living.`,
      (h) => `En el turno ${h} atiende mimos de alto rendimiento.`
    ],
    caza: [
      (n) => `${n}: cava túneles que nadie le pidió.`,
      (n) => `Nivel ${n} en olfato: huele la verdura desde la heladera.`,
      (n) => `Certificado ${n} en quedarse quieta como estatua.`
    ],
    sueldo: [
      (s) => `Pide ${s} y paga en mordiscos afectuosos.`,
      (s) => `Su pretensión de ${s} incluye heno premium.`,
      (s) => `Cobra ${s} en zanahorias. Negociable.`
    ],
    genericas: [
      'Su currículum es corto, pero muerde fuerte.',
      'Se postula a todo, sobre todo a tu atención.',
      'Referencias: quien le dio de comer la última vez.'
    ]
  }
}

function elegirDe(lista, semilla, sal = 0) {
  if (!Array.isArray(lista) || lista.length === 0) return ''
  const i = Math.abs(Math.floor(semilla + sal * 7)) % lista.length
  return lista[i]
}

function generarRealidad(formData, speciesData, semilla = 0) {
  const banco = REALIDAD_BANCOS[formData.species] || REALIDAD_BANCOS.otro
  const nombre = (formData.name || '').trim() || 'Tu mascota'
  const candidatas = []

  const profe = Array.isArray(formData.professional) && formData.professional[0]
  if (profe?.name) candidatas.push(elegirDe(banco.profesion, semilla, 1)(profe.name))
  if (formData.sleepHours) candidatas.push(elegirDe(banco.siesta, semilla, 2)(formData.sleepHours))
  if (formData.favoriteFood) candidatas.push(elegirDe(banco.comida, semilla, 3)(formData.favoriteFood))
  if (formData.schedule && formData.schedule !== 'flexible') {
    candidatas.push(elegirDe(banco.horario, semilla, 4)(formData.schedule))
  }
  if (formData.hunterLevel) candidatas.push(elegirDe(banco.caza, semilla, 5)(formData.hunterLevel))
  if (formData.desiredSalary) candidatas.push(elegirDe(banco.sueldo, semilla, 6)(formData.desiredSalary))

  // Relleno con frases genéricas para llegar siempre a 3
  for (const g of banco.genericas) candidatas.push(g)

  const frases = []
  const copia = [...candidatas]
  for (let i = 0; i < 3 && copia.length > 0; i += 1) {
    const idx = Math.abs(Math.floor(semilla + i * 3 + 1)) % copia.length
    frases.push(copia.splice(idx, 1)[0])
  }

  return {
    nombre,
    emoji: speciesData.emoji,
    titular: elegirDe(banco.titulares, semilla, 0),
    frases
  }
}

// ============================================================
// BATALLA DE PATITAS · duelo simpático entre dos mascotas
// ============================================================
function numeroSalario(valor) {
  const texto = String(valor || '')
  const miles = texto.match(/(\d+(?:[.,]\d+)?)\s*k/i)
  if (miles) return Math.round(parseFloat(miles[1].replace(',', '.')) * 1000)
  const simple = texto.match(/\d+/)
  return simple ? parseInt(simple[0], 10) : 0
}

function nivelCazadorNum(valor) {
  const v = String(valor || '').toLowerCase()
  if (v.includes('experto') || v.includes('maestro') || v.includes('élite') || v.includes('elite')) return 4
  if (v.includes('avanzado') || v.includes('alto')) return 3
  if (v.includes('intermedio') || v.includes('medio')) return 2
  if (v.includes('principiante') || v.includes('bajo') || v.includes('novato')) return 1
  return 0
}

const CATEGORIAS_BATALLA = [
  {
    id: 'siesta',
    label: 'Más siesta',
    emoji: '😴',
    unidad: 'h de sueño',
    score: (d) => Number(d.sleepHours) || 0
  },
  {
    id: 'facha',
    label: 'Más facha',
    emoji: '😎',
    unidad: 'pts de estilo',
    score: (d) =>
      (d.photoPreview || d.foto_url ? 25 : 0) +
      (Array.isArray(d.medals) ? d.medals.length : 0) * 6 +
      (d.furColor ? 10 : 0) +
      (d.background ? 5 : 0)
  },
  {
    id: 'tragon',
    label: 'Más tragón',
    emoji: '🍽️',
    unidad: 'apetito',
    score: (d) =>
      (d.favoriteFood ? 20 : 0) +
      (Array.isArray(d.gifts) ? d.gifts.length : 0) * 5 +
      Math.round(numeroSalario(d.desiredSalary) / 300)
  },
  {
    id: 'trabajo',
    label: 'Más trabajador',
    emoji: '💼',
    unidad: 'cargos',
    score: (d) =>
      (Array.isArray(d.professional) ? d.professional.length : 0) * 15 +
      (d.schedule && d.schedule !== 'flexible' ? 5 : 0) +
      (d.schedule === 'flexible' ? 0 : 0)
  },
  {
    id: 'cazador',
    label: 'Más cazador',
    emoji: '🎯',
    unidad: 'instinto',
    score: (d) =>
      nivelCazadorNum(d.hunterLevel) * 10 +
      (Array.isArray(d.gifts) && d.gifts.length > 1 ? 10 : 0)
  }
]

const RIVALES_MUESTRA = [
  {
    id: 'rival-michifuz',
    name: 'Michifuz el Imparable',
    emoji: '😼',
    data: {
      name: 'Michifuz el Imparable',
      species: 'gato',
      sleepHours: 22,
      favoriteFood: 'atún de lata',
      professional: [{ name: 'Guardia de la Nevera' }, { name: 'Observador de Ventanas' }],
      medals: [{}, {}, {}, {}],
      desiredSalary: '🐱 $9.9K',
      hunterLevel: 'Experto',
      furColor: '#4b4b4b',
      background: 'pastel-blue'
    }
  },
  {
    id: 'rival-croqueta',
    name: 'Doña Croqueta',
    emoji: '🐶',
    data: {
      name: 'Doña Croqueta',
      species: 'perro',
      sleepHours: 14,
      favoriteFood: 'asado del domingo',
      professional: [{ name: 'Relaciones Públicas' }, { name: 'Seguridad Perimetral' }, { name: 'Chef de Sobras' }],
      medals: [{}, {}, {}],
      desiredSalary: '🐶 $6.0K',
      hunterLevel: 'Avanzado',
      furColor: '#c98b4b',
      background: 'warm'
    }
  },
  {
    id: 'rival-kiwi',
    name: 'Kiwi el Cantor',
    emoji: '🦜',
    data: {
      name: 'Kiwi el Cantor',
      species: 'ave',
      sleepHours: 10,
      favoriteFood: 'semillas de girasol',
      professional: [{ name: 'Cantante Matinal' }],
      medals: [{}, {}],
      desiredSalary: '🐦 $3.2K',
      hunterLevel: 'Intermedio',
      furColor: '#7bd88f',
      background: 'mint'
    }
  }
]

const VEREDICTOS_BATALLA = {
  siesta: ['gana por paliza: se durmió antes del conteo', 'ronca con categoría olímpica'],
  facha: ['posa sin pedir permiso', 'tiene más prensa que una tapa de revista'],
  tragon: ['dejó el plato limpio y pidió el tuyo', 'convertiría una porción en tres'],
  trabajo: ['tiene agenda de ministro', 'acumula cargos como si fueran latitas'],
  cazador: ['acecha hasta las sombras', 'tiene instinto y certificado en la pata']
}

function construirBatalla(activa, rival, categoriaId) {
  const categoria = CATEGORIAS_BATALLA.find((c) => c.id === categoriaId) || CATEGORIAS_BATALLA[0]
  const scoreA = Math.max(0, Math.round(categoria.score(activa.data || {})))
  const scoreB = Math.max(0, Math.round(categoria.score(rival.data || {})))
  const total = Math.max(1, scoreA + scoreB)

  let ganador = 'empate'
  if (scoreA > scoreB) ganador = 'a'
  if (scoreB > scoreA) ganador = 'b'

  const nombreA = activa.name || 'Tu mascota'
  const nombreB = rival.name || 'Rival'

  let veredicto
  if (ganador === 'a') {
    veredicto = `${categoria.emoji} ${nombreA} ${elegirDe(VEREDICTOS_BATALLA[categoria.id] || ['gana'], scoreA + scoreB, 1)}. ${nombreB} pide revancha.`
  } else if (ganador === 'b') {
    veredicto = `${categoria.emoji} ${nombreB} ${elegirDe(VEREDICTOS_BATALLA[categoria.id] || ['gana'], scoreA + scoreB, 2)}. ${nombreA} exige jueces nuevos.`
  } else {
    veredicto = `${categoria.emoji} Empate técnico entre ${nombreA} y ${nombreB}: hoy ganan las dos (y el sofá).`
  }

  return {
    categoria,
    a: { nombre: nombreA, emoji: activa.emoji, score: scoreA, pct: Math.round((scoreA / total) * 100) },
    b: { nombre: nombreB, emoji: rival.emoji, score: scoreB, pct: Math.round((scoreB / total) * 100) },
    ganador,
    veredicto
  }
}

// ============================================================
// EMPLEADO DEL MES · distinción mensual y podio
// ============================================================
const MESES_ES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
]

function puntajeMascota(datos = {}) {
  let score = 0

  if (Array.isArray(datos.professional)) {
    score += datos.professional.reduce((acc, prof) => acc + (Number(prof?.level) || 1) * 10, 0)
  }
  if (Array.isArray(datos.medals)) {
    score += Math.min(40, datos.medals.length * 15)
  }
  if (datos.sleepHours) {
    score += Math.min(20, Math.round(Number(datos.sleepHours) / 2))
  }
  if (datos.favoriteFood) score += 5
  if (datos.photoPreview || datos.foto_url) score += 10
  if (datos.combo) score += 30

  return Math.round(score)
}

function distincionDelMes(score) {
  if (score >= 120) {
    return {
      rango: 'oro',
      titulo: 'Empleado del Mes',
      motivo: 'Se lleva la taza con su cara y el sofá de premio.'
    }
  }
  if (score >= 60) {
    return {
      rango: 'plata',
      titulo: 'Mención de honor',
      motivo: 'Casi se lleva la taza: la gerencia pide repetir el mes.'
    }
  }
  return {
    rango: 'bronce',
    titulo: 'Promesa del mes',
    motivo: 'La taza está en camino. Es cuestión de siestas.'
  }
}

function construirEmpleado(activa, otras, mes) {
  const todos = [activa, ...otras].map((pet) => ({
    ...pet,
    score: puntajeMascota(pet.data || {})
  }))

  const podio = [...todos].sort((a, b) => b.score - a.score).slice(0, 3)
  const propio = todos.find((p) => p.id === activa.id) || todos[0]
  const posicion = podio.findIndex((p) => p.id === activa.id)

  return {
    mes,
    podio,
    score: propio.score,
    posicion: posicion >= 0 ? posicion + 1 : null,
    ...distincionDelMes(propio.score)
  }
}

// ============================================================
// BENEFICIOS DE ALIADOS · cupones canjeables
// Usa las alianzas aprobadas de sponsors.js; si el sistema de
// patrocinios está apagado muestra la vitrina de muestra.
// ============================================================
const BENEFICIOS_MUESTRA = [
  { id: 'ben-vetpatitas', marca: 'VetPatitas', emoji: '🩺', rubro: 'Veterinaria', beneficio: 'Control anual sin cargo', codigo: 'PATITAS-VET' },
  { id: 'ben-spabigotes', marca: 'Spa Bigotes', emoji: '🛁', rubro: 'Peluquería', beneficio: 'Baño + cepillado 2x1', codigo: 'BIGOTE2X1' },
  { id: 'ben-paseoexpress', marca: 'Paseo Express', emoji: '🐕', rubro: 'Paseadores', beneficio: 'Primer paseo de prueba gratis', codigo: 'PASEO-GRATIS' }
]

// Emoji por rubro para los beneficios que vienen de la base
const EMOJI_POR_RUBRO = {
  veterinaria: '🩺',
  veterinario: '🩺',
  peluqueria: '✂️',
  peluquería: '✂️',
  paseador: '🦮',
  adiestrador: '🦮',
  'pet shop': '🛍️',
  petshop: '🛍️',
  alimento: '🍖',
  snacks: '🍖',
  otro: '🤝'
}

// Normaliza para comparar ciudades y nombres (sin acentos ni mayúsculas)
// Misión de la semana: rota de forma determinista según la semana del año
const MISIONES_SEMANA = [
  {
    id: 'pose-dramatica',
    emoji: '🎭',
    titulo: 'La pose más dramática',
    detalle: 'Sacale una foto a tu mascota en su momento más teatral: la que gana se lleva el trono de la diva del hogar.'
  },
  {
    id: 'rey-siesta',
    emoji: '😴',
    titulo: 'Rey / Reina de la siesta',
    detalle: 'Demostrá quién duerme más horas al día y en las posiciones más absurdas. Récord a batir: 22 h.'
  },
  {
    id: 'facha-finde',
    emoji: '😎',
    titulo: 'Facha de finde',
    detalle: 'Armá la credencial con el outfit más imbatible del fin de semana y compartila para ver quién tiene más facha.'
  },
  {
    id: 'mirada-mangazo',
    emoji: '👀',
    titulo: 'Mirada de mangazo',
    detalle: 'El pedido más convincente de snacks merece su credencial. Los ojos no se negocian.'
  },
  {
    id: 'cazador-semana',
    emoji: '🎯',
    titulo: 'Cazador de la semana',
    detalle: 'Contá cuántas presas imaginarias cazó tu mascota (medias, moscas y sombras incluidas).'
  }
]

function misionDeLaSemana(fecha = new Date()) {
  const inicio = new Date(fecha.getFullYear(), 0, 1)
  const diaDelAnio = Math.floor((fecha - inicio) / 86400000)
  const semana = Math.floor((diaDelAnio + inicio.getDay()) / 7) + 1
  return MISIONES_SEMANA[semana % MISIONES_SEMANA.length]
}
function normalizarTexto(valor) {
  return String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function capitalizar(texto) {
  const valor = String(texto || '').trim()
  if (!valor) return ''
  return valor.charAt(0).toUpperCase() + valor.slice(1)
}

function emojiDeRubro(rubro) {
  const clave = String(rubro || '').toLowerCase().trim()
  return EMOJI_POR_RUBRO[clave] || '🤝'
}

function BeneficiosAliados({ onNotify, onOpenPartnerRegister, readOnly = false, onLockedAction, ciudadMascota = '' }) {
  const [copiado, setCopiado] = useState('')
  const [beneficiosNube, setBeneficiosNube] = useState(null)
  const [cargandoBeneficios, setCargandoBeneficios] = useState(true)
  const [filtroCiudad, setFiltroCiudad] = useState('todas')
  const [refAliado, setRefAliado] = useState('')
  const [refCiudad, setRefCiudad] = useState('')
  const preseleccionHecha = useRef(false)

  // ── 1) Enlace de comercio aliado (?aliado= / ?ciudad=) ──────────────
  // Se guarda en sessionStorage para no perderlo al navegar dentro de la app.
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search)
      const aliado = (params.get('aliado') || '').trim()
      const ciudad = (params.get('ciudad') || '').trim()

      if (aliado) sessionStorage.setItem('patitascv_ref_aliado', aliado)
      if (ciudad) sessionStorage.setItem('patitascv_ref_ciudad', ciudad)

      setRefAliado(aliado || sessionStorage.getItem('patitascv_ref_aliado') || '')
      setRefCiudad(ciudad || sessionStorage.getItem('patitascv_ref_ciudad') || '')
    } catch {
      // Storage bloqueado (modo privado estricto): seguimos sin referido
    }
  }, [])

  // Beneficios activos desde Supabase (si la tabla está vacía o falla → null)
  useEffect(() => {
    let cancelado = false

    const cargar = async () => {
      let filas = []
      try {
        filas = await fetchBeneficiosActivos()
      } catch {
        filas = []
      }
      if (cancelado) return

      const validas = (Array.isArray(filas) ? filas : [])
        .filter((fila) => fila && fila.nombre && fila.codigo_cupon)
        .map((fila) => ({
          id: fila.id || fila.codigo_cupon,
          marca: fila.nombre,
          emoji: emojiDeRubro(fila.rubro),
          ciudad: (fila.ciudad || '').trim(),
          rubro: fila.ciudad ? `${capitalizar(fila.rubro)} · ${fila.ciudad}` : capitalizar(fila.rubro),
          beneficio: fila.titulo_promo || 'Beneficio exclusivo para la comunidad PatitasCV',
          codigo: fila.codigo_cupon
        }))

      setBeneficiosNube(validas.length > 0 ? validas : null)
      setCargandoBeneficios(false)
    }

    cargar()
    return () => { cancelado = true }
  }, [])

  const alianzas = (() => {
    // 1) Datos reales de Supabase
    if (beneficiosNube && beneficiosNube.length > 0) {
      return { reales: true, origen: 'nube', items: beneficiosNube }
    }

    try {
      const aprobadas = getApprovedPartners()
      if (aprobadas.length > 0) {
        return {
          reales: true,
          items: aprobadas.map((p) => ({
            id: p.id || p.nombre,
            marca: p.nombre,
            emoji: p.emoji || '🤝',
            ciudad: (p.ciudad || '').trim(),
            rubro: p.rubro,
            beneficio: p.beneficio || p.tagline || 'Beneficio exclusivo para la comunidad PatitasCV',
            codigo: p.cupon || p.coupon || 'PATITAS'
          }))
        }
      }
    } catch {
      // sponsors.js nunca debería lanzar: si pasa, seguimos con la muestra
    }

    const ejemplo = sponsorExample
    const conEjemplo = ejemplo?.coupon
      ? [{
          id: ejemplo.id,
          marca: ejemplo.name,
          emoji: ejemplo.emoji || '🐟',
          ciudad: (ejemplo.ciudad || '').trim(),
          rubro: 'Ejemplo de alianza',
          beneficio: ejemplo.tagline || 'Beneficio de bienvenida',
          codigo: ejemplo.coupon
        }]
      : []

    return { reales: false, items: [...conEjemplo, ...BENEFICIOS_MUESTRA] }
  })()

  const itemsBase = alianzas.items

  // Ciudades disponibles en los beneficios activos
  const ciudades = (() => {
    const vistas = new Map()
    itemsBase.forEach((item) => {
      const ciudad = (item.ciudad || '').trim()
      if (!ciudad) return
      const clave = normalizarTexto(ciudad)
      if (!vistas.has(clave)) vistas.set(clave, ciudad)
    })
    return Array.from(vistas.values()).sort((a, b) => a.localeCompare(b, 'es'))
  })()

  // Preselección: ciudad del enlace (?ciudad=) y, si no hay, la de la mascota
  useEffect(() => {
    if (preseleccionHecha.current) return
    if (ciudades.length === 0) return

    const candidatas = [normalizarTexto(refCiudad), normalizarTexto(ciudadMascota)].filter(Boolean)
    const elegida = ciudades.find((ciudad) => candidatas.includes(normalizarTexto(ciudad)))

    if (elegida) setFiltroCiudad(elegida)
    preseleccionHecha.current = true
  }, [ciudades, refCiudad, ciudadMascota])

  // Beneficio destacado del enlace de aliado (por id, cupón o nombre)
  const beneficioRef = (() => {
    if (!refAliado && !refCiudad) return null

    if (refAliado) {
      const buscado = normalizarTexto(refAliado)
      const porAliado = itemsBase.find((item) => {
        const id = normalizarTexto(item.id)
        const codigo = normalizarTexto(item.codigo)
        const marca = normalizarTexto(item.marca)
        return id === buscado || codigo === buscado || marca === buscado
          || (marca.length > 0 && (marca.includes(buscado) || buscado.includes(marca)))
      })
      if (porAliado) return porAliado
    }

    if (refCiudad) {
      const buscada = normalizarTexto(refCiudad)
      return itemsBase.find((item) => normalizarTexto(item.ciudad) === buscada) || null
    }

    return null
  })()

  const visibles = (filtroCiudad === 'todas'
    ? itemsBase
    : itemsBase.filter((item) => normalizarTexto(item.ciudad) === normalizarTexto(filtroCiudad))
  ).slice(0, 6)

  const avisar = (mensaje, tipo = 'info') => {
    if (typeof onNotify === 'function') onNotify(mensaje, tipo)
  }

  const copiarCodigo = async (item) => {
    if (readOnly) {
      if (typeof onLockedAction === 'function') onLockedAction('compartir')
      return
    }

    try {
      if (!navigator?.clipboard?.writeText) throw new Error('sin portapapeles')
      await navigator.clipboard.writeText(item.codigo)
      setCopiado(item.codigo)
      avisar(`📋 Código ${item.codigo} de ${item.marca} copiado.`, 'success')
      setTimeout(() => setCopiado(''), 2500)
    } catch {
      avisar(`⚠️ No se pudo copiar. El código es ${item.codigo}.`, 'warning')
    }
  }

  // Enlace público del comercio: reutiliza la URL actual con ?aliado= y ?ciudad=
  const enlacePromo = (item) => {
    try {
      const url = new URL(window.location.href)
      url.hash = ''
      const params = new URLSearchParams()
      if (item.id) params.set('aliado', String(item.id))
      if (item.ciudad) params.set('ciudad', item.ciudad)
      url.search = params.toString()
      return url.toString()
    } catch {
      return window.location.origin
    }
  }

  // Compartir promo: permitido también en la vitrina (es información pública del comercio)
  const compartirPromo = async (item) => {
    const enlace = enlacePromo(item)
    const mensaje = [
      `${item.marca} te invita a PatitasCV 🐾`,
      item.beneficio + (item.codigo ? ` (cupón ${item.codigo})` : ''),
      item.ciudad ? `📍 ${item.ciudad}` : '',
      enlace,
      '',
      'creado por @Jacinto.Cards'
    ].filter(Boolean).join('\n')

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: `Promo de ${item.marca}`, text: mensaje })
        avisar('✅ Promo compartida.', 'success')
        return
      } catch (error) {
        // Solo la cancelación explícita del usuario termina el flujo;
        // cualquier otro fallo (permisos, share sin soporte real) cae al portapapeles.
        if (error && error.name === 'AbortError') return
      }
    }

    try {
      if (!navigator?.clipboard?.writeText) throw new Error('sin portapapeles')
      await navigator.clipboard.writeText(mensaje)
      avisar('📋 Promo copiada. Pegala en WhatsApp o redes.', 'success')
    } catch {
      avisar('⚠️ No se pudo compartir la promo. Probá copiando el código.', 'warning')
    }
  }

  return (
    <section className="beneficios" aria-label="Beneficios de aliados" aria-busy={cargandoBeneficios}>
      <header className="beneficios__head">
        <h3 className="beneficios__title">🎟️ Beneficios de aliados</h3>
        <span className="beneficios__badge" aria-live="polite">
          {cargandoBeneficios
            ? 'Cargando…'
            : alianzas.reales
              ? 'Canjeables'
              : 'Muestra'}
        </span>
      </header>

      {/* Invitación de un comercio o de una ciudad (viene en el enlace) */}
      {beneficioRef && !cargandoBeneficios && (
        <aside className="beneficios__banner" aria-label="Invitación de aliado local">
          <span className="beneficios__banner-icon" aria-hidden="true">🏷️</span>
          <div className="beneficios__banner-body">
            <p className="beneficios__banner-kicker">Invitación de aliado local</p>
            <p className="beneficios__banner-title">
              <strong>{beneficioRef.marca}</strong> te espera en PatitasCV
            </p>
            <p className="beneficios__banner-text">{beneficioRef.beneficio}</p>
            <p className="beneficios__banner-code">
              Cupón <code>{beneficioRef.codigo}</code>
              {beneficioRef.ciudad ? ` · ${beneficioRef.ciudad}` : ''}
            </p>
          </div>
          <div className="beneficios__banner-actions">
            <button type="button" className="btn btn-primary" onClick={() => copiarCodigo(beneficioRef)}>
              {readOnly ? '🔒' : '🎟️'} Canjear
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => compartirPromo(beneficioRef)}>
              🔗 Compartir
            </button>
          </div>
        </aside>
      )}

      {/* Filtro por ciudad (solo si hay más de una) */}
      {ciudades.length > 1 && !cargandoBeneficios && (
        <div className="beneficios__filtros" role="group" aria-label="Filtrar beneficios por ciudad">
          <button
            type="button"
            className={`beneficios__chip${filtroCiudad === 'todas' ? ' is-active' : ''}`}
            aria-pressed={filtroCiudad === 'todas'}
            onClick={() => setFiltroCiudad('todas')}
          >
            Todas
          </button>
          {ciudades.map((ciudad) => (
            <button
              key={ciudad}
              type="button"
              className={`beneficios__chip${filtroCiudad === ciudad ? ' is-active' : ''}`}
              aria-pressed={filtroCiudad === ciudad}
              onClick={() => setFiltroCiudad(ciudad)}
            >
              {ciudad}
            </button>
          ))}
        </div>
      )}

      {cargandoBeneficios ? (
        <div className="beneficios__grid" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <article className="beneficio beneficio--skeleton" key={`sk-${i}`}>
              <span className="skeleton skeleton--avatar" />
              <div className="beneficio__body">
                <span className="skeleton skeleton--line" style={{ width: '62%' }} />
                <span className="skeleton skeleton--line skeleton--thin" style={{ width: '38%' }} />
                <span className="skeleton skeleton--line" style={{ width: '86%' }} />
              </div>
            </article>
          ))}
        </div>
      ) : (
      <div className="beneficios__grid">
        {visibles.length === 0 ? (
          <p className="beneficios__empty">
            Todavía no hay beneficios en {filtroCiudad}. Probá con “Todas”.
          </p>
        ) : visibles.map((item) => (
          <article className="beneficio" key={item.id}>
            <span className="beneficio__emoji" aria-hidden="true">{item.emoji}</span>
            <div className="beneficio__body">
              <p className="beneficio__marca">{item.marca}</p>
              <p className="beneficio__rubro">{item.rubro}</p>
              <p className="beneficio__texto">{item.beneficio}</p>
            </div>
            <div className="beneficio__acciones">
              <button
                type="button"
                className="beneficio__codigo"
                onClick={() => copiarCodigo(item)}
                aria-label={`Copiar código ${item.codigo} de ${item.marca}`}
              >
                <span className="beneficio__codigo-valor">{copiado === item.codigo ? '¡Copiado!' : item.codigo}</span>
                <span className="beneficio__codigo-icon" aria-hidden="true">{copiado === item.codigo ? '✓' : '⧉'}</span>
              </button>
              <button
                type="button"
                className="beneficio__share"
                onClick={() => compartirPromo(item)}
                aria-label={`Compartir promo de ${item.marca}`}
                title="Compartir promo"
              >
                🔗
              </button>
            </div>
          </article>
        ))}
      </div>
      )}
    </section>
  )
}
// ============================================================
// DNI DE MASCOTA · caras frente y dorso
// Solo colores planos (sin color-mix ni backdrop-filter) para
// que html2canvas y jsPDF capturen exactamente lo que se ve.
// ============================================================
function formatearFecha(iso) {
  if (!iso || typeof iso !== 'string') return '—'
  const partes = iso.split('-')
  if (partes.length !== 3) return iso
  const [a, m, d] = partes
  if (!a || !m || !d) return iso
  return `${d}/${m}/${a}`
}

function DniFace({ side = 'front', formData, speciesData, variante = '' }) {
  const esFrente = side === 'front'
  const foto = formData.photoPreview || formData.foto_url
  const registro = formData.registryId || 'PT-————-————'
  const cumple = formatearFecha(formData.birthDate)
  const edad = formData.age ? `${formData.age} años` : ''

  if (esFrente) {
    return (
      <article className={`dni-face dni-face--front ${variante}`.trim()} aria-label="Frente del DNI de mascota">
        <header className="dni-face__band">
          <span className="dni-face__brand">🐾 PATITASCV</span>
          <span className="dni-face__doctype">DNI DE MASCOTA</span>
        </header>

        <div className="dni-face__body">
          <div className="dni-face__photo">
            {foto ? (
              <img
                src={foto}
                alt=""
                crossOrigin="anonymous"
                style={{ objectPosition: '50% ' + String(Number(formData.photoPosition ?? 50)) + '%' }}
              />
            ) : (
              <span aria-hidden="true">{speciesData.emoji}</span>
            )}
          </div>

          <div className="dni-face__ident">
            <p className="dni-face__label">Nombre</p>
            <h3 className="dni-face__name">{formData.name || 'Sin nombre'}</h3>
            {formData.alias && <p className="dni-face__alias">{formData.alias}</p>}
            <p className="dni-face__species">
              {speciesData.label}
              {formData.breed ? ` · ${formData.breed}` : ''}
            </p>
          </div>
        </div>

        <dl className="dni-face__data">
          <div>
            <dt>Nº registro</dt>
            <dd>{registro}</dd>
          </div>
          <div>
            <dt>Nacimiento</dt>
            <dd>{cumple}</dd>
          </div>
          <div>
            <dt>Ubicación</dt>
            <dd>{formData.location || '—'} {formData.flag || ''}</dd>
          </div>
        </dl>

        <div className="dni-face__sign">
          <span className="dni-face__sign-line" aria-hidden="true" />
          <span className="dni-face__sign-label">firma del humano a cargo</span>
        </div>

        <footer className="dni-face__foot">
          <span>
            Credencial de {speciesData.label.toLowerCase()}
            {edad ? ` · ${edad}` : ''} · válida en todo el hogar
          </span>
          <span className="dni-face__foot-emoji" aria-hidden="true">🐾</span>
        </footer>
      </article>
    )
  }

  return (
    <article className={`dni-face dni-face--back ${variante}`.trim()} aria-label="Dorso del DNI de mascota">
      <header className="dni-face__band dni-face__band--back">
        <span className="dni-face__brand">🐾 PATITASCV</span>
        <span className="dni-face__doctype">DORSO · CONTACTO</span>
      </header>

      <div className="dni-face__back-body">
        <div className="dni-face__stamp" aria-hidden="true">
          <span className="dni-face__paw">🐾</span>
          <span className="dni-face__stamp-text">HUELLA</span>
          <span className="dni-face__stamp-id">{registro}</span>
        </div>

        <div className="dni-face__contacts">
          <p className="dni-face__label">Humano a cargo</p>
          <p className="dni-face__contact">{formData.guardian || '—'}</p>

          <p className="dni-face__label">Si me perdí, llamá a</p>
          <p className="dni-face__contact dni-face__contact--strong">
            {formData.emergencyContact || '—'}
          </p>
        </div>
      </div>

      <div className="dni-face__sponsor">
        <span className="dni-face__sponsor-title">EDICIÓN AUSPICIADA</span>
        <span className="dni-face__sponsor-text">espacio para marca patrocinadora</span>
      </div>

      <footer className="dni-face__foot dni-face__foot--sign">
        <span>creado por <strong>@Jacinto.Cards</strong></span>
      </footer>
    </article>
  )
}

function CVPreview({ formData, onDownload, onDownloadReady, showShareModal, setShowShareModal, previewImage, setPreviewImage, user, onNotify, onValidate, onOpenPartnerRegister, onActivarFamilia, readOnly = false, onLockedAction, pets = [], activePetId = null }) {
  // Candado de la vitrina: bloquea descarga / compartir / publicar
  const candado = (motivo) => {
    if (typeof onLockedAction === 'function') onLockedAction(motivo)
    return true
  }

  // Encuadre de la foto elegido por el usuario (50 = centro vertical).
  // Vive en el scope de CVPreview: se usa en la credencial, el PDF y la tarjeta.
  const fotoEncuadre = '50% ' + String(Number(formData?.photoPosition ?? 50)) + '%'

  // Rasgos propios: saneados, deduplicados y acotados (máx. 6) para no romper piezas
  const rasgosPropios = (Array.isArray(formData?.customTraits) ? formData.customTraits : [])
    .map((r) => limpiarRasgo(r))
    .filter((r) => r.length > 0)
    .filter((r, i, arr) => arr.findIndex((x) => x.toLowerCase() === r.toLowerCase()) === i)
    .slice(0, 6)
  // ¿El CV tiene todo lo obligatorio? (la validación vive en App y avisa por toast)
  const cvListo = () => (typeof onValidate === 'function' ? onValidate() : true)
  const cardRef = useRef(null)
  const pdfSheetRef = useRef(null)
  const shareCardRef = useRef(null)
  const dniPrintRef = useRef(null)
  const previewHostRef = useRef(null)
  const [previewReal, setPreviewReal] = useState(false)
  const [vistaPanel, setVistaPanel] = useState('card') // 'card' | 'dni' | 'realidad' | 'batalla'
  const [dniSide, setDniSide] = useState('front')  // 'front' | 'back'
  const realidadCardRef = useRef(null)
  const batallaCardRef = useRef(null)
  const empleadoCardRef = useRef(null)
  const familiaCardRef = useRef(null)
  const [semillaRealidad, setSemillaRealidad] = useState(0)
  const [catBatalla, setCatBatalla] = useState('siesta')
  const [rivalId, setRivalId] = useState('rival-michifuz')
  const [reto, setReto] = useState(null)

  // ── PWA: instalación sugerida después de exportar ──────────────────
  const [installEvent, setInstallEvent] = useState(null)
  const [installBanner, setInstallBanner] = useState(false)

  // Simulador de pack impreso + envío
  const [showPackModal, setShowPackModal] = useState(false)
  const [packId, setPackId] = useState('digital')
  const [zonaId, setZonaId] = useState('retiro')

  // Invitación / Embajador de Patitas (persistido en este dispositivo)
  const [esEmbajador, setEsEmbajador] = useState(false)
  const [invitacionCopiada, setInvitacionCopiada] = useState(false)

  const [shareText, setShareText] = useState('')
  const [showDonationCard, setShowDonationCard] = useState(false)
  const [isSharing, setIsSharing] = useState(false)
  const [showDownloadSelector, setShowDownloadSelector] = useState(false)
  const [selectedFormat, setSelectedFormat] = useState('PNG')
  const [selectedAspect, setSelectedAspect] = useState('natural')
  // Tamaño de hoja PDF: 'a5' (tarjetita) · 'a4' (estándar) · 'a3' (diploma)
  const [pdfSize, setPdfSize] = useState('a4')
  // Tono de la pieza exportable: 'auto' = sigue el fondo del CV;
  // cualquier id de PALETTES fuerza esa paleta (PDF, PNG y JPG).
  const [selectedExportTone, setSelectedExportTone] = useState('auto')

  // Refs para celebrar combo / subida de nivel una sola vez por sesión
  const combosCelebradosRef = useRef(new Set())
  const ultimoNivelRef = useRef(null)

  // ------------------------------------------------------------
  // Normalización de fotos para la captura (CV, PDF, DNI, tarjetas)
  //
  // Tres problemas reales que se resuelven acá:
  //  1) Fotos rectangulares de celular con EXIF: se "hornean" con
  //     createImageBitmap({ imageOrientation: 'from-image' }) para que
  //     no salgan giradas ni deformadas en el exportado.
  //  2) Fotos de 12 MP: se reescalan a un máximo de 1600 px de lado,
  //     porque html2canvas a scale 2/3 podía quedarse sin memoria y
  //     devolver la foto en blanco o romper la captura.
  //  3) blob:/http: → dataURL + ESPERA REAL de decodificación: antes
  //     se asignaba img.src y se capturaba al instante, así que si el
  //     navegador todavía no tenía el bitmap, la foto salía vacía.
  // ------------------------------------------------------------
  const MAX_CAPTURA_PX = 1600

  const esperarImagenLista = (img) => new Promise((resolve) => {
    let resuelto = false
    const fin = () => {
      if (resuelto) return
      resuelto = true
      resolve()
    }

    if (img.complete && img.naturalWidth > 0) {
      if (typeof img.decode === 'function') {
        img.decode().then(fin).catch(fin)
      } else {
        fin()
      }
      return
    }

    img.addEventListener('load', fin, { once: true })
    img.addEventListener('error', fin, { once: true })
    setTimeout(fin, 5000) // red lenta: no bloquear el exportado para siempre
  })

  const imagenADataUrlSegura = async (src) => {
    const respuesta = await fetch(src, { mode: 'cors' })
    if (!respuesta.ok) throw new Error(`No se pudo leer la imagen (${respuesta.status})`)
    const blob = await respuesta.blob()

    // Convierte respetando EXIF y acota el tamaño final
    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' })
        const ladoMayor = Math.max(bitmap.width, bitmap.height) || 1
        const escala = Math.min(1, MAX_CAPTURA_PX / ladoMayor)
        const ancho = Math.max(1, Math.round(bitmap.width * escala))
        const alto = Math.max(1, Math.round(bitmap.height * escala))

        const lienzo = document.createElement('canvas')
        lienzo.width = ancho
        lienzo.height = alto
        const ctx = lienzo.getContext('2d')
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(bitmap, 0, 0, ancho, alto)
        if (typeof bitmap.close === 'function') bitmap.close()

        return lienzo.toDataURL('image/jpeg', 0.92)
      } catch (e) {
        // Navegador sin soporte de orientación: seguimos con el fallback
      }
    }

    return await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(reader.result)
      reader.onerror = () => reject(new Error('No se pudo convertir la imagen'))
      reader.readAsDataURL(blob)
    })
  }

  // Helper compartido: deja todas las <img> del nodo listas para html2canvas
  const prepararImagenesParaCaptura = async (node) => {
    const images = Array.from(node.querySelectorAll('img'))

    await Promise.all(images.map(async (img) => {
      const src = img.currentSrc || img.src || img.getAttribute('src') || ''
      if (!src) return

      if (!src.startsWith('data:')) {
        try {
          img.setAttribute('crossOrigin', 'anonymous')
          img.src = await imagenADataUrlSegura(src)
        } catch (e) {
          console.warn('No se pudo normalizar la imagen para la captura:', e)
          try {
            img.setAttribute('crossOrigin', 'anonymous')
          } catch {
            // Sin crossOrigin igual intentamos capturar
          }
        }
      }

      // Clave: no devolver el control hasta que el bitmap esté listo
      await esperarImagenLista(img)
    }))
  }

  const captureCard = async () => {
    if (!cardRef.current) {
      throw new Error('Contenedor del CV no disponible')
    }

    const card = cardRef.current
    const originalWidth = card.style.width
    const originalHeight = card.style.height
    const originalOverflow = card.style.overflow
    const originalMaxWidth = card.style.maxWidth

    try {
      // Asegurar dimensiones completas sin deformar
      card.style.width = 'auto'
      card.style.height = 'auto'
      card.style.maxWidth = 'none'
      card.style.overflow = 'visible'

      await prepararImagenesParaCaptura(card)

      const canvas = await (await cargarHtml2Canvas())(card, {
        useCORS: true,
        allowTaint: false,
        backgroundColor: '#ffffff',
        scale: 2,
        logging: false,
        foreignObjectRendering: false,
        imageTimeout: 15000
      })

      return canvas.toDataURL('image/png')
    } finally {
      // Siempre restaurar estilos originales, incluso si falla
      card.style.width = originalWidth
      card.style.height = originalHeight
      card.style.maxWidth = originalMaxWidth
      card.style.overflow = originalOverflow
    }
  }

  // ------------------------------------------------------------
  // CAPA C · Hoja A4 enmarcable (solo para PDF)
  // Captura la plantilla dedicada con proporción exacta de folio
  // (no la tarjeta web), a ~300 dpi reales, sin tiras estiradas.
  // ------------------------------------------------------------
  const capturePdfSheet = async () => {
    const sheet = pdfSheetRef.current
    if (!sheet) {
      throw new Error('Plantilla A4 no disponible')
    }

    await prepararImagenesParaCaptura(sheet)

    const ancho = Math.round(sheet.offsetWidth)
    const alto = Math.round(sheet.offsetHeight)

    const canvas = await (await cargarHtml2Canvas())(sheet, {
      useCORS: true,
      allowTaint: false,
      backgroundColor: '#ffffff',
      scale: 3, // 794×1123 CSS → 2382×3369 px ≈ 300 dpi
      logging: false,
      foreignObjectRendering: false,
      imageTimeout: 15000,
      width: ancho,
      height: alto,
      windowWidth: ancho,
      windowHeight: alto,
      // La hoja vive fuera de pantalla: fijamos el scroll explícitamente
      // para que html2canvas no herede un desplazamiento que la recorte.
      scrollX: 0,
      scrollY: 0
    })

    if (!canvas || !canvas.width || !canvas.height) {
      throw new Error('La plantilla A4 no se pudo capturar (lienzo vacío)')
    }

    return canvas.toDataURL('image/png')
  }

  // ------------------------------------------------------------
  // CAPA D · Tarjeta compacta para compartir (PNG / JPG)
  // Composición ordenada y bien proporcionada (1:1, 4:5, 9:16, 16:9)
  // en lugar de la tira vertical interminable de .cv-card.
  // ------------------------------------------------------------
  const captureShareCard = async () => {
    const node = shareCardRef.current
    if (!node) throw new Error('Tarjeta para compartir no disponible')

    await prepararImagenesParaCaptura(node)

    const ancho = Math.round(node.offsetWidth)
    const alto = Math.round(node.offsetHeight)

    const canvas = await (await cargarHtml2Canvas())(node, {
      useCORS: true,
      allowTaint: false,
      backgroundColor: null,
      scale: 2.5, // 1080 CSS → 2700 px de ancho (más nítido, memoria controlada)
      logging: false,
      foreignObjectRendering: false,
      imageTimeout: 15000,
      width: ancho,
      height: alto,
      windowWidth: ancho,
      windowHeight: alto,
      scrollX: 0,
      scrollY: 0
    })

    if (!canvas || !canvas.width || !canvas.height) {
      throw new Error('La tarjeta para compartir no se pudo capturar (lienzo vacío)')
    }

    return canvas.toDataURL('image/png')
  }

  // ------------------------------------------------------------
  // DNI DE MASCOTA · captura de la lámina imprimible (frente+dorso)
  // ------------------------------------------------------------
  const captureDniSheet = async () => {
    const node = dniPrintRef.current
    if (!node) throw new Error('DNI no disponible')

    await prepararImagenesParaCaptura(node)

    const ancho = Math.round(node.offsetWidth)
    const alto = Math.round(node.offsetHeight)

    const canvas = await (await cargarHtml2Canvas())(node, {
      useCORS: true,
      allowTaint: false,
      backgroundColor: '#ffffff',
      scale: 2,
      logging: false,
      foreignObjectRendering: false,
      imageTimeout: 15000,
      width: ancho,
      height: alto,
      windowWidth: ancho,
      windowHeight: alto,
      scrollX: 0,
      scrollY: 0
    })

    if (!canvas || !canvas.width || !canvas.height) {
      throw new Error('El DNI no se pudo capturar (lienzo vacío)')
    }
    return canvas.toDataURL('image/png')
  }

  // ------------------------------------------------------------
  // EXTRAS · captura genérica de tarjetas fuera de pantalla
  // ------------------------------------------------------------
  const capturarNodo = async (node, fondo, etiqueta) => {
    if (!node) throw new Error(`${etiqueta} no disponible`)

    await prepararImagenesParaCaptura(node)

    const ancho = Math.round(node.offsetWidth)
    const alto = Math.round(node.offsetHeight)

    const canvas = await (await cargarHtml2Canvas())(node, {
      useCORS: true,
      allowTaint: false,
      backgroundColor: fondo,
      scale: 2,
      logging: false,
      foreignObjectRendering: false,
      imageTimeout: 15000,
      width: ancho,
      height: alto,
      windowWidth: ancho,
      windowHeight: alto,
      scrollX: 0,
      scrollY: 0
    })

    if (!canvas || !canvas.width || !canvas.height) {
      throw new Error(`${etiqueta} no se pudo capturar (lienzo vacío)`)
    }
    return canvas.toDataURL('image/png')
  }

  // Descarga la tarjeta de "Lo que realmente hace"
  const descargarRealidad = async () => {
    if (readOnly) { candado('compartir'); return }
    try {
      const imagen = await capturarNodo(realidadCardRef.current, '#ffffff', 'La tarjeta de realidad')
      const link = document.createElement('a')
      link.download = `PatitasCV_Realidad_${formData.name || 'mascota'}.png`
      link.href = imagen
      link.click()
      notifySafe('✅ Tarjeta de “Lo que realmente hace” descargada.', 'success')
      sugerirInstalacion()
    } catch (error) {
      console.error('Error al descargar la tarjeta de realidad:', error)
      notifySafe(`❌ No se pudo descargar: ${error.message || 'error desconocido'}`, 'error')
    }
  }

  // Descarga la tarjeta de la Batalla de Patitas
  const descargarBatalla = async () => {
    if (readOnly) { candado('compartir'); return }
    try {
      const imagen = await capturarNodo(batallaCardRef.current, '#ffffff', 'La tarjeta de batalla')
      const link = document.createElement('a')
      link.download = `PatitasCV_Batalla_${formData.name || 'mascota'}.png`
      link.href = imagen
      link.click()
      notifySafe('✅ Tarjeta de la Batalla de Patitas descargada.', 'success')
      sugerirInstalacion()
    } catch (error) {
      console.error('Error al descargar la tarjeta de batalla:', error)
      notifySafe(`❌ No se pudo descargar: ${error.message || 'error desconocido'}`, 'error')
    }
  }

  // Descarga el diploma de "Empleado del Mes"
  const descargarEmpleado = async () => {
    if (readOnly) { candado('compartir'); return }
    try {
      const imagen = await capturarNodo(empleadoCardRef.current, '#ffffff', 'El diploma')
      const link = document.createElement('a')
      link.download = `PatitasCV_EmpleadoDelMes_${formData.name || 'mascota'}.png`
      link.href = imagen
      link.click()
      notifySafe('🏆 Diploma del Empleado del Mes descargado.', 'success')
      sugerirInstalacion()
    } catch (error) {
      console.error('Error al descargar el diploma:', error)
      notifySafe(`❌ No se pudo descargar: ${error.message || 'error desconocido'}`, 'error')
    }
  }

  // Descarga la tarjeta de la dupla (pareja / familia)
  const descargarFamilia = async () => {
    if (readOnly) { candado('compartir'); return }
    try {
      const imagen = await capturarNodo(familiaCardRef.current, '#ffffff', 'La tarjeta de la dupla')
      const link = document.createElement('a')
      link.download = `PatitasCV_Dupla_${formData.name || 'mascota'}.png`
      link.href = imagen
      link.click()
      notifySafe('💞 Tarjeta de la dupla descargada.', 'success')
      sugerirInstalacion()
    } catch (error) {
      console.error('Error al descargar la tarjeta de la dupla:', error)
      notifySafe(`❌ No se pudo descargar: ${error.message || 'error desconocido'}`, 'error')
    }
  }

  // ------------------------------------------------------------
  // PACK IMPRESO · pack + zona elegidos y resumen del pedido
  // ------------------------------------------------------------
  const packElegido = PACKS_IMPRESOS.find(p => p.id === packId) || PACKS_IMPRESOS[0]
  const zonaElegida = ZONAS_ENVIO.find(z => z.id === zonaId) || ZONAS_ENVIO[0]
  const totalPedido = packElegido.precio + zonaElegida.precio

  const copiarResumenPedido = async () => {
    if (readOnly) { candado('compartir'); return }
    const resumen = construirResumenPedido(packElegido, zonaElegida, formData)
    try {
      if (!navigator?.clipboard?.writeText) throw new Error('sin portapapeles')
      await navigator.clipboard.writeText(resumen)
      notifySafe('📋 Resumen del pedido copiado. Pegalo donde quieras.', 'success')
    } catch {
      notifySafe('⚠️ No se pudo copiar el resumen. Probá de nuevo desde tu navegador.', 'warning')
    }
  }

  const abrirWhatsAppPedido = () => {
    if (readOnly) { candado('compartir'); return }
    const resumen = construirResumenPedido(packElegido, zonaElegida, formData)
    const url = `https://wa.me/?text=${encodeURIComponent(resumen)}`
    window.open(url, '_blank', 'noopener,noreferrer')
    notifySafe('💬 Abrimos WhatsApp con el resumen del pedido.', 'info', 4000)
  }

  // ------------------------------------------------------------
  // INVITACIÓN · desbloquea el sello de Embajador en este equipo
  // ------------------------------------------------------------
  const copiarInvitacion = async () => {
    if (readOnly) { candado('compartir'); return }

    let enlace = 'https://patitascv.app'
    try {
      enlace = `${window.location.origin}${window.location.pathname}`
    } catch {
      // sin location: queda el enlace por defecto
    }

    const mensaje = [
      '¡Te invito a PatitasCV! 🐾',
      'Armá la credencial y el DNI de tu mascota en dos minutos, gratis.',
      enlace
    ].join('\n')

    try {
      if (!navigator?.clipboard?.writeText) throw new Error('sin portapapeles')
      await navigator.clipboard.writeText(mensaje)
      setInvitacionCopiada(true)
      try {
        localStorage.setItem('patitascv_embajador', '1')
      } catch {
        // sin almacenamiento: el sello vale solo para esta sesión
      }
      setEsEmbajador(true)
      notifySafe('💌 Invitación copiada. ¡Ya sos Embajador de Patitas!', 'success', 5000)
    } catch {
      notifySafe('⚠️ No se pudo copiar la invitación. Copiá el enlace manualmente.', 'warning', 5000)
    }
  }

  // Copia el veredicto en texto plano
  // ------------------------------------------------------------
  // Compartir: hoja nativa del sistema y, si no está disponible,
  // copia al portapapeles. La vitrina siempre cae en el candado.
  // Nunca se agregan hashtags; la firma queda al pie del mensaje.
  // ------------------------------------------------------------
  const FIRMA_COMPARTIR = 'creado por @Jacinto.Cards'

  const textoConFirma = (cuerpo) => {
    const limpio = String(cuerpo || '').trim()
    if (limpio.includes(FIRMA_COMPARTIR)) return limpio
    return `${limpio}\n\nPatitasCV 🐾 · ${FIRMA_COMPARTIR}`
  }

  const compartirTexto = async (cuerpo, titulo = 'PatitasCV') => {
    if (readOnly) { candado('compartir'); return }

    const texto = textoConFirma(cuerpo)

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: titulo, text: texto })
        notifySafe('✅ Compartido.', 'success')
        return
      } catch (error) {
        // El usuario cerró la hoja nativa: no es un error
        if (error && (error.name === 'AbortError' || error.name === 'NotAllowedError')) return
        // Si el share falla por otro motivo, seguimos al portapapeles
      }
    }

    try {
      if (!navigator?.clipboard?.writeText) throw new Error('sin portapapeles')
      await navigator.clipboard.writeText(texto)
      notifySafe('📋 Texto copiado. Pegalo en WhatsApp o donde quieras.', 'success')
    } catch {
      notifySafe('⚠️ No se pudo compartir. Probá descargar la tarjeta.', 'warning')
    }
  }

  // Convierte un dataURL PNG en un File listo para Web Share
  const dataUrlAFile = (dataUrl, nombre = 'patitascv.png') => {
    try {
      const [cabecera, base64] = String(dataUrl).split(',')
      if (!base64) return null
      const tipo = /^data:([^;]+);/.exec(cabecera)?.[1] || 'image/png'
      const binario = atob(base64)
      const bytes = new Uint8Array(binario.length)
      for (let i = 0; i < binario.length; i += 1) bytes[i] = binario.charCodeAt(i)
      return new File([bytes], nombre, { type: tipo })
    } catch {
      return null
    }
  }

  // Compartir una pieza con imagen adjunta (si el navegador lo soporta).
  // readOnly corta antes de capturar nada; si no hay soporte de files,
  // cae al compartir texto / portapapeles de siempre.
  const compartirConImagen = async ({ capturar, titulo, texto, archivo }) => {
    if (readOnly) { candado('compartir'); return }

    const mensaje = textoConFirma(texto)
    let file = null

    try {
      const dataUrl = await capturar()
      file = dataUrlAFile(dataUrl, archivo || 'patitascv.png')
    } catch (error) {
      console.warn('No se pudo capturar la imagen para compartir:', error)
      file = null
    }

    if (
      file &&
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      try {
        await navigator.share({ title: titulo, text: mensaje, files: [file] })
        notifySafe('✅ Compartido con imagen.', 'success')
        return
      } catch (error) {
        if (error && (error.name === 'AbortError' || error.name === 'NotAllowedError')) return
        // Otro fallo: seguimos con texto/portapapeles
      }
    }

    return compartirTexto(texto, titulo)
  }

  const compartirRealidad = () => compartirConImagen({
    capturar: () => capturarNodo(realidadCardRef.current, '#ffffff', 'La tarjeta de realidad'),
    titulo: 'Lo que realmente hace',
    texto: `«${realidad.titular}» — lo que realmente hace ${formData.name || 'mi mascota'} ${realidad.emoji || ''}`.trim(),
    archivo: `PatitasCV_Realidad_${formData.name || 'mascota'}.png`
  })

  // Enlace de revancha: lleva el nombre, la especie y la categoría del retador
  const enlaceReto = () => {
    try {
      const url = new URL(window.location.href)
      url.hash = ''
      const params = new URLSearchParams()
      params.set('reto', formData.name || 'Mi mascota')
      if (formData.species) params.set('especie', formData.species)
      params.set('cat', catBatalla)
      url.search = params.toString()
      return url.toString()
    } catch {
      return ''
    }
  }

  // ── ¿Qué tan parecido sos a tu mascota? (determinista, sin random) ──
  const afinidadHumano = useMemo(() => {
    const horas = Number(formData.sleepHours) || 0
    const profesiones = Array.isArray(formData.professional) ? formData.professional.length : 0
    const manas = Array.isArray(formData.quirks) ? formData.quirks.length : 0
    const regalos = Array.isArray(formData.gifts) ? formData.gifts.length : 0
    const horario = String(formData.schedule || '')
    const salario = String(formData.desiredSalary || '')

    let puntos = 38
    puntos += Math.min(20, Math.max(0, horas)) * 0.9
    puntos += Math.min(6, profesiones) * 2.2
    puntos += Math.min(6, manas) * 1.6
    puntos += Math.min(6, regalos) * 1.1
    if (/mañana|manana/i.test(horario)) puntos += 4
    if (/tarde/i.test(horario)) puntos += 2
    if (/noche/i.test(horario)) puntos -= 3
    if (/latita|atún|atun|pescado/i.test(salario)) puntos += 5
    if (/\$/.test(salario)) puntos += 2

    const pct = Math.max(12, Math.min(99, Math.round(puntos)))

    const tramo = pct >= 85
      ? { titulo: 'Almas gemelas felinas', frase: 'Piensan a la misma hora y duermen la misma siesta. Un solo cerebro, dos cuerpos.' }
      : pct >= 65
        ? { titulo: 'Muy compatibles', frase: 'Se entienden con una mirada… sobre todo cuando suena la lata.' }
        : pct >= 45
          ? { titulo: 'Compatibles con acuerdos', frase: 'Relación estable: uno cuida el sofá, el otro paga el alimento.' }
          : pct >= 25
            ? { titulo: 'Compatibilidad en terapia', frase: 'Se quieren, pero discuten por la almohada. Recomendado: siestas separadas.' }
            : { titulo: 'Polos opuestos', frase: 'Ustedes dos son un experimento social. Funciona porque es gracioso.' }

    return { pct, tramo, horas, profesiones, manas }
  }, [formData])

  // Captura del evento de instalación (sin tocar el service worker)
  useEffect(() => {
    const alPrompt = (evento) => {
      evento.preventDefault()
      setInstallEvent(evento)
    }
    const alInstalar = () => {
      setInstallEvent(null)
      setInstallBanner(false)
    }

    window.addEventListener('beforeinstallprompt', alPrompt)
    window.addEventListener('appinstalled', alInstalar)

    return () => {
      window.removeEventListener('beforeinstallprompt', alPrompt)
      window.removeEventListener('appinstalled', alInstalar)
    }
  }, [])

  const cerrarSugerenciaInstalacion = () => {
    setInstallBanner(false)
    try {
      sessionStorage.setItem('patitascv_install_dismissed', '1')
    } catch {
      // Sin storage: solo se cierra para esta vista
    }
  }

  // Escape cierra el aviso de instalación
  useEffect(() => {
    if (!installBanner) return

    const alTeclear = (evento) => {
      if (evento.key === 'Escape' || evento.key === 'Esc') {
        setInstallBanner(false)
        try { sessionStorage.setItem('patitascv_install_dismissed', '1') } catch { /* sin storage */ }
      }
    }

    document.addEventListener('keydown', alTeclear)
    return () => document.removeEventListener('keydown', alTeclear)
  }, [installBanner])

  // Se llama después de cada exportación exitosa (nunca en vitrina)
  const sugerirInstalacion = () => {
    if (readOnly) return
    try {
      if (sessionStorage.getItem('patitascv_install_dismissed') === '1') return
    } catch {
      // Sin storage: mostramos igual
    }
    setInstallBanner(true)
  }

  const instalarApp = async () => {
    if (!installEvent) return

    try {
      await installEvent.prompt()
      const eleccion = await installEvent.userChoice
      notifySafe(
        eleccion?.outcome === 'accepted'
          ? '✅ Instalando PatitasCV en tu pantalla de inicio…'
          : 'Podés instalarla cuando quieras desde el menú del navegador.',
        'info'
      )
    } catch {
      notifySafe('⚠️ No se pudo abrir el instalador. Probá desde el menú del navegador.', 'warning')
    }

    setInstallEvent(null)
    cerrarSugerenciaInstalacion()
  }

  const invitarConSuBicho = () => {
    let enlace = ''
    try {
      const url = new URL(window.location.href)
      url.search = ''
      url.hash = ''
      enlace = url.toString()
    } catch {
      enlace = window.location.origin
    }

    const bicho = formData.name || 'mi mascota'
    return compartirTexto(
      `¡Qué injusto! ¿Y la credencial de tu mascota? 🐾\nLa de ${bicho} ya está lista en PatitasCV:\n${enlace}`,
      'Invitá a PatitasCV'
    )
  }
  // ── Misión de la semana (reto rotativo de la comunidad) ──────────────
  const mision = useMemo(() => misionDeLaSemana(), [])

  const compartirMision = () => {
    let enlace = ''
    try {
      const url = new URL(window.location.href)
      url.search = ''
      url.hash = ''
      enlace = url.toString()
    } catch {
      enlace = window.location.origin
    }

    return compartirTexto(
      `Misión de la semana en PatitasCV: ${mision.titulo} ${mision.emoji}\n${mision.detalle}\nSumate 👉 ${enlace}`,
      'Misión de la semana'
    )
  }
  const compartirAfinidad = () => compartirTexto(
    `Mi afinidad con ${formData.name || 'mi mascota'} es ${afinidadHumano.pct}%: ${afinidadHumano.tramo.titulo}.\n${afinidadHumano.tramo.frase}`,
    'Afinidad humano-mascota'
  )
  const compartirVeredicto = () => {
    const enlace = enlaceReto()
    const cuerpo = `${batalla.veredicto}\n\n¿Te animás a la revancha de Patitas? 👉 ${enlace}`
    return compartirConImagen({
      capturar: () => capturarNodo(batallaCardRef.current, '#ffffff', 'La tarjeta de batalla'),
      titulo: 'Batalla de Patitas',
      texto: cuerpo,
      archivo: `PatitasCV_Batalla_${formData.name || 'mascota'}.png`
    })
  }

  const compartirEmpleado = () => compartirConImagen({
    capturar: () => capturarNodo(empleadoCardRef.current, '#ffffff', 'El diploma'),
    titulo: 'Empleado del Mes',
    texto: `${formData.name || 'Mi mascota'} es Empleado del Mes (${empleado.mes?.nombre || ''} ${empleado.mes?.anio || ''}) con ${empleado.score} pts: ${empleado.motivo}`.replace(/\s+/g, ' ').trim(),
    archivo: `PatitasCV_Empleado_${formData.name || 'mascota'}.png`
  })

  const compartirFamilia = () => compartirConImagen({
    capturar: () => capturarNodo(familiaCardRef.current, '#ffffff', 'La tarjeta de la dupla'),
    titulo: 'Pareja de patitas',
    texto: `${formData.name || 'Mi mascota'} y ${formData.familyPartnerName || 'su compañero'} son pareja de patitas. ${formData.familyNote || 'Socios en siestas y travesuras.'}`,
    archivo: `PatitasCV_Dupla_${formData.name || 'mascota'}.png`
  })

  const copiarVeredicto = async () => {
    await compartirTexto(batalla.veredicto, 'Batalla de Patitas')
  }

  // El DNI es un documento de identidad: solo necesita el nombre de la mascota
  const dniListo = () => {
    if (formData.name && String(formData.name).trim() !== '') return true
    notifySafe('⚠ Para el DNI necesitás al menos el nombre de la mascota.', 'warning', 5000)
    return false
  }

  const descargarDni = async (formato) => {
    if (readOnly) { candado('descargar'); return }
    if (!dniListo()) return

    try {
      const image = await captureDniSheet()
      const nombre = `PatitasCV_DNI_${formData.name || 'mascota'}`

      if (formato === 'pdf') {
        const JsPdf = await cargarJsPDF()
      const pdf = new JsPdf({ orientation: 'portrait', unit: 'mm', format: 'a4' })
        // Lámina 720×920 → 190 mm de ancho (alto proporcional), centrada
        pdf.addImage(image, 'PNG', 10, 22, 190, 190 * (920 / 720), undefined, 'FAST')
        pdf.save(`${nombre}.pdf`)
      } else {
        const link = document.createElement('a')
        link.download = `${nombre}.png`
        link.href = image
        link.click()
      }

      notifySafe('✅ DNI descargado: frente y dorso listos para imprimir.', 'success')
      sugerirInstalacion()
    } catch (error) {
      console.error('Error al descargar el DNI:', error)
      notifySafe(`❌ No se pudo descargar el DNI: ${error.message || 'error desconocido'}`, 'error')
    }
  }

  // Registrar función de descarga para App (ref directa, sin carrera)
  useEffect(() => {
    if (onDownloadReady) {
      onDownloadReady(captureCard)
    }
  }, [onDownloadReady])
  // Determinar si hay combo aplicado
  const getActiveCombo = () => {
    return professionCombos.find(combo =>
      combo.condition.every(id => formData.professional.some(p => p.id === id))
    )
  }

  const activeCombo = getActiveCombo()

  // Especie de la mascota (retrocompatible: sin `species` => gato)
  const speciesData = getSpeciesData(formData.species)
  const credentialLabel = speciesData.credentialLabel

  // Tono pastel de la lámina A4.
  // 'auto' conserva el comportamiento histórico: sigue el fondo del CV.
  // Si se elige una de las 20 paletas, manda la paleta.
  const TONOS_VALIDOS = ['pastel-blue', 'warm', 'meadow', 'sunset', 'mint', 'peach', 'lavender', 'butter']
  const PALETAS_POR_ID = useMemo(
    () => Object.fromEntries(PALETTES.map(p => [p.id, p])),
    []
  )
  const pdfTone = (() => {
    if (selectedExportTone !== 'auto' && PALETAS_POR_ID[selectedExportTone]) {
      return selectedExportTone
    }
    return TONOS_VALIDOS.includes(formData.background) ? formData.background : 'pastel-blue'
  })()

  // ------------------------------------------------------------
  // Tarjeta para compartir (PNG/JPG): proporción y paleta
  // Colores fijos por tono (sin color-mix ni tokens de tema).
  // Las 20 paletas aportan sus propios tonos; los 8 fondos
  // históricos siguen funcionando igual (retrocompatibilidad).
  // ------------------------------------------------------------
  const SHARE_TONES = {
    'pastel-blue': { bg: '#eef4ff', bg2: '#dde9ff', accent: '#5775D0', ink: '#1b2440', soft: '#5b6790' },
    warm: { bg: '#fff8ec', bg2: '#ffefd6', accent: '#c06a2e', ink: '#3d2a16', soft: '#8a6a4a' },
    meadow: { bg: '#eefaf0', bg2: '#dcf3e2', accent: '#3f8f4f', ink: '#1d3a24', soft: '#4f7a58' },
    sunset: { bg: '#fdf1f8', bg2: '#f8e2f1', accent: '#b0468a', ink: '#3d1f33', soft: '#7d5870' },
    mint: { bg: '#e9f9f3', bg2: '#d8f3e9', accent: '#2f8f7a', ink: '#1c3b34', soft: '#4f7a70' },
    peach: { bg: '#fff4ec', bg2: '#ffe7da', accent: '#c06a3f', ink: '#43301f', soft: '#8a6a52' },
    lavender: { bg: '#f4efff', bg2: '#e9e0fb', accent: '#6a4fa8', ink: '#2f2347', soft: '#6a5c85' },
    butter: { bg: '#fffbeb', bg2: '#fff3cc', accent: '#a8821c', ink: '#3d3216', soft: '#7a6a3a' }
  }
  const shareTone = (() => {
    const paleta = PALETAS_POR_ID[pdfTone]
    if (paleta) {
      return {
        bg: paleta.share.bg,
        bg2: paleta.share.bg2,
        accent: paleta.sheet.accent,
        ink: paleta.sheet.ink,
        soft: paleta.share.soft
      }
    }
    return SHARE_TONES[pdfTone] || SHARE_TONES['pastel-blue']
  })()

  // Proporción de la imagen: 'natural' → 4:5 (ideal para redes)
  const shareRatio = (() => {
    if (selectedFormat === 'PDF') return '4x5'
    if (!selectedAspect || selectedAspect === 'natural') return '4x5'
    return String(selectedAspect).replace(':', 'x')
  })()

  // ============================================================
  // NIVEL GATUNO - Cálculo de nivel profesional
  // ============================================================
  const catLevel = useMemo(() => {
    let score = 0
    const breakdown = {
      profesiones: 0,
      habilidades: 0,
      medallas: 0,
      combo: 0
    }

    // Profesiones: puntos por cantidad y nivel
    if (Array.isArray(formData.professional) && formData.professional.length > 0) {
      const profScore = formData.professional.reduce((acc, prof) => {
        const level = prof.level || 1
        return acc + level * 10
      }, 0)
      score += profScore
      breakdown.profesiones = profScore
    }

    // Habilidades: suma de niveles / 4 * 50 max
    if (Array.isArray(formData.skills) && formData.skills.length > 0) {
      const skillScore = Math.min(50, formData.skills.reduce((acc, skill) => {
        const level = skill.level || 1
        return acc + level * 5
      }, 0))
      score += skillScore
      breakdown.habilidades = skillScore
    }

    // Medallas: 15 puntos por medalla
    if (Array.isArray(formData.medals) && formData.medals.length > 0) {
      const medalScore = Math.min(40, formData.medals.length * 15)
      score += medalScore
      breakdown.medallas = medalScore
    }

    // Combo activo: bonus
    if (activeCombo) {
      score += 30
      breakdown.combo = 30
    }

    // Determinar nivel y título
    const títulos = speciesData.levelTitles || {}
    let level = títulos.base || 'Novato'
    let levelIcon = '🐣'
    let levelColor = 'var(--color-accent-secondary)'
    let levelBg = 'rgba(139, 195, 74, 0.15)'
    let nextThreshold = 50

    if (score >= 200) {
      level = títulos.master || 'Gran Maestro'
      levelIcon = '👑'
      levelColor = '#DAA520'
      levelBg = 'rgba(218, 165, 32, 0.2)'
      nextThreshold = null
    } else if (score >= 150) {
      level = títulos.expert || 'Experto'
      levelIcon = '🦁'
      levelColor = '#FF8C00'
      levelBg = 'rgba(255, 140, 0, 0.2)'
      nextThreshold = 200
    } else if (score >= 100) {
      level = títulos.pro || 'Profesional'
      levelIcon = '🦚'
      levelColor = '#FF6B6B'
      levelBg = 'rgba(255, 107, 107, 0.2)'
      nextThreshold = 150
    } else if (score >= 70) {
      level = títulos.apprentice || 'Aprendiz'
      levelIcon = '🐔'
      levelColor = '#5775D0'
      levelBg = 'rgba(87, 117, 208, 0.2)'
      nextThreshold = 100
    } else if (score >= 40) {
      level = títulos.curious || 'Curioso'
      levelIcon = '🐱'
      levelColor = '#8bc34a'
      levelBg = 'rgba(139, 195, 74, 0.15)'
      nextThreshold = 70
    } else {
      nextThreshold = 40
    }

    const progress = nextThreshold ? Math.min(100, ((score - (nextThreshold - 50)) / 50) * 100) : 100

    return {
      score: Math.min(score, 200),
      level,
      levelIcon,
      levelColor,
      levelBg,
      progress,
      nextThreshold,
      breakdown
    }
  }, [formData.professional, formData.skills, formData.medals, activeCombo, speciesData.id])

  // ── Lo que realmente hace ──
  const realidad = useMemo(
    () => generarRealidad(formData, speciesData, semillaRealidad),
    [formData, speciesData, semillaRealidad]
  )

  // ── Batalla de Patitas: rivales del usuario + rivales de muestra ──
  // Retador externo que llega por enlace (?reto=…&especie=…&cat=…)
  const retoRival = useMemo(() => {
    if (!reto || !reto.nombre) return null
    const emoji = (() => {
      try {
        return getSpeciesData(reto.especie || 'gato').emoji
      } catch {
        return '🐾'
      }
    })()
    return {
      id: 'reto-externo',
      name: reto.nombre,
      emoji,
      data: { name: reto.nombre, species: reto.especie || '' }
    }
  }, [reto])

  const rivalesDisponibles = useMemo(() => {
    const otras = (Array.isArray(pets) ? pets : [])
      .filter((p) => p && p.id !== activePetId && p.name)
      .map((p) => ({ id: p.id, name: p.name, emoji: p.emoji || '🐾', data: p.data || {} }))
    const base = [...otras, ...RIVALES_MUESTRA]
    if (!retoRival) return base

    // Evita duplicar al retador si ya existe con el mismo nombre
    const clave = normalizarTexto(retoRival.name)
    return [retoRival, ...base.filter((r) => normalizarTexto(r.name) !== clave)]
  }, [pets, activePetId, retoRival])

  const rival = rivalesDisponibles.find((r) => r.id === rivalId) || rivalesDisponibles[0]

  // Reto recibido por enlace: se guarda y se abre la pestaña Batalla
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search)
      const nombre = (params.get('reto') || '').trim()
      const especie = (params.get('especie') || '').trim()
      const cat = (params.get('cat') || '').trim()

      let entrante = null

      if (nombre) {
        entrante = { nombre, especie, cat }
        sessionStorage.setItem('patitascv_reto', JSON.stringify(entrante))
      } else {
        const guardado = sessionStorage.getItem('patitascv_reto')
        if (guardado) {
          try { entrante = JSON.parse(guardado) } catch { entrante = null }
        }
      }

      if (!entrante || !entrante.nombre) return

      setReto(entrante)
      if (entrante.cat && CATEGORIAS_BATALLA.some((c) => c.id === entrante.cat)) {
        setCatBatalla(entrante.cat)
      }
      // No pisar el flujo de invitación de aliados
      if (!params.get('aliado')) setVistaPanel('batalla')
    } catch {
      // Sin storage o URL rara: la app sigue normal
    }
  }, [])

  // Elegir automáticamente al retador como rival del duelo
  useEffect(() => {
    if (retoRival) setRivalId(retoRival.id)
  }, [retoRival])

  const batalla = useMemo(
    () => construirBatalla(
      { name: formData.name, emoji: speciesData.emoji, data: formData },
      rival,
      catBatalla
    ),
    [formData, speciesData, rival, catBatalla]
  )

  // ── Empleado del Mes: distinción de la mascota activa + podio ──
  const empleado = useMemo(() => {
    const activa = {
      id: activePetId || 'mascota-activa',
      name: formData.name || 'Tu mascota',
      emoji: speciesData.emoji,
      data: formData
    }
    const otras = (Array.isArray(pets) ? pets : [])
      .filter((p) => p && p.id !== activePetId && p.name)
      .map((p) => ({ id: p.id, name: p.name, emoji: p.emoji || '🐾', data: p.data || {} }))

    const muestra = RIVALES_MUESTRA.map((r) => ({ id: r.id, name: r.name, emoji: r.emoji, data: r.data }))
    const hoy = new Date()

    return construirEmpleado(activa, [...otras, ...muestra], {
      nombre: MESES_ES[hoy.getMonth()],
      anio: hoy.getFullYear()
    })
  }, [formData, speciesData, pets, activePetId])

  // ============================================================
  // Conteos REALES para los contadores inferiores de la credencial
  // (antes mostraban los puntos del desglose, no la cantidad de ítems)
  const conteosInferiores = {
    profesiones: Array.isArray(formData.professional) ? formData.professional.length : 0,
    habilidades: Array.isArray(formData.skills)
      ? (typeof formData.skills === 'object' && !Array.isArray(formData.skills)
          ? Object.keys(formData.skills).filter((k) => Number(formData.skills[k]) > 0).length
          : formData.skills.length)
      : 0,
    medallas: Array.isArray(formData.medals) ? formData.medals.length : 0
  }

  // CELEBRACIONES: combo de profesiones y subida de Nivel Gatuno
  // Solo efectos secundarios (toast). NO altera el layout ni la exportación.
  // ============================================================
  const notifySafe = (msg, type = 'success') => {
    if (typeof onNotify === 'function') {
      onNotify(msg, type)
    } else {
      console.info(msg)
    }
  }

  // 1) Combo de profesiones: 1 toast por combo y por sesión
  const comboKey = activeCombo
    ? (activeCombo.result?.id || activeCombo.result?.name || 'combo')
    : null

  useEffect(() => {
    if (!comboKey) return
    if (combosCelebradosRef.current.has(comboKey)) return

    combosCelebradosRef.current.add(comboKey)
    notifySafe(
      `🔥 ¡Combo desbloqueado: ${activeCombo.result?.name || 'combinación secreta'}!`,
      'success'
    )
    // activeCombo se recalcula en cada render; usamos su clave como dependencia estable
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comboKey])

  // 2) Subida de Nivel Gatuno (solo cuando el nivel cambia y el puntaje sube)
  useEffect(() => {
    const nivelActual = catLevel.level
    const scoreActual = catLevel.score
    const anterior = ultimoNivelRef.current

    // Primera medición: solo memorizamos, sin celebrar
    if (anterior === null) {
      ultimoNivelRef.current = { level: nivelActual, score: scoreActual }
      return
    }

    if (nivelActual !== anterior.level && scoreActual > anterior.score) {
      notifySafe(`🎉 ¡Subiste de nivel: ${nivelActual}!`, 'success')
    }

    ultimoNivelRef.current = { level: nivelActual, score: scoreActual }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catLevel.level, catLevel.score])

  // ¿Este dispositivo ya desbloqueó el sello de Embajador?
  useEffect(() => {
    try {
      setEsEmbajador(localStorage.getItem('patitascv_embajador') === '1')
    } catch {
      // modo privado o almacenamiento bloqueado: sin sello
    }
  }, [])

  // ============================================================
  // Cierre con Escape de los modales (compartir / descarga)
  // El listener solo existe mientras algún modal está abierto y
  // se limpia al cerrar o al desmontar el componente.
  // ============================================================
  // Vista previa WYSIWYG: clona la pieza real escalada.
  // NUNCA toca los nodos con ref de captura (trabaja sobre cloneNode).
  useEffect(() => {
    if (!showDownloadSelector) { setPreviewReal(false); return }
    const host = previewHostRef.current
    if (!host) return

    const esPdf = selectedFormat === 'PDF'
    const fuente = esPdf ? pdfSheetRef.current : shareCardRef.current
    if (!fuente) { setPreviewReal(false); return }

    const anchoFuente = fuente.offsetWidth || (esPdf ? 794 : 1080)
    const altoFuente = fuente.offsetHeight || (esPdf ? 1123 : 1350)
    const contenedor = host.parentElement
    const anchoDisponible = contenedor ? Math.max(120, contenedor.clientWidth - 16) : 240
    const objetivo = Math.min(esPdf ? 280 : 240, anchoDisponible)
    const escala = objetivo / anchoFuente

    const clon = fuente.cloneNode(true)
    clon.removeAttribute('id')
    clon.setAttribute('aria-hidden', 'true')
    clon.style.position = 'static'
    clon.style.left = '0'
    clon.style.top = '0'
    clon.style.margin = '0'
    clon.style.transform = 'scale(' + escala + ')'
    clon.style.transformOrigin = 'top left'
    clon.style.pointerEvents = 'none'
    clon.style.userSelect = 'none'

    host.innerHTML = ''
    host.appendChild(clon)
    host.style.width = Math.round(anchoFuente * escala) + 'px'
    host.style.height = Math.round(altoFuente * escala) + 'px'
    setPreviewReal(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showDownloadSelector, selectedFormat, pdfSize, selectedAspect, pdfTone, formData])

  useEffect(() => {
    if (!showShareModal && !showDownloadSelector && !showPackModal) return

    const handleEsc = (event) => {
      if (event.key === 'Escape' || event.key === 'Esc') {
        event.stopPropagation()
        if (showShareModal) setShowShareModal(false)
        if (showDownloadSelector) setShowDownloadSelector(false)
        if (showPackModal) setShowPackModal(false)
      }
    }

    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [showShareModal, showDownloadSelector, showPackModal, setShowShareModal])

  // Toggle donation card
  const toggleDonationCard = () => {
    setShowDonationCard(!showDonationCard)
  }

  // Register download function with parent
  useEffect(() => {
    if (onDownloadReady) {
      onDownloadReady(handleDownload)
    }
  }, [onDownloadReady])

  // Generar texto de compartir
  useEffect(() => {
    const textoEspecie = speciesData.label.toLowerCase()
    const lineas = [
      `¡Así quedó la ${speciesData.credentialLabel.toLowerCase()} de ${formData.name} en PatitasCV! ${speciesData.emoji}`,      '',
      `${formData.name} - ${formData.alias}`,
      `Edad: ${formData.age} años`,
      `📍 ${formData.location} ${formData.flag}`,
      `🐾 ${formData.furPattern} ${formData.furColor ? getColorName(formData.furColor) : ''}`,
      formData.breed ? `🧬 Raza: ${formData.breed}` : '',
      formData.favoriteFood ? `🍽️ Alimento favorito: ${formData.favoriteFood}` : '',
      '',
      'Profesiones:',
      Array.isArray(formData.professional) ? formData.professional.map(p => `  • ${p.icon} ${getLevelEmoji(p.level)} ${p.name}`).join('\n') : '',
      '',
      'Skills:',
      Array.isArray(formData.skills) ? formData.skills.map(s => `  • ${s.icon} ${s.name} (${s.level}/4)`).join('\n') : '',
      '',
      `Horas de sueño: ${formData.sleepHours}h`,
      `Compatibilidad: ${formData.compatibility}`,
      '',
      `creado por @Jacinto.Cards · ${textoEspecie}`
    ]
    const text = lineas.filter(l => l !== undefined && l !== null).join('\n')

    setShareText(text)
    // speciesData se deriva de formData.species: con formData basta
    // (incluirlo provocaría un bucle, porque cambia de identidad en cada render)
  }, [formData])

  const getColorName = (color) => {
    const colors = {
      '#8B4513': 'Marrón Tostón',
      '#000000': 'Negro Profundo',
      '#FFFFFF': 'Blanco Puro',
      '#FFD700': 'Amarillo Brillante',
      '#C0C0C0': 'Plata',
      '#FFA500': 'Naranja',
      '#800080': 'Púrpura',
      '#FF69B4': 'Rosa',
      '#228B22': 'Verde Esmeralda',
      '#FF4500': 'Rojo Fuego',
      '#1E90FF': 'Azul Cielo',
      '#9370DB': 'Violácea',
      '#DAA520': 'Oro',
      '#DC143C': 'Carmesí',
      '#20B2AA': 'Turquesa'
    }
    return colors[color] || ''
  }

  const getLevelEmoji = (level) => {
    const emojis = ['🐣', '🐔', '🦚', '🦁'][level - 1] || '🐱'
    return emojis
  }

  const handleDownload = async () => {
    if (readOnly) { candado('descargar'); return }
    if (!cvListo()) return
    setShowDownloadSelector(true)
  }

  const handleDownloadExecute = async () => {
    if (readOnly) { candado('descargar'); return }
    if (!cvListo()) return
    try {
      if (selectedFormat === 'PDF') {
        // ── PDF A4: usa la plantilla enmarcable dedicada (Capa C) ──
        const image = await capturePdfSheet()

        const orientation = selectedAspect === 'Horizontal' ? 'l' : 'p'
        const formatoValido = ['a3', 'a4', 'a5'].includes(pdfSize) ? pdfSize : 'a4'
        const JsPdf = await cargarJsPDF()
        const pdf = new JsPdf({
          orientation,
          unit: 'mm',
          format: formatoValido
        })

        // Lienzo de la página según tamaño y orientación (A-series, misma proporción √2)
        const PAGINAS = {
          a5: { p: [148, 210], l: [210, 148] },
          a4: { p: [210, 297], l: [297, 210] },
          a3: { p: [297, 420], l: [420, 297] }
        }
        const [pageWidth, pageHeight] = PAGINAS[formatoValido][orientation]

        // La plantilla (A4) se estira a la hoja elegida: misma proporción,
        // así en A3 queda tipo diploma y en A5 como tarjetita, sin recortes.

        pdf.addImage(image, 'PNG', 0, 0, pageWidth, pageHeight, undefined, 'FAST')
        pdf.save(`PatitasCV_${formData.name || 'mascota'}.pdf`)
      } else {
        // ── PNG / JPG: tarjeta compacta y bien proporcionada (Capa D) ──
        // La composición ya respeta la proporción elegida en el modal
        // (4:5 por defecto · 1:1 · 9:16 · 16:9), así que no hace falta
        // recortar ni rellenar a mano: se descarga tal cual.
        const image = await captureShareCard()

        const link = document.createElement('a')
        const fileName = `PatitasCV_${formData.name || 'mascota'}.${selectedFormat.toLowerCase()}`
        link.download = fileName

        if (selectedFormat === 'JPG') {
          // Convertir a JPEG con fondo del tono (evita transparencias negras)
          const img = new Image()
          img.src = image
          await new Promise((resolve, reject) => {
            img.onload = resolve
            img.onerror = () => reject(new Error('No se pudo procesar la imagen'))
          })
          const canvas = document.createElement('canvas')
          canvas.width = img.width
          canvas.height = img.height
          const ctx = canvas.getContext('2d')
          ctx.fillStyle = shareTone.bg
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          ctx.drawImage(img, 0, 0, img.width, img.height)
          link.href = canvas.toDataURL('image/jpeg', 0.92)
        } else {
          link.href = image
        }

        link.click()

        notifySafe(`✅ ¡Credencial descargada como ${selectedFormat}!`, 'success')
      sugerirInstalacion()
      }

      setShowDownloadSelector(false)
    } catch (error) {
      console.error('Error al descargar:', error)
      notifySafe(`❌ Error al descargar: ${error.message || 'Error desconocido'}`, 'error')
    }
  }

  // Compartir al Muro Social - publica en publicaciones_gato
  const handleShareToSocial = async () => {
    if (readOnly) { candado('publicar'); return }
    if (!user) {
      notifySafe('⚠️ Debes iniciar sesión para compartir en el Muro Social', 'warning')
      return
    }

    // Modo prueba: se comprueba ANTES de capturar y subir nada
    if (isTestUserId(user.id)) {
      notifySafe('🧪 Modo PRUEBA: publicar en el Muro Social requiere una cuenta real.', 'info')
      return
    }

    if (!cvListo()) return

    setIsSharing(true)

    try {
      // Se publica la credencial ilustrada (lámina A4), no la tira vertical
      const image = await capturePdfSheet()

      // Subir imagen a Supabase Storage
      let fotoUrl = ''
      try {
        const blob = await (await fetch(image)).blob()
        const file = new File([blob], `cv_credencial_${formData.name || 'mascota'}_${Date.now()}.png`, { type: 'image/png' })
        const result = await uploadCatPhoto(file, user.id)
        if (result.url) {
          fotoUrl = result.url
        } else if (result.error) {
          notifySafe(`⚠️ No se pudo subir la credencial: ${result.error}. Se publicará sin imagen.`, 'warning')
        }
      } catch (err) {
        console.warn('No se pudo subir la credencial, publicando sin imagen:', err)
        notifySafe('⚠️ No se pudo subir la credencial. Se publicará sin imagen.', 'warning')
      }

      // Texto breve y cálido
      const nivel = catLevel?.level || 'Novato'
      const profesion = formData.professional?.[0]?.name
      const texto = [
        `¡${formData.name || 'Mi mascota'} ya tiene su ${credentialLabel.toLowerCase()} en PatitasCV! ${speciesData.emoji}`,
        profesion ? `Hoy trabaja de ${profesion}.` : '',
        `Nivel: ${nivel}.`,
        '',
        'creado por @Jacinto.Cards'
      ].filter(Boolean).join('\n')

      // Crear publicación en el Muro Social
      const result = await crearPublicacion(user.id, {
        foto_url: fotoUrl,
        texto: texto,
        etiqueta_profesion: profesion || ''
      })

      if (result.error) {
        notifySafe(`❌ Error al compartir: ${result.error}`, 'error')
        return
      }

      // Éxito
      notifySafe('✅ ¡Credencial compartida en el Muro Social!', 'success')
      setShowShareModal(false)
      
    } catch (error) {
      console.error('Error al compartir en Muro Social:', error)
      notifySafe(`❌ Error al compartir: ${error.message || 'Error desconocido'}`, 'error')
    } finally {
      setIsSharing(false)
    }
  }

  const handleShare = async () => {
    if (readOnly) { candado('compartir'); return }
    if (!cvListo()) return
    setIsSharing(true)

    try {
      const image = await captureCard()
      setPreviewImage(image)
      setShowShareModal(true)
    } catch (error) {
      console.error('Error al generar imagen:', error)
      notifySafe(`❌ Error al generar la vista previa: ${error.message || 'Error desconocido'}`, 'error')
    } finally {
      setIsSharing(false)
    }
  }

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(shareText)
      notifySafe('✅ Texto copiado al portapapeles!', 'success')
    } catch (err) {
      notifySafe('❌ No se pudo copiar. Copia manualmente desde debajo.', 'error')
    }
  }

  const downloadImage = () => {
    if (readOnly) { candado('descargar'); return }
    if (previewImage) {
      const link = document.createElement('a')
      link.download = `PatitasCV_${formData.name || 'mascota'}_share.png`
      link.href = previewImage
      link.click()
    }
  }

  return (
    <>
      {/* Vista previa del CV - Credencial Premium */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '2rem',
        overflowY: 'auto',
        background: 'var(--gradient-cats-cafe)'
      }}>
        {/* Selector de vista: credencial o DNI */}
        <div className="preview-switch" role="group" aria-label="Vista de la credencial">
          <button
            type="button"
            className={`preview-switch__btn${vistaPanel === 'card' ? ' is-active' : ''}`}
            aria-pressed={vistaPanel === 'card'}
            onClick={() => setVistaPanel('card')}
          >
            🪪 Credencial
          </button>
          <button
            type="button"
            className={`preview-switch__btn${vistaPanel === 'dni' ? ' is-active' : ''}`}
            aria-pressed={vistaPanel === 'dni'}
            onClick={() => setVistaPanel('dni')}
          >
            🆔 DNI
          </button>
          <button
            type="button"
            className={`preview-switch__btn${vistaPanel === 'realidad' ? ' is-active' : ''}`}
            aria-pressed={vistaPanel === 'realidad'}
            onClick={() => setVistaPanel('realidad')}
          >
            💬 Realidad
          </button>
          <button
            type="button"
            className={`preview-switch__btn${vistaPanel === 'batalla' ? ' is-active' : ''}`}
            aria-pressed={vistaPanel === 'batalla'}
            onClick={() => setVistaPanel('batalla')}
          >
            ⚔️ Batalla
          </button>
          <button
            type="button"
            className={`preview-switch__btn${vistaPanel === 'empleado' ? ' is-active' : ''}`}
            aria-pressed={vistaPanel === 'empleado'}
            onClick={() => setVistaPanel('empleado')}
          >
            🏆 Empleado
          </button>
          <button
            type="button"
            className={`preview-switch__btn${vistaPanel === 'familia' ? ' is-active' : ''}`}
            aria-pressed={vistaPanel === 'familia'}
            onClick={() => setVistaPanel('familia')}
          >
            💞 Familia
          </button>
        </div>

        {/* Vista del DNI: frente / dorso */}
        {vistaPanel === 'dni' && (
          <div className="dni-preview">
            <div className="dni-preview__tabs" role="group" aria-label="Cara del DNI">
              <button
                type="button"
                className={`dni-preview__tab${dniSide === 'front' ? ' is-active' : ''}`}
                aria-pressed={dniSide === 'front'}
                onClick={() => setDniSide('front')}
              >
                Frente
              </button>
              <button
                type="button"
                className={`dni-preview__tab${dniSide === 'back' ? ' is-active' : ''}`}
                aria-pressed={dniSide === 'back'}
                onClick={() => setDniSide('back')}
              >
                Dorso
              </button>
            </div>

            <DniFace side={dniSide} formData={formData} speciesData={speciesData} />

            <div className="dni-preview__actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => descargarDni('pdf')}
              >
                {readOnly ? '🔒' : '📄'} PDF del DNI
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => descargarDni('png')}
              >
                {readOnly ? '🔒' : '🖼️'} PNG del DNI
              </button>
            </div>

            <p className="dni-preview__hint">
              La descarga incluye <strong>frente y dorso</strong> en una lámina lista para imprimir.
            </p>
          </div>
        )}

        {/* ── Lo que realmente hace (roast tierno) ── */}
        {vistaPanel === 'realidad' && (
          <div className="realidad-panel">
            <article className="realidad-card">
              <p className="realidad-card__kicker">LO QUE REALMENTE HACE</p>
              <h3 className="realidad-card__title">{realidad.titular}</h3>
              <p className="realidad-card__who">
                <span aria-hidden="true">{realidad.emoji}</span> {realidad.nombre}
              </p>
              <ul className="realidad-card__list">
                {realidad.frases.map((frase, i) => (
                  <li key={`rf-${i}`}>{frase}</li>
                ))}
              </ul>
              <p className="realidad-card__sign">creado por <strong>@Jacinto.Cards</strong></p>
            </article>

            <div className="realidad-panel__actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSemillaRealidad((s) => s + 1)}
              >
                🔄 Otra frase
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={compartirRealidad}
              >
                🔗 Compartir
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={descargarRealidad}
              >
                {readOnly ? '🔒' : '📥'} Descargar tarjeta
              </button>
            </div>
            <p className="realidad-panel__hint">
              Un resumen con cariño y algo de verdad. Cada mascota tiene su versión.
            </p>
          </div>
        )}

        {/* ── Batalla de Patitas (duelo) ── */}
        {vistaPanel === 'batalla' && (
          <div className="batalla-panel">
            {reto && (
              <aside className="batalla-reto" aria-label="Reto recibido">
                <span className="batalla-reto__icon" aria-hidden="true">⚔️</span>
                <div className="batalla-reto__body">
                  <p className="batalla-reto__kicker">¡Te desafiaron a una Batalla de Patitas!</p>
                  <p className="batalla-reto__title">
                    <strong>{reto.nombre}</strong> te espera en el duelo
                  </p>
                  <p className="batalla-reto__text">
                    Categoría: {CATEGORIAS_BATALLA.find((c) => c.id === catBatalla)?.emoji}{' '}
                    {CATEGORIAS_BATALLA.find((c) => c.id === catBatalla)?.label}
                    {reto.especie ? ` · ${getSpeciesData(reto.especie).emoji} ${reto.especie}` : ''}
                  </p>
                </div>
                <div className="batalla-reto__actions">
                  <button type="button" className="btn btn-primary" onClick={compartirVeredicto}>
                    🔗 Compartir revancha
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => setReto(null)}>
                    Entendido
                  </button>
                </div>
              </aside>
            )}

            <div className="batalla-cats" role="group" aria-label="Categoría del duelo">
              {CATEGORIAS_BATALLA.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`batalla-cat${catBatalla === cat.id ? ' is-active' : ''}`}
                  aria-pressed={catBatalla === cat.id}
                  onClick={() => setCatBatalla(cat.id)}
                >
                  {cat.emoji} {cat.label}
                </button>
              ))}
            </div>

            <div className="batalla-rivales" role="group" aria-label="Rival">
              {rivalesDisponibles.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={`batalla-rival${rivalId === r.id ? ' is-active' : ''}`}
                  aria-pressed={rivalId === r.id}
                  onClick={() => setRivalId(r.id)}
                >
                  <span aria-hidden="true">{r.emoji}</span> {r.name}
                </button>
              ))}
            </div>

            <div className="batalla-arena">
              <div className={`batalla-side${batalla.ganador === 'a' ? ' is-winner' : ''}`}>
                <span className="batalla-side__emoji" aria-hidden="true">{batalla.a.emoji}</span>
                <span className="batalla-side__name">{batalla.a.nombre}</span>
                <span className="batalla-side__score">
                  {batalla.a.score} <small>{batalla.categoria.unidad}</small>
                </span>
                <span className="batalla-bar" aria-hidden="true">
                  <span className="batalla-bar__fill" style={{ width: `${batalla.a.pct}%` }} />
                </span>
              </div>

              <span className="batalla-vs" aria-hidden="true">VS</span>

              <div className={`batalla-side${batalla.ganador === 'b' ? ' is-winner' : ''}`}>
                <span className="batalla-side__emoji" aria-hidden="true">{batalla.b.emoji}</span>
                <span className="batalla-side__name">{batalla.b.nombre}</span>
                <span className="batalla-side__score">
                  {batalla.b.score} <small>{batalla.categoria.unidad}</small>
                </span>
                <span className="batalla-bar" aria-hidden="true">
                  <span className="batalla-bar__fill" style={{ width: `${batalla.b.pct}%` }} />
                </span>
              </div>
            </div>

            <p className="batalla-veredicto">{batalla.veredicto}</p>

            <div className="batalla-actions">
              <button type="button" className="btn btn-secondary" onClick={copiarVeredicto}>
                🔗 Compartir veredicto
              </button>
              <button type="button" className="btn btn-primary" onClick={descargarBatalla}>
                {readOnly ? '🔒' : '📥'} Descargar tarjeta
              </button>
            </div>
          </div>
        )}

        {/* ── Empleado del Mes ── */}
        {vistaPanel === 'empleado' && (
          <div className="empleado-panel">
            <article className={`empleado-card empleado-card--${empleado.rango}`}>
              <p className="empleado-card__kicker">EMPLEADO DEL MES</p>
              <p className="empleado-card__mes">{empleado.mes.nombre} {empleado.mes.anio}</p>

              <div className="empleado-card__medal" aria-hidden="true">🏆</div>

              <h3 className="empleado-card__name">
                <span aria-hidden="true">{formData.species ? speciesData.emoji : '🐾'}</span>{' '}
                {formData.name || 'Tu mascota'}
              </h3>

              <p className="empleado-card__title">{empleado.titulo}</p>
              <p className="empleado-card__reason">{empleado.motivo}</p>

              <div className="empleado-card__stats">
                <span><strong>{empleado.score}</strong> pts</span>
                <span>
                  <strong>{Array.isArray(formData.medals) ? formData.medals.length : 0}</strong>{' '}
                  {Array.isArray(formData.medals) && formData.medals.length === 1 ? 'medalla' : 'medallas'}
                </span>
                <span>
                  <strong>{Array.isArray(formData.professional) ? formData.professional.length : 0}</strong>{' '}
                  {Array.isArray(formData.professional) && formData.professional.length === 1 ? 'profesión' : 'profesiones'}
                </span>
              </div>

              <p className="empleado-card__sign">creado por <strong>@Jacinto.Cards</strong></p>
            </article>

            <div className="empleado-podio">
              <p className="empleado-podio__title">🏅 Podio del mes</p>
              <ol className="empleado-podio__list">
                {empleado.podio.map((pet, i) => (
                  <li key={`podio-${pet.id}`} className={pet.id === (activePetId || 'mascota-activa') ? 'is-self' : ''}>
                    <span className="empleado-podio__pos">{['🥇', '🥈', '🥉'][i]}</span>
                    <span className="empleado-podio__emoji" aria-hidden="true">{pet.emoji}</span>
                    <span className="empleado-podio__name">{pet.name}</span>
                    <span className="empleado-podio__score">{pet.score} pts</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="realidad-panel__actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={compartirEmpleado}
              >
                🔗 Compartir
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={descargarEmpleado}
              >
                {readOnly ? '🔒' : '📥'} Descargar diploma
              </button>
            </div>
          </div>
        )}

        {/* ── Modo Pareja / Familia ── */}
        {vistaPanel === 'familia' && (
          <div className="familia-panel">
            {!formData.familyMode ? (
              <div className="familia-empty">
                <span className="familia-empty__icon" aria-hidden="true">💞</span>
                <h3 className="familia-empty__title">Tu dupla todavía no existe</h3>
                <p className="familia-empty__text">
                  Activá el modo pareja/familia y sumá a su compañero: la credencial y la tarjeta de la dupla se arman solas.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    if (readOnly) { if (typeof onLockedAction === 'function') onLockedAction('editar'); return }
                    if (typeof onActivarFamilia === 'function') onActivarFamilia()
                    else if (typeof onNotify === 'function') onNotify('Activá el modo pareja/familia desde el formulario.', 'info')
                  }}
                >
                  💞 Activar modo pareja / familia
                </button>
              </div>
            ) : (
            <>
            <article className="familia-card">
              <p className="familia-card__kicker">EN DUPLA</p>

              <div className="familia-card__duo">
                <span className="familia-card__pet">
                  <span className="familia-card__emoji" aria-hidden="true">{speciesData.emoji}</span>
                  <span className="familia-card__name">{formData.name || 'Tu mascota'}</span>
                </span>

                <span className="familia-card__heart" aria-hidden="true">💞</span>

                <span className="familia-card__pet">
                  <span className="familia-card__emoji" aria-hidden="true">
                    {getSpeciesData(formData.familyPartnerSpecies || 'gato').emoji}
                  </span>
                  <span className="familia-card__name">{formData.familyPartnerName || 'Su compañero'}</span>
                </span>
              </div>

              <p className="familia-card__note">
                {formData.familyNote || 'Socios en siestas y travesuras.'}
              </p>

              {Array.isArray(formData.quirks) && formData.quirks.length > 0 && (
                <p className="familia-card__quirks">🦸 {formData.quirks.join(' · ')}</p>
              )}

              <p className="familia-card__sign">creado por <strong>@Jacinto.Cards</strong></p>
            </article>

            <div className="realidad-panel__actions">
              <button type="button" className="btn btn-secondary" onClick={compartirFamilia}>
                🔗 Compartir
              </button>
              <button type="button" className="btn btn-primary" onClick={descargarFamilia}>
                {readOnly ? '🔒' : '📥'} Descargar tarjeta de la dupla
              </button>
            </div>
            </>
            )}
          </div>
        )}

        <div
          ref={cardRef}
          className={`cv-card bg-${formData.background} relative${vistaPanel !== 'card' ? ' cv-card--offscreen' : ''}${esEmbajador && !readOnly ? ' cv-card--embajador' : ''}`}
          style={{
            maxWidth: 'min(100%, 520px)',
            width: '100%',
            minWidth: 0,
            borderRadius: '20px',
            overflow: 'hidden',
            boxShadow: 'var(--shadow-xl)',
            border: '1px solid var(--color-border-light)',
            transition: 'transform 0.3s ease',
            position: 'relative'
          }}
        >
          {/* Watermark diagonal */}
          <div className="watermark">PATITASCV APPROVED</div>

          {/* Foto de fondo opcional */}
          {formData.photoPreview && formData.background === 'pastel-blue' && (
            <img
              src={formData.photoPreview}
              alt="Background"
              className="bg-photo"
              crossOrigin="anonymous"
            />
          )}

          <div style={{
            background: 'linear-gradient(135deg, #5775D0 0%, #7a91e8 100%)',
            color: '#fff',
            padding: 'var(--spacing-xl)',
            textAlign: 'center',
            position: 'relative'
          }}>
            <p className="cv-card__kicker">{credentialLabel}</p>
            <h2 style={{
              fontFamily: 'var(--font-family-heading)',
              fontSize: 'var(--font-size-xxxl)',
              fontWeight: 700,
              margin: 0,
              letterSpacing: -0.5,
              textShadow: '0 1px 2px rgba(0, 0, 0, 0.1)'
            }}>
              {formData.name || speciesData.label}
            </h2>
            <p className="cv-card__subtitle">{speciesData.credentialSubtitle}</p>
            {formData.alias && (
              <p style={{
                fontFamily: 'var(--font-family-heading)',
                fontSize: 'var(--font-size-base)',
                opacity: 0.95,
                marginTop: 'var(--spacing-xs)',
                fontWeight: 500
              }}>
                {formData.alias}
              </p>
            )}

            {/* ── Modo regalo: dedicatoria dentro de la credencial ── */}
            {formData.giftMode && (
              <div className="gift-ribbon">
                <span className="gift-ribbon__icon" aria-hidden="true">🎁</span>
                <span className="gift-ribbon__text">
                  {formData.giftTo ? <><strong>Para {formData.giftTo}</strong> · </> : null}
                  {formData.giftFrom || 'Un regalo con bigotes'}
                </span>
              </div>
            )}

            {/* ── Mañas y superpoderes ── */}
            {Array.isArray(formData.quirks) && formData.quirks.length > 0 && (
              <p className="card-quirks">
                <span aria-hidden="true">🦸</span> {formData.quirks.join(' · ')}
              </p>
            )}

            {/* ── Sello de Embajador (desbloqueado por invitación) ── */}
            {esEmbajador && !readOnly && (
              <p className="card-embajador">
                <span aria-hidden="true">🏅</span> Embajador de Patitas
              </p>
            )}

            {/* ── Dupla: pareja o familia ── */}
            {formData.familyMode && (
              <p className="card-family">
                <span aria-hidden="true">💞</span> En dupla con{' '}
                <strong>{formData.familyPartnerName || 'su compañero'}</strong>
                {formData.familyNote ? <> · {formData.familyNote}</> : null}
              </p>
            )}
          </div>

          {/* Avatar circular centrado - display:block, object-fit:cover, object-position: center top para que se vea la cara del gato */}
          {formData.photoPreview ? (
            <img
              src={formData.photoPreview}
              alt="Gato"
              className="cat-avatar"
              crossOrigin="anonymous"
              style={{
                display: 'block',
                width: '160px',
                height: '160px',
                borderRadius: 'var(--radius-full)',
                objectFit: 'cover',
                objectPosition: fotoEncuadre,
                border: '5px solid #fff',
                boxShadow: 'var(--shadow-avatar)',
                margin: '-80px auto var(--spacing-lg)',
                background: 'var(--color-border-medium)',
                transition: 'transform 0.3s ease'
              }}
            />
          ) : (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '160px',
              height: '160px',
              borderRadius: 'var(--radius-full)',
              background: 'var(--color-border-medium)',
              margin: '-80px auto var(--spacing-lg)',
              fontSize: '3rem',
              boxShadow: 'var(--shadow-avatar)',
              transition: 'transform 0.3s ease'
            }}>
              {speciesData.emoji}
            </div>
          )}

          {/* Información del CV */}
          <div style={{
            padding: '24px',
            paddingTop: '24px',
            position: 'relative'
          }}>
            {/* Ubicación */}
            {formData.location && (
              <div style={{
                marginBottom: 'var(--spacing-md)',
                color: 'var(--color-text-primary)',
                fontSize: 'var(--font-size-base)'
              }}>
                <span style={{
                  fontFamily: 'var(--font-family-heading)',
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 600,
                  color: 'var(--color-accent-primary)',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  display: 'block',
                  marginBottom: '4px'
                }}>
                  📍 UBICACIÓN
                </span>
                <span style={{
                  fontFamily: 'var(--font-family-heading)',
                  fontSize: 'var(--font-size-base)',
                  fontWeight: 500
                }}>
                  {formData.location} {formData.flag}
                </span>
              </div>
            )}

            {/* Color y patrón */}
            {(formData.furColor || formData.furPattern) && (
              <div style={{
                marginBottom: 'var(--spacing-md)',
                color: 'var(--color-text-primary)',
                fontSize: 'var(--font-size-base)'
              }}>
                <span style={{
                  fontFamily: 'var(--font-family-heading)',
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 600,
                  color: 'var(--color-accent-primary)',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  display: 'block',
                  marginBottom: '4px'
                }}>
                  🐾 PELAJE
                </span>
                <span style={{
                  fontFamily: 'var(--font-family-heading)',
                  fontSize: 'var(--font-size-base)',
                  fontWeight: 500
                }}>
                  {formData.furPattern}
                </span>
                {formData.furColor && (
                  <span
                    aria-hidden="true"
                    title={`Tono de pelaje: ${getColorName(formData.furColor) || formData.furColor}`}
                    style={{
                      display: 'inline-block',
                      width: '14px',
                      height: '14px',
                      borderRadius: '50%',
                      background: formData.furColor,
                      marginLeft: '8px',
                      verticalAlign: 'middle',
                      boxShadow: 'inset 0 0 0 1px rgba(0, 0, 0, 0.18)'
                    }}
                  />
                )}
              </div>
            )}

            {/* Raza · Alimento · Cazador · Regalos (Capa B) */}
            {(formData.breed || formData.favoriteFood || formData.hunterLevel || (formData.gifts && formData.gifts.length > 0)) && (
              <div className="cv-card__extras">
                {formData.breed && (
                  <div className="cv-card__extra">
                    <span className="cv-card__extra-label">🧬 Raza</span>
                    <span className="cv-card__extra-value">{formData.breed}</span>
                  </div>
                )}
                {formData.favoriteFood && (
                  <div className="cv-card__extra">
                    <span className="cv-card__extra-label">🍽️ Alimento favorito</span>
                    <span className="cv-card__extra-value">{formData.favoriteFood}</span>
                  </div>
                )}
                {formData.hunterLevel && (
                  <div className="cv-card__extra">
                    <span className="cv-card__extra-label">🎯 Nivel de cazador</span>
                    <span className="cv-card__extra-value">
                      {(speciesData.talentOptions.find(n => n.value === formData.hunterLevel)?.label) || formData.hunterLevel}
                    </span>
                  </div>
                )}
                {Array.isArray(formData.gifts) && formData.gifts.length > 0 && (
                  <div className="cv-card__extra cv-card__extra--wide">
                    <span className="cv-card__extra-label">🎁 Regalos que trae a casa</span>
                    <span className="cv-card__extra-value">
                      {formData.gifts.map(g => `${g.emoji || '🎁'} ${g.label}`).join(' · ')}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Edad */}
            {formData.age && (
              <div style={{
                marginBottom: 'var(--spacing-md)',
                color: 'var(--color-text-primary)',
                fontSize: 'var(--font-size-base)'
              }}>
                <span style={{
                  fontFamily: 'var(--font-family-heading)',
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 600,
                  color: 'var(--color-accent-primary)',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  display: 'block',
                  marginBottom: '4px'
                }}>
                  👶 EDAD
                </span>
                <span style={{
                  fontFamily: 'var(--font-family-heading)',
                  fontSize: 'var(--font-size-base)',
                  fontWeight: 500
                }}>
                  {formData.age} años
                </span>
              </div>
            )}

            {/* Profesiones */}
            {formData.professional && formData.professional.length > 0 && (
              <div style={{ marginBottom: 'var(--spacing-xl)' }}>
                <div style={{
                  fontFamily: 'var(--font-family-heading)',
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 600,
                  color: 'var(--color-accent-primary)',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  marginBottom: 'var(--spacing-sm)'
                }}>
                  💼 PROFESIONES
                </div>
                <div style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 'var(--spacing-sm)',
                  justifyContent: 'center'
                }}>
                  {formData.professional.map((prof, idx) => (
                    <span
                      key={idx}
                      className={`profession-badge level-${prof.level}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 'var(--spacing-sm)',
                        padding: 'var(--spacing-sm) var(--spacing-lg)',
                        borderRadius: 'var(--radius-md)',
                        background: 'linear-gradient(135deg, rgba(87, 117, 208, 0.1), rgba(122, 145, 232, 0.1))',
                        margin: '0.25rem',
                        fontSize: 'var(--font-size-sm)',
                        border: '1px solid rgba(87, 117, 208, 0.2)',
                        transition: 'all 0.2s ease',
                        fontFamily: 'var(--font-family-heading)',
                        fontWeight: 500,
                        color: 'var(--color-text-primary)'
                      }}
                    >
                      {prof.icon} {getLevelEmoji(prof.level)} {prof.name}
                    </span>
                  ))}
                </div>
                {activeCombo && (
                  <div style={{
                    marginTop: 'var(--spacing-sm)',
                    padding: 'var(--spacing-xs) var(--spacing-md)',
                    borderRadius: 'var(--radius-md)',
                    background: 'linear-gradient(135deg, #ff9800, #f44336)',
                    color: '#fff',
                    display: 'inline-block',
                    fontSize: 'var(--font-size-xs)',
                    fontWeight: 600
                  }}>
                    🔥 Combo: {activeCombo.result.name}
                  </div>
                )}
              </div>
            )}

            {/* Habilidades */}
            {Array.isArray(formData.skills) && formData.skills.length > 0 && (
              <div style={{ marginBottom: 'var(--spacing-xl)' }}>
                <div style={{
                  fontFamily: 'var(--font-family-heading)',
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 600,
                  color: 'var(--color-accent-primary)',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  marginBottom: 'var(--spacing-sm)'
                }}>
                  ⚡ SKILLS
                </div>
                <div style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 'var(--spacing-xs)'
                }}>
                  {formData.skills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="skill-badge"
                      style={{
                        display: 'inline-block',
                        padding: 'var(--spacing-xs) var(--spacing-md)',
                        borderRadius: 'var(--radius-md)',
                        background: 'rgba(87, 117, 208, 0.1)',
                        fontSize: 'var(--font-size-xs)',
                        margin: 'var(--spacing-xs)',
                        border: '1px solid rgba(87, 117, 208, 0.2)',
                        transition: 'all 0.2s ease',
                        color: 'var(--color-accent-primary)',
                        fontWeight: 500
                      }}
                    >
                      {skill.icon} {skill.name} ({skill.level}/4)
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Horario y sueño */}
            {(formData.schedule || formData.sleepHours) && (
              <div style={{
                display: 'flex',
                gap: '2rem',
                marginBottom: 'var(--spacing-xl)',
                color: 'var(--color-text-primary)',
                fontSize: 'var(--font-size-base)',
                flexWrap: 'wrap'
              }}>
                {formData.schedule && (
                  <div>
                    <span style={{
                      fontFamily: 'var(--font-family-heading)',
                      fontSize: 'var(--font-size-xs)',
                      fontWeight: 600,
                      color: 'var(--color-accent-primary)',
                      textTransform: 'uppercase',
                      letterSpacing: '1px',
                      display: 'block',
                      marginBottom: '4px'
                    }}>
                      ⏰ HORARIO
                    </span>
                    <span style={{
                      fontFamily: 'var(--font-family-heading)',
                      fontSize: 'var(--font-size-base)',
                      fontWeight: 500
                    }}>
                      {schedules.find(s => s.value === formData.schedule)?.label || formData.schedule}
                    </span>
                  </div>
                )}
                {formData.sleepHours && (
                  <div>
                    <span style={{
                      fontFamily: 'var(--font-family-heading)',
                      fontSize: 'var(--font-size-xs)',
                      fontWeight: 600,
                      color: 'var(--color-accent-primary)',
                      textTransform: 'uppercase',
                      letterSpacing: '1px',
                      display: 'block',
                      marginBottom: '4px'
                    }}>
                      😴 SUEÑO
                    </span>
                    <span style={{
                      fontFamily: 'var(--font-family-heading)',
                      fontSize: 'var(--font-size-base)',
                      fontWeight: 500
                    }}>
                      {formData.sleepHours}h
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Salario deseado */}
            {formData.desiredSalary && (
              <div style={{ marginBottom: 'var(--spacing-lg)' }}>
                <span style={{
                  fontFamily: 'var(--font-family-heading)',
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 600,
                  color: 'var(--color-accent-primary)',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  display: 'block',
                  marginBottom: '4px'
                }}>
                  💰 SALARIO DESEADO (USD)
                </span>
                <span style={{
                  fontFamily: 'var(--font-family-heading)',
                  fontSize: 'var(--font-size-base)',
                  fontWeight: 500
                }}>
                  {formData.desiredSalary.includes('$') ? formData.desiredSalary : `${speciesData.emoji} $${formData.desiredSalary.replace(/[^0-9.]/g, '')}K`}
                </span>
              </div>
            )}

            {/* Employee of the Month */}
            <div style={{ textAlign: 'center', marginBottom: 'var(--spacing-lg)' }}>
              <span className="employee-of-month">⭐ Empleado del Mes</span>
            </div>

            {/* Medallas */}
            {formData.medals && formData.medals.length > 0 && (
              <div style={{ marginBottom: 'var(--spacing-xl)' }}>
                <div style={{
                  fontFamily: 'var(--font-family-heading)',
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 600,
                  color: 'var(--color-accent-primary)',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  marginBottom: 'var(--spacing-sm)'
                }}>
                  🏆 MEDALLAS
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-xs)' }}>
                  {formData.medals.map(medal => (
                    <span
                      key={medal.id}
                      className={`medal ${medal.color}`}
                      title={medal.name}
                    />
                  ))}
                </div>
              </div>
            )}

            {rasgosPropios.length > 0 && (
              <div style={{ marginBottom: 'var(--spacing-lg)', textAlign: 'center' }}>
                <div style={{
                  fontFamily: 'var(--font-family-heading)',
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 600,
                  color: 'var(--color-accent-primary)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.6px',
                  marginBottom: 'var(--spacing-sm)'
                }}>
                  ✨ RASGOS PROPIOS
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', justifyContent: 'center' }}>
                  {rasgosPropios.map((rasgo) => (
                    <span key={rasgo} className="cv-card__rasgo">
                      {rasgo}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* ============================================================
               NIVEL GATUNO - Indicador visual de nivel
               ============================================================ */}
            <div style={{
              marginBottom: 'var(--spacing-xl)',
              padding: 'var(--spacing-lg)',
              background: catLevel.levelBg,
              borderRadius: 'var(--radius-lg)',
              border: `2px solid ${catLevel.levelColor}`,
              position: 'relative',
              overflow: 'hidden'
            }}>
              {/* Barra de progreso de fondo */}
              <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.1) 50%, transparent 100%)',
                pointerEvents: 'none'
              }} />
              
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 'var(--spacing-md)',
                position: 'relative',
                zIndex: 1
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)' }}>
                  <span style={{
                    fontSize: '3rem',
                    filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.15))',
                    animation: 'gentle-bounce 2s ease-in-out infinite'
                  }}>
                    {catLevel.levelIcon}
                  </span>
                  <div>
                    <div style={{
                      fontFamily: 'var(--font-family-heading)',
                      fontSize: 'var(--font-size-lg)',
                      fontWeight: 700,
                      color: catLevel.levelColor,
                      textShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }}>
                      {catLevel.level}
                    </div>
                    <div style={{
                      fontFamily: 'var(--font-family-heading)',
                      fontSize: 'var(--font-size-xs)',
                      fontWeight: 600,
                      color: 'var(--color-accent-primary)',
                      textTransform: 'uppercase',
                      letterSpacing: '1px',
                      marginTop: '2px'
                    }}>
                      Nivel {speciesData.levelWord}: {catLevel.score} pts
                    </div>
                  </div>
                </div>
                
                {/* Barra de progreso */}
                <div style={{
                  flex: 1,
                  minWidth: '150px',
                  maxWidth: '200px',
                  height: '12px',
                  background: 'rgba(0,0,0,0.1)',
                  borderRadius: 'var(--radius-full)',
                  overflow: 'hidden',
                  position: 'relative'
                }}>
                  <div style={{
                    width: `${catLevel.progress}%`,
                    height: '100%',
                    background: `linear-gradient(90deg, ${catLevel.levelColor}, ${catLevel.levelColor}dd)`,
                    borderRadius: 'var(--radius-full)',
                    transition: 'width 0.5s ease-out',
                    boxShadow: `0 0 8px ${catLevel.levelColor}88`
                  }} />
                </div>
                
                {catLevel.nextThreshold && (
                  <span style={{
                    fontSize: 'var(--font-size-xs)',
                    color: 'var(--color-text-tertiary)',
                    fontFamily: 'var(--font-family-heading)',
                    whiteSpace: 'nowrap'
                  }}>
                    {catLevel.nextThreshold - catLevel.score} pts para el siguiente nivel
                  </span>
                )}
              </div>
              
              {/* Desglose compacto */}
              <div style={{
                display: 'flex',
                justifyContent: 'center',
                gap: 'var(--spacing-lg)',
                marginTop: 'var(--spacing-md)',
                paddingTop: 'var(--spacing-md)',
                borderTop: '1px solid rgba(0,0,0,0.08)',
                flexWrap: 'wrap'
              }}>
                {conteosInferiores.profesiones > 0 && (
                  <span style={{
                    fontSize: 'var(--font-size-xs)',
                    color: 'var(--color-text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    whiteSpace: 'nowrap'
                  }}>
                    💼 {conteosInferiores.profesiones} {conteosInferiores.profesiones === 1 ? 'profesión' : 'profesiones'}
                  </span>
                )}
                {conteosInferiores.habilidades > 0 && (
                  <span style={{
                    fontSize: 'var(--font-size-xs)',
                    color: 'var(--color-text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    whiteSpace: 'nowrap'
                  }}>
                    ⚡ {conteosInferiores.habilidades} {conteosInferiores.habilidades === 1 ? 'habilidad' : 'habilidades'}
                  </span>
                )}
                {conteosInferiores.medallas > 0 && (
                  <span style={{
                    fontSize: 'var(--font-size-xs)',
                    color: 'var(--color-text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    whiteSpace: 'nowrap'
                  }}>
                    🏆 {conteosInferiores.medallas} {conteosInferiores.medallas === 1 ? 'medalla' : 'medallas'}
                  </span>
                )}
                {catLevel.breakdown.combo > 0 && (
                  <span style={{
                    fontSize: 'var(--font-size-xs)',
                    color: '#ff9800',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}>
                    🔥 {catLevel.breakdown.combo}
                  </span>
                )}
              </div>
            </div>

            {/* ============================================================
               TARJETA DE APOYO - LATITA DE ATÚN / MECENES GATUNO
               ============================================================ */}
            <div style={{ marginBottom: 'var(--spacing-lg)' }}>
              <button
                onClick={toggleDonationCard}
                style={{
                  width: '100%',
                  padding: 'var(--spacing-md)',
                  borderRadius: 'var(--radius-lg)',
                  border: '2px dashed var(--color-accent-pink)',
                  background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.08), rgba(168, 85, 247, 0.08))',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 'var(--spacing-sm)'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.borderColor = 'var(--color-accent-pink-dark)'
                  e.currentTarget.style.background = 'linear-gradient(135deg, rgba(236, 72, 153, 0.15), rgba(168, 85, 247, 0.15))'
                  e.currentTarget.style.transform = 'translateY(-2px)'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.borderColor = 'var(--color-accent-pink)'
                  e.currentTarget.style.background = 'linear-gradient(135deg, rgba(236, 72, 153, 0.08), rgba(168, 85, 247, 0.08))'
                  e.currentTarget.style.transform = 'translateY(0)'
                }}
              >
                <span style={{ fontSize: '1.5rem', animation: 'tin-wobble 1.5s ease-in-out infinite' }}>
                  🐟
                </span>
                <span style={{
                  fontFamily: 'var(--font-family-heading)',
                  fontSize: 'var(--font-size-sm)',
                  fontWeight: 600,
                  color: 'var(--color-accent-pink)'
                }}>
                  {showDonationCard ? 'Gracias por tu apoyo ❤️' : `🐟 Invítanos ${speciesData.id === 'gato' ? 'una latita de atún' : 'un premio'} (Mecenas PatitasCV)`}
                </span>
                <span style={{
                  fontSize: '1rem',
                  transition: 'transform 0.3s ease',
                  transform: showDonationCard ? 'rotate(180deg)' : 'rotate(0deg)'
                }}>
                  ▾
                </span>
              </button>
              
              {/* Contenido expandible de la tarjeta de donación */}
              {showDonationCard && (
                <div style={{
                  marginTop: 'var(--spacing-md)',
                  padding: 'var(--spacing-lg)',
                  background: 'linear-gradient(135deg, #fce4ec 0%, #f3e5f5 100%)',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid rgba(236, 72, 153, 0.3)',
                  animation: 'slideDown 0.3s ease-out'
                }}>
                  <div style={{ textAlign: 'center', marginBottom: 'var(--spacing-md)' }}>
                    <span style={{ fontSize: '2.5rem' }}>🐟</span>
                    <h4 style={{
                      fontFamily: 'var(--font-family-heading)',
                      fontSize: 'var(--font-size-lg)',
                      color: 'var(--color-accent-pink-dark)',
                      margin: 'var(--spacing-sm) 0'
                    }}>
                      ¡Gracias por considerar apoyar PatitasCV!
                    </h4>
                    <p style={{
                      color: 'var(--color-text-secondary)',
                      fontSize: 'var(--font-size-sm)',
                      lineHeight: 1.5
                    }}>
                      Tu apoyo nos ayuda a mantener el proyecto, añadir más profesiones,
                      combos, medallas y mejorar la experiencia gatuna.
                    </p>
                  </div>
                  
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                    gap: 'var(--spacing-sm)',
                    marginBottom: 'var(--spacing-md)'
                  }}>
                    <button
                      style={{
                        padding: 'var(--spacing-sm) var(--spacing-md)',
                        borderRadius: 'var(--radius-md)',
                        border: '2px solid var(--color-accent-pink)',
                        background: '#fff',
                        color: 'var(--color-accent-pink)',
                        fontFamily: 'var(--font-family-heading)',
                        fontSize: 'var(--font-size-xs)',
                        fontWeight: 600,
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                      onClick={() => notifySafe('☕ ¡Gracias! Ko-fi estará disponible muy pronto.', 'info')}
                    >
                      ☕ Ko-fi (Café)
                    </button>
                    <button
                      style={{
                        padding: 'var(--spacing-sm) var(--spacing-md)',
                        borderRadius: 'var(--radius-md)',
                        border: '2px solid var(--color-accent-primary)',
                        background: '#fff',
                        color: 'var(--color-accent-primary)',
                        fontFamily: 'var(--font-family-heading)',
                        fontSize: 'var(--font-size-xs)',
                        fontWeight: 600,
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                      onClick={() => notifySafe('💙 ¡Gracias! GitHub Sponsors estará disponible muy pronto.', 'info')}
                    >
                      💙 GitHub Sponsors
                    </button>
                    <button
                      style={{
                        padding: 'var(--spacing-sm) var(--spacing-md)',
                        borderRadius: 'var(--radius-md)',
                        border: '2px solid var(--color-accent-secondary)',
                        background: '#fff',
                        color: 'var(--color-accent-secondary)',
                        fontFamily: 'var(--font-family-heading)',
                        fontSize: 'var(--font-size-xs)',
                        fontWeight: 600,
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                      onClick={() => notifySafe('🐟 ¡Gracias! Buy Me a Coffee estará disponible muy pronto.', 'info')}
                    >
                      🐟 Buy Me a Coffee
                    </button>
                  </div>
                  
                  <div style={{
                    textAlign: 'center',
                    padding: 'var(--spacing-md)',
                    background: 'rgba(255,255,255,0.5)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px dashed var(--color-accent-pink)'
                  }}>
                    <p style={{
                      fontFamily: 'var(--font-family-heading)',
                      fontSize: 'var(--font-size-xs)',
                      color: 'var(--color-accent-pink-dark)',
                      margin: 0
                    }}>
                      🎁 Los Mecenas reciben: Badge exclusivo en su CV + Acceso anticipado a nuevas features
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* ============================================================
               ALIADOS DEL SECTOR MASCOTAS
               Acceso al registro de veterinarias, peluquerías, paseadores,
               pet shops y marcas de alimento. Vive FUERA de .cv-card y de
               .pdf-sheet, así que nunca aparece en la captura ni en el PDF.
               ============================================================ */}
            <div className="partner-cta">
              <div className="partner-cta__text">
                <strong>🤝 ¿Tenés una veterinaria o marca de mascotas?</strong>
                <span>Postulate para aparecer en PatitasCV cuando tu alianza sea aprobada.</span>
              </div>
              <button
                type="button"
                className="btn btn-secondary partner-cta__btn"
                onClick={() => {
                  if (typeof onOpenPartnerRegister === 'function') {
                    onOpenPartnerRegister()
                  } else {
                    notifySafe('El registro de aliados no está disponible ahora.', 'info')
                  }
                }}
              >
                Sumar mi negocio
              </button>
            </div>

            {/* Misión de la semana: reto rotativo de la comunidad */}
            <section className="mision" aria-label="Misión de la semana">
              <span className="mision__emoji" aria-hidden="true">{mision.emoji}</span>
              <div className="mision__body">
                <p className="mision__kicker">Misión de la semana</p>
                <p className="mision__title">{mision.titulo}</p>
                <p className="mision__text">{mision.detalle}</p>
              </div>
              <button type="button" className="btn btn-secondary mision__share" onClick={compartirMision}>
                🔗 Compartir reto
              </button>
            </section>

            {/* Vitrina de beneficios y cupones de aliados */}
            <BeneficiosAliados
              onNotify={notifySafe}
              onOpenPartnerRegister={onOpenPartnerRegister}
              readOnly={readOnly}
              onLockedAction={onLockedAction}
              ciudadMascota={formData.location || ''}
            />

            {/* Extras: pack impreso + invitación */}
            <section className="extras" aria-label="Pack impreso e invitación">
              <button
                type="button"
                className="extras__card"
                onClick={() => setShowPackModal(true)}
              >
                <span className="extras__emoji" aria-hidden="true">🖨️</span>
                <span className="extras__body">
                  <strong>Pack impreso y envío</strong>
                  <span>DNI plastificado o lámina A4 · calculá el total</span>
                </span>
                <span className="extras__chev" aria-hidden="true">›</span>
              </button>

              <div className="extras__card extras__card--invita">
                <span className="extras__emoji" aria-hidden="true">{esEmbajador ? '🏅' : '📨'}</span>
                <span className="extras__body">
                  <strong>{esEmbajador ? 'Sos Embajador de Patitas' : 'Invitá a un amigo'}</strong>
                  <span>
                    {esEmbajador
                      ? 'El sello ya aparece en tu credencial.'
                      : invitacionCopiada
                        ? '¡Invitación copiada! Pegala en tu chat.'
                        : 'Copiá la invitación y desbloqueá el sello.'}
                  </span>
                </span>
                <button
                  type="button"
                  className="extras__btn"
                  onClick={copiarInvitacion}
                  aria-label={esEmbajador ? 'Copiar invitación de nuevo' : 'Copiar invitación'}
                >
                  {esEmbajador ? '🔁' : '📋'}
                </button>
              </div>
            </section>

            {/* Espacio reservado para alianzas ya aprobadas (apagado por defecto) */}
            <SponsorSlot slot={SPONSOR_SLOTS.APP_FOOTER} variant="inline" />

            {/* Footer con firma - CREDENTIAL STYLE */}
            <div style={{
              textAlign: 'center',
              padding: 'var(--spacing-lg)',
              marginTop: 'auto',
              borderTop: '2px dashed var(--color-border-light)',
              background: 'var(--color-bg-primary)',
              position: 'relative'
            }}>
              <div style={{
                position: 'absolute',
                top: '-10px',
                left: '50%',
                transform: 'translateX(-50%)',
                width: '40px',
                height: '4px',
                background: 'linear-gradient(90deg, #5775D0, #8bc34a)',
                borderRadius: '2px'
              }} />
              <div style={{
                fontFamily: 'var(--font-family-heading)',
                fontSize: 'var(--font-size-base)',
                fontWeight: 600,
                color: 'var(--color-text-primary)',
                marginBottom: 'var(--spacing-xs)'
              }}>
                Creado por <span style={{ color: '#5775D0', fontWeight: 700 }}>@Jacinto.Cards</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════
          CAPA C · Plantilla A4 enmarcable (solo para exportar PDF)
          Se monta en <body> vía portal y vive fuera de pantalla:
          nunca se muestra, nunca afecta al layout. Colores fijos,
          sin dependencia de [data-theme] ni [data-mode].
          ═══════════════════════════════════════════════════════ */}
      <Portal>
      <div
        ref={pdfSheetRef}
        aria-hidden="true"
        className={`pdf-sheet pdf-sheet--${pdfTone}${selectedAspect === 'Horizontal' ? ' pdf-sheet--landscape' : ''}`} data-pdf-size={pdfSize}
      >
        {/* Esquinas decorativas con huellitas */}
        <span className="pdf-sheet__corner pdf-sheet__corner--tl" aria-hidden="true">🐾</span>
        <span className="pdf-sheet__corner pdf-sheet__corner--tr" aria-hidden="true">🐾</span>
        <span className="pdf-sheet__corner pdf-sheet__corner--bl" aria-hidden="true">🐾</span>
        <span className="pdf-sheet__corner pdf-sheet__corner--br" aria-hidden="true">🐾</span>

        <div className="pdf-sheet__frame">
          <span className="pdf-sheet__mark" aria-hidden="true">🐾</span>
          <div className="pdf-sheet__inner">
            <div className="pdf-sheet__content">

            {/* ── Cabecera: foto + banderín + nivel ── */}
            <header className="pdf-sheet__head">
              <div className="pdf-sheet__photo">
                {(formData.photoPreview || formData.foto_url) ? (
                  <img
                    src={formData.photoPreview || formData.foto_url}
                    alt=""
                    crossOrigin="anonymous"
                    style={{ objectPosition: fotoEncuadre }}
                  />
                ) : (
                  <span className="pdf-sheet__photo-fallback" aria-hidden="true">{speciesData.emoji}</span>
                )}
              </div>

              <div className="pdf-sheet__head-main">
                <div className="pdf-sheet__ribbon">
                  <span className="pdf-sheet__ribbon-tail pdf-sheet__ribbon-tail--l" aria-hidden="true" />
                  <span className="pdf-sheet__ribbon-tail pdf-sheet__ribbon-tail--r" aria-hidden="true" />
                  <div className="pdf-sheet__ribbon-body">
                    <p className="pdf-sheet__kicker">PatitasCV · {speciesData.credentialSubtitle}</p>
                    <h1 className="pdf-sheet__name">{formData.name || `Sin nombre`}</h1>
                    {formData.alias && <p className="pdf-sheet__alias">{formData.alias}</p>}
                  </div>
                </div>

                <div className="pdf-sheet__level">
                  <span className="pdf-sheet__level-icon" aria-hidden="true">{catLevel.levelIcon}</span>
                  <span className="pdf-sheet__level-name">{catLevel.level}</span>
                  <span className="pdf-sheet__level-score">{catLevel.score} pts</span>
                </div>
              </div>
            </header>

            {/* ── Datos en cápsulas pastel ── */}
            <section className="pdf-sheet__datos">
              {[
                {
                  icon: '📍',
                  label: 'Ubicación',
                  value: `${formData.location || '—'}${formData.flag ? ' ' + formData.flag : ''}`
                },
                {
                  icon: '🎂',
                  label: 'Edad',
                  value: formData.age ? `${formData.age} años` : '—'
                },
                {
                  icon: '🎨',
                  label: 'Pelaje',
                  value: (() => {
                    const patron = (formData.furPattern || '').trim()
                    const color = (formData.furColor ? getColorName(formData.furColor) : '').trim()
                    if (!patron && !color) return '—'
                    if (patron && color && patron.toLowerCase() === color.toLowerCase()) return patron
                    return [patron, color].filter(Boolean).join(' ')
                  })()
                },
                {
                  icon: '⏰',
                  label: 'Horario',
                  value: schedules.find(s => s.value === formData.schedule)?.label || formData.schedule || '—'
                },
                {
                  icon: '😴',
                  label: 'Siesta',
                  value: formData.sleepHours ? `${formData.sleepHours} h` : '—'
                },
                {
                  icon: '💰',
                  label: 'Salario',
                  value: formData.desiredSalary || '—'
                }
              ].map(dato => (
                <div className="pdf-sheet__capsule" key={`pdf-dato-${dato.label}`}>
                  <span className="pdf-sheet__capsule-icon" aria-hidden="true">{dato.icon}</span>
                  <span className="pdf-sheet__capsule-text">
                    <small>{dato.label}</small>
                    <strong>{dato.value}</strong>
                  </span>
                </div>
              ))}
            </section>

            {/* ── Sabores: raza, alimento, cazador y regalos ── */}
            {(formData.breed || formData.favoriteFood || formData.hunterLevel || (formData.gifts && formData.gifts.length > 0)) && (
              <section className="pdf-sheet__extras">
                {formData.breed && (
                  <div className="pdf-sheet__capsule pdf-sheet__capsule--slim">
                    <span className="pdf-sheet__capsule-icon" aria-hidden="true">🧬</span>
                    <span className="pdf-sheet__capsule-text">
                      <small>Raza</small>
                      <strong>{formData.breed}</strong>
                    </span>
                  </div>
                )}
                {formData.favoriteFood && (
                  <div className="pdf-sheet__capsule pdf-sheet__capsule--slim">
                    <span className="pdf-sheet__capsule-icon" aria-hidden="true">🍽️</span>
                    <span className="pdf-sheet__capsule-text">
                      <small>Alimento</small>
                      <strong>{formData.favoriteFood}</strong>
                    </span>
                  </div>
                )}
                {formData.hunterLevel && (
                  <div className="pdf-sheet__capsule pdf-sheet__capsule--slim">
                    <span className="pdf-sheet__capsule-icon" aria-hidden="true">🎯</span>
                    <span className="pdf-sheet__capsule-text">
                      <small>Cazador</small>
                      <strong>
                        {(speciesData.talentOptions.find(n => n.value === formData.hunterLevel)?.label?.replace(/^\S+\s/, '')) || formData.hunterLevel}
                      </strong>
                    </span>
                  </div>
                )}
                {Array.isArray(formData.gifts) && formData.gifts.length > 0 && (
                  <div className="pdf-sheet__capsule pdf-sheet__capsule--slim">
                    <span className="pdf-sheet__capsule-icon" aria-hidden="true">🎁</span>
                    <span className="pdf-sheet__capsule-text">
                      <small>Regalos</small>
                      <strong>{formData.gifts.map(g => `${g.emoji || '🎁'} ${g.label}`).join(' · ')}</strong>
                    </span>
                  </div>
                )}
              </section>
            )}

            <p className="pdf-sheet__statement">
              Se certifica que <strong>{formData.name || `esta mascota`}</strong> acredita{' '}
              {Array.isArray(formData.professional) ? formData.professional.length : 0} especialidades {speciesSpecialtyWord[speciesData.id] || ''}
              {' '}y {Array.isArray(formData.medals) ? formData.medals.length : 0} medallas,
              alcanzando el rango de <em>{catLevel.level}</em>.
            </p>

            {/* ── Cuerpo: profesiones | habilidades + medallas ── */}
            <section
              className={`pdf-sheet__body${
                (Array.isArray(formData.professional) ? formData.professional.length : 0) +
                (Array.isArray(formData.skills) ? formData.skills.length : 0) +
                (Array.isArray(formData.medals) ? formData.medals.length : 0) <= 5
                  ? ' pdf-sheet__body--sparse'
                  : ''
              }`}
            >
              <div className="pdf-sheet__col">
                <h2 className="pdf-sheet__h2">
                  <span aria-hidden="true">💼</span> Profesiones
                </h2>
                <div className="pdf-sheet__profs">
                  {Array.isArray(formData.professional) && formData.professional.length > 0 ? (
                    formData.professional.map((p, idx) => (
                      <div key={`pdf-prof-${p.id || idx}`} className="pdf-sheet__prof">
                        <span className="pdf-sheet__prof-icon" aria-hidden="true">{p.icon || speciesData.emoji}</span>
                        <span className="pdf-sheet__prof-name">{p.name}</span>
                        <span className="pdf-sheet__prof-lvl" aria-hidden="true">{getLevelEmoji(p.level || 1)}</span>
                      </div>
                    ))
                  ) : (
                    <p className="pdf-sheet__empty">Sin profesiones registradas</p>
                  )}
                </div>

                {activeCombo && (
                  <div className="pdf-sheet__combo">
                    <span aria-hidden="true">🔥</span> Combo: {activeCombo.result?.name}
                  </div>
                )}

                {rasgosPropios.length > 0 && (
                  <div className="pdf-sheet__rasgos">
                    <h2 className="pdf-sheet__h2">
                      <span aria-hidden="true">✨</span> Rasgos propios
                    </h2>
                    <div className="pdf-sheet__rasgos-list">
                      {rasgosPropios.map((rasgo) => (
                        <span key={`pdf-rasgo-${rasgo}`} className="pdf-sheet__rasgo">{rasgo}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="pdf-sheet__col">
                <h2 className="pdf-sheet__h2">
                  <span aria-hidden="true">⚡</span> Habilidades
                </h2>
                <div className="pdf-sheet__skills">
                  {Array.isArray(formData.skills) && formData.skills.length > 0 ? (
                    formData.skills.map((s, idx) => (
                      <div key={`pdf-skill-${s.name || idx}`} className="pdf-sheet__skill">
                        <span className="pdf-sheet__skill-icon" aria-hidden="true">{s.icon || '⭐'}</span>
                        <span className="pdf-sheet__skill-name">{s.name}</span>
                        <span className="pdf-sheet__dots" aria-hidden="true">
                          {[1, 2, 3, 4].map(n => (
                            <i key={n} className={n <= (s.level || 0) ? 'on' : ''} />
                          ))}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="pdf-sheet__empty">Sin habilidades registradas</p>
                  )}
                </div>

                <h2 className="pdf-sheet__h2">
                  <span aria-hidden="true">🏆</span> Medallas
                </h2>
                {Array.isArray(formData.medals) && formData.medals.length > 0 ? (
                  <div className="pdf-sheet__medals">
                    {formData.medals.map((m, idx) => (
                      <div key={`pdf-medal-${m.id || idx}`} className="pdf-sheet__medal">
                        <span className="pdf-sheet__medal-coin" aria-hidden="true">{m.emoji}</span>
                        <small>{m.name}</small>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="pdf-sheet__empty">Sin medallas todavía</p>
                )}
              </div>
            </section>

            </div>

            {/* ── Bloque inferior: estadísticas + pie ── */}
            <div className="pdf-sheet__bottom">
            <section className="pdf-sheet__stats">
              <div className="pdf-sheet__stat">
                <strong>{catLevel.breakdown.profesiones}</strong>
                <span>Profesiones</span>
              </div>
              <div className="pdf-sheet__stat">
                <strong>{catLevel.breakdown.habilidades}</strong>
                <span>Habilidades</span>
              </div>
              <div className="pdf-sheet__stat">
                <strong>{catLevel.breakdown.medallas}</strong>
                <span>Medallas</span>
              </div>
              <div className="pdf-sheet__stat">
                <strong>{catLevel.breakdown.combo}</strong>
                <span>Combo</span>
              </div>
            </section>

            {/* ── Pie: estampilla + firma de huella ── */}
            <footer className="pdf-sheet__foot">
              <div className="pdf-sheet__stamp">
                <span className="pdf-sheet__stamp-icon" aria-hidden="true">🐾</span>
                <span className="pdf-sheet__stamp-text">PATITASCV<br />APPROVED</span>
              </div>
              <div className="pdf-sheet__signature">
                <span className="pdf-sheet__sign-paw" aria-hidden="true">🐾</span>
                <span className="pdf-sheet__sign">
                  creado por <strong>@Jacinto.Cards</strong>
                </span>
              </div>
            </footer>

            {/* Patrocinador en la lámina (oculto mientras esté desactivado) */}
            <SponsorSlot slot={SPONSOR_SLOTS.PDF_FOOTER} variant="sheet" />
            </div>

          </div>
        </div>
      </div>
      </Portal>

      {/* ═══════════════════════════════════════════════════════
          CAPA D · Tarjeta compacta para compartir (PNG / JPG)
          Vive fuera de pantalla. Composición ordenada: cabecera
          con foto real, grilla de datos, profesiones, medallas y
          pie con la firma. Sin color-mix ni backdrop-filter.
          ═══════════════════════════════════════════════════════ */}
      <Portal>
        <div
          ref={shareCardRef}
          aria-hidden="true"
          className={`share-card share-card--${shareRatio}`}
          style={{
            '--sc-bg': shareTone.bg,
            '--sc-bg2': shareTone.bg2,
            '--sc-accent': shareTone.accent,
            '--sc-ink': shareTone.ink,
            '--sc-soft': shareTone.soft
          }}
        >
          <div className="share-card__inner">
            {/* ── Cabecera: foto + identidad ── */}
            <header className="share-card__head">
              <div className="share-card__avatar">
                {(formData.photoPreview || formData.foto_url) ? (
                  <img
                    src={formData.photoPreview || formData.foto_url}
                    alt=""
                    crossOrigin="anonymous"
                    style={{ objectPosition: fotoEncuadre }}
                  />
                ) : (
                  <span aria-hidden="true">{speciesData.emoji}</span>
                )}
              </div>

              <div className="share-card__ident">
                <p className="share-card__kicker">PatitasCV</p>
                <h2 className="share-card__name">{formData.name || speciesData.label}</h2>
                {formData.alias && (
                  <p className="share-card__alias">{formData.alias}</p>
                )}
                <p className="share-card__subtitle">{speciesData.credentialSubtitle}</p>
                <span className="share-card__level">
                  <span aria-hidden="true">{catLevel.levelIcon}</span> {catLevel.level}
                  <em>· {catLevel.score} pts</em>
                </span>
              </div>
            </header>

            {formData.giftMode && (
              <p className="sc-gift">
                <span aria-hidden="true">🎁</span>
                {formData.giftTo ? <> Para <strong>{formData.giftTo}</strong></> : ' Un regalo con bigotes'}
                {formData.giftFrom ? <> · {formData.giftFrom}</> : null}
              </p>
            )}

            {Array.isArray(formData.quirks) && formData.quirks.length > 0 && (
              <p className="sc-quirks">
                <span aria-hidden="true">🦸</span> {formData.quirks.join(' · ')}
              </p>
            )}

            {formData.familyMode && (
              <p className="sc-family">
                <span aria-hidden="true">💞</span> En dupla con <strong>{formData.familyPartnerName || 'su compañero'}</strong>
                {formData.familyNote ? <> · {formData.familyNote}</> : null}
              </p>
            )}

            {esEmbajador && !readOnly && (
              <p className="sc-embajador">
                <span aria-hidden="true">🏅</span> Embajador de Patitas
              </p>
            )}

            {/* ── Grilla de datos ── */}
            <section className="share-card__grid">
              {[
                { icon: '📍', label: 'Ubicación', value: `${formData.location || '—'}${formData.flag ? ' ' + formData.flag : ''}` },
                { icon: '🎂', label: 'Edad', value: formData.age ? `${formData.age} años` : '—' },
                { icon: '🎨', label: 'Pelaje', value: (() => {
                  const patron = (formData.furPattern || '').trim()
                  const color = (formData.furColor ? getColorName(formData.furColor) : '').trim()
                  if (!patron && !color) return '—'
                  if (patron && color && patron.toLowerCase() === color.toLowerCase()) return patron
                  return [patron, color].filter(Boolean).join(' ')
                })() },
                { icon: '🧬', label: 'Raza', value: formData.breed || '—' },
                { icon: '🍽️', label: 'Alimento', value: formData.favoriteFood || '—' },
                { icon: speciesData.talentIcon, label: speciesData.talentShort, value: (speciesData.talentOptions.find(n => n.value === formData.hunterLevel)?.label?.replace(/^\S+\s/, '')) || formData.hunterLevel || '—' },
                { icon: '⏰', label: 'Horario', value: (schedules.find(s => s.value === formData.schedule)?.label?.replace(/^\S+\s/, '')) || formData.schedule || '—' },
                { icon: '💰', label: 'Salario', value: formData.desiredSalary || '—' }
              ].map((dato) => (
                <div className="share-card__cell" key={`sc-${dato.label}`}>
                  <span className="share-card__cell-icon" aria-hidden="true">{dato.icon}</span>
                  <span className="share-card__cell-text">
                    <small>{dato.label}</small>
                    <strong>{dato.value}</strong>
                  </span>
                </div>
              ))}
            </section>

            {/* ── Profesiones + medallas ── */}
            <section className="share-card__cols">
              <div className="share-card__block">
                <h3>💼 Profesiones</h3>
                {Array.isArray(formData.professional) && formData.professional.length > 0 ? (
                  <ul className="share-card__list">
                    {formData.professional.slice(0, 3).map((p) => (
                      <li key={`sc-pro-${p.id}`}>
                        <span aria-hidden="true">{p.icon}</span> {p.name}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="share-card__empty">Sin profesiones todavía</p>
                )}
              </div>

              <div className="share-card__block">
                <h3>🏆 Medallas</h3>
                {Array.isArray(formData.medals) && formData.medals.length > 0 ? (
                  <ul className="share-card__chips">
                    {formData.medals.slice(0, 6).map((m) => (
                      <li key={`sc-med-${m.id}`}>
                        <span aria-hidden="true">{m.icon || '🏅'}</span> {m.name}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="share-card__empty">Sin medallas todavía</p>
                )}
              </div>
            </section>

            {/* ── Declaración viva ── */}
            <p className="share-card__statement">
              Se certifica que <strong>{formData.name || 'esta mascota'}</strong> acredita{' '}
              {Array.isArray(formData.professional) ? formData.professional.length : 0} especialidades{' '}
              {speciesData.credentialLabel.toLowerCase().includes('mascota') ? 'de mascota' : speciesData.levelWord.toLowerCase() === 'gatuno' ? 'felinas' : speciesData.levelWord.toLowerCase() === 'perruno' ? 'caninas' : speciesData.levelWord.toLowerCase() === 'plumífero' ? 'aladas' : 'de mascota'}{' '}
              y {Array.isArray(formData.medals) ? formData.medals.length : 0} medallas,
              alcanzando el rango de <strong>{catLevel.level}</strong>.
            </p>

            {/* ── Pie con firma ── */}
            <footer className="share-card__foot">
              <span className="share-card__stamp">
                <span aria-hidden="true">🐾</span> PATITASCV
              </span>
              <span className="share-card__sign">
                creado por <strong>@Jacinto.Cards</strong>
              </span>
            </footer>
          </div>
        </div>
      </Portal>

      {/* ═══════════════════════════════════════════════════════
          DNI · lámina imprimible (frente + dorso) fuera de pantalla
          ═══════════════════════════════════════════════════════ */}
      <Portal>
        <div ref={dniPrintRef} aria-hidden="true" className="dni-print">
          <header className="dni-print__head">
            <span className="dni-print__brand">🐾 PatitasCV</span>
            <span className="dni-print__title">
              DNI de Mascota · {formData.name || 'sin nombre'} · {formData.registryId || 'sin registro'}
            </span>
          </header>

          <DniFace side="front" formData={formData} speciesData={speciesData} variante="dni-face--print" />
          <DniFace side="back" formData={formData} speciesData={speciesData} variante="dni-face--print" />

          <footer className="dni-print__foot">
            Recortá por la línea punteada · credencial simpática sin validez oficial
          </footer>
        </div>
      </Portal>

      {/* ═══════════════════════════════════════════════════════
          EXTRAS · tarjeta de "Lo que realmente hace"
          Misma base .share-card (fuera de pantalla, colores planos)
          ═══════════════════════════════════════════════════════ */}
      <Portal>
        <div
          ref={realidadCardRef}
          aria-hidden="true"
          className="share-card share-card--4x5 share-card--realidad"
          style={{
            '--sc-bg': shareTone.bg,
            '--sc-bg2': shareTone.bg2,
            '--sc-accent': shareTone.accent,
            '--sc-ink': shareTone.ink,
            '--sc-soft': shareTone.soft
          }}
        >
          <div className="share-card__inner sc-real__inner">
            <p className="sc-real__kicker">LO QUE REALMENTE HACE</p>

            <h2 className="sc-real__title">{realidad.titular}</h2>

            <p className="sc-real__who">
              <span className="sc-real__emoji" aria-hidden="true">{realidad.emoji}</span>
              {realidad.nombre}
            </p>

            <ul className="sc-real__list">
              {realidad.frases.map((frase, i) => (
                <li key={`sc-real-${i}`}>{frase}</li>
              ))}
            </ul>

            <footer className="share-card__foot sc-real__foot">
              <span className="share-card__stamp">
                <span aria-hidden="true">🐾</span> PATITASCV
              </span>
              <span className="share-card__sign">
                creado por <strong>@Jacinto.Cards</strong>
              </span>
            </footer>
          </div>
        </div>
      </Portal>

      {/* ═══════════════════════════════════════════════════════
          EXTRAS · tarjeta de la Batalla de Patitas
          ═══════════════════════════════════════════════════════ */}
      <Portal>
        <div
          ref={batallaCardRef}
          aria-hidden="true"
          className="share-card share-card--4x5 share-card--batalla"
          style={{
            '--sc-bg': shareTone.bg,
            '--sc-bg2': shareTone.bg2,
            '--sc-accent': shareTone.accent,
            '--sc-ink': shareTone.ink,
            '--sc-soft': shareTone.soft
          }}
        >
          <div className="share-card__inner sc-bat__inner">
            <header className="sc-bat__head">
              <p className="sc-bat__kicker">BATALLA DE PATITAS</p>
              <h2 className="sc-bat__cat">
                <span aria-hidden="true">{batalla.categoria.emoji}</span> {batalla.categoria.label}
              </h2>
            </header>

            <div className={`sc-bat__duel sc-bat__duel--${batalla.ganador}`}>
              <div className="sc-bat__side">
                <span className="sc-bat__emoji" aria-hidden="true">{batalla.a.emoji}</span>
                <span className="sc-bat__name">{batalla.a.nombre}</span>
                <span className="sc-bat__score">
                  {batalla.a.score}
                  <small> {batalla.categoria.unidad}</small>
                </span>
                <span className="sc-bat__bar" aria-hidden="true">
                  <span className="sc-bat__bar-fill" style={{ width: `${batalla.a.pct}%` }} />
                </span>
              </div>

              <span className="sc-bat__vs" aria-hidden="true">VS</span>

              <div className="sc-bat__side">
                <span className="sc-bat__emoji" aria-hidden="true">{batalla.b.emoji}</span>
                <span className="sc-bat__name">{batalla.b.nombre}</span>
                <span className="sc-bat__score">
                  {batalla.b.score}
                  <small> {batalla.categoria.unidad}</small>
                </span>
                <span className="sc-bat__bar" aria-hidden="true">
                  <span className="sc-bat__bar-fill" style={{ width: `${batalla.b.pct}%` }} />
                </span>
              </div>
            </div>

            <p className="sc-bat__verdict">{batalla.veredicto}</p>

            <footer className="share-card__foot sc-bat__foot">
              <span className="share-card__stamp">
                <span aria-hidden="true">🐾</span> PATITASCV
              </span>
              <span className="share-card__sign">
                creado por <strong>@Jacinto.Cards</strong>
              </span>
            </footer>
          </div>
        </div>
      </Portal>

      {/* ═══════════════════════════════════════════════════════
          EMPLEADO DEL MES · diploma para compartir
          ═══════════════════════════════════════════════════════ */}
      <Portal>
        <div
          ref={empleadoCardRef}
          aria-hidden="true"
          className={`share-card share-card--4x5 share-card--empleado share-card--empleado-${empleado.rango}`}
          style={{
            '--sc-bg': shareTone.bg,
            '--sc-bg2': shareTone.bg2,
            '--sc-accent': shareTone.accent,
            '--sc-ink': shareTone.ink,
            '--sc-soft': shareTone.soft
          }}
        >
          <div className="share-card__inner sc-emp__inner">
            <header className="sc-emp__head">
              <p className="sc-emp__kicker">PATITASCV · DIPLOMA</p>
              <h2 className="sc-emp__title">EMPLEADO DEL MES</h2>
              <p className="sc-emp__month">{empleado.mes.nombre} {empleado.mes.anio}</p>
            </header>

            <div className="sc-emp__medal" aria-hidden="true">🏆</div>

            <p className="sc-emp__name">
              <span aria-hidden="true">{speciesData.emoji}</span> {formData.name || 'Tu mascota'}
            </p>

            <p className="sc-emp__rank">{empleado.titulo}</p>
            <p className="sc-emp__reason">{empleado.motivo}</p>

            <div className="sc-emp__stats">
              <span><strong>{empleado.score}</strong> pts</span>
              <span><strong>{Array.isArray(formData.medals) ? formData.medals.length : 0}</strong> medallas</span>
              <span><strong>{Array.isArray(formData.professional) ? formData.professional.length : 0}</strong> profesiones</span>
            </div>

            {formData.giftMode && (
              <p className="sc-gift">
                <span aria-hidden="true">🎁</span>
                {formData.giftTo ? <> Para <strong>{formData.giftTo}</strong></> : ' Un regalo con bigotes'}
                {formData.giftFrom ? <> · {formData.giftFrom}</> : null}
              </p>
            )}

            {Array.isArray(formData.quirks) && formData.quirks.length > 0 && (
              <p className="sc-quirks">
                <span aria-hidden="true">🦸</span> {formData.quirks.join(' · ')}
              </p>
            )}

            {formData.familyMode && (
              <p className="sc-family">
                <span aria-hidden="true">💞</span> En dupla con <strong>{formData.familyPartnerName || 'su compañero'}</strong>
                {formData.familyNote ? <> · {formData.familyNote}</> : null}
              </p>
            )}

            {esEmbajador && !readOnly && (
              <p className="sc-embajador">
                <span aria-hidden="true">🏅</span> Embajador de Patitas
              </p>
            )}

            <footer className="share-card__foot sc-emp__foot">
              <span className="share-card__stamp">
                <span aria-hidden="true">🐾</span> PATITASCV
              </span>
              <span className="share-card__sign">
                creado por <strong>@Jacinto.Cards</strong>
              </span>
            </footer>
          </div>
        </div>
      </Portal>

      {/* ═══════════════════════════════════════════════════════
          MODO PAREJA / FAMILIA · tarjeta de la dupla
          ═══════════════════════════════════════════════════════ */}
      <Portal>
        <div
          ref={familiaCardRef}
          aria-hidden="true"
          className="share-card share-card--4x5 share-card--familia"
          style={{
            '--sc-bg': shareTone.bg,
            '--sc-bg2': shareTone.bg2,
            '--sc-accent': shareTone.accent,
            '--sc-ink': shareTone.ink,
            '--sc-soft': shareTone.soft
          }}
        >
          <div className="share-card__inner sc-fam__inner">
            <header className="sc-fam__head">
              <p className="sc-fam__kicker">EN DUPLA</p>
              <h2 className="sc-fam__title">PAREJA DE PATITAS</h2>
            </header>

            <div className="sc-fam__duo">
              <div className="sc-fam__pet">
                <span className="sc-fam__emoji" aria-hidden="true">{speciesData.emoji}</span>
                <span className="sc-fam__name">{formData.name || 'Tu mascota'}</span>
              </div>

              <span className="sc-fam__heart" aria-hidden="true">💞</span>

              <div className="sc-fam__pet">
                <span className="sc-fam__emoji" aria-hidden="true">
                  {getSpeciesData(formData.familyPartnerSpecies || 'gato').emoji}
                </span>
                <span className="sc-fam__name">{formData.familyPartnerName || 'Su compañero'}</span>
              </div>
            </div>

            <p className="sc-fam__note">
              {formData.familyNote || 'Socios en siestas y travesuras.'}
            </p>

            {Array.isArray(formData.quirks) && formData.quirks.length > 0 && (
              <p className="sc-fam__quirks">🦸 {formData.quirks.join(' · ')}</p>
            )}

            <footer className="share-card__foot sc-fam__foot">
              <span className="share-card__stamp">
                <span aria-hidden="true">🐾</span> PATITASCV
              </span>
              <span className="share-card__sign">
                creado por <strong>@Jacinto.Cards</strong>
              </span>
            </footer>
          </div>
        </div>
      </Portal>

      {/* ═══════════════════════════════════════════════════════
          PACK IMPRESO Y ENVÍO · simulador (portal + Escape)
          ═══════════════════════════════════════════════════════ */}
      {showPackModal && (
        <Portal>
          <div className="modal-overlay" onClick={() => setShowPackModal(false)}>
            <div
              className="modal pack-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="pack-modal-title"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="modal-close"
                onClick={() => setShowPackModal(false)}
                aria-label="Cerrar simulador de pack"
              >
                ✕
              </button>

              <h3 id="pack-modal-title" className="pack-modal__title">🖨️ Pack impreso y envío</h3>
              <p className="pack-modal__sub">
                Elegí el pack y la zona. Sin pasarela de pago: cerramos por WhatsApp.
              </p>

              <fieldset className="pack-modal__group">
                <legend>1 · Elegí tu pack</legend>
                {PACKS_IMPRESOS.map((pack) => (
                  <button
                    key={pack.id}
                    type="button"
                    className={`pack-opt${packId === pack.id ? ' is-active' : ''}`}
                    aria-pressed={packId === pack.id}
                    onClick={() => setPackId(pack.id)}
                  >
                    <span className="pack-opt__emoji" aria-hidden="true">{pack.emoji}</span>
                    <span className="pack-opt__body">
                      <strong>{pack.nombre}</strong>
                      <span>{pack.detalle}</span>
                    </span>
                    <span className="pack-opt__price">{formatearPrecio(pack.precio)}</span>
                  </button>
                ))}
              </fieldset>

              <fieldset className="pack-modal__group">
                <legend>2 · ¿Dónde lo enviamos?</legend>
                <div className="pack-zonas">
                  {ZONAS_ENVIO.map((zona) => (
                    <button
                      key={zona.id}
                      type="button"
                      className={`pack-zona${zonaId === zona.id ? ' is-active' : ''}`}
                      aria-pressed={zonaId === zona.id}
                      onClick={() => setZonaId(zona.id)}
                    >
                      <span className="pack-zona__name">
                        <span aria-hidden="true">{zona.emoji}</span> {zona.nombre}
                      </span>
                      <small className="pack-zona__detail">{zona.detalle}</small>
                      <strong className="pack-zona__price">{formatearPrecio(zona.precio)}</strong>
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="pack-total" aria-live="polite">
                <div className="pack-total__row">
                  <span>Pack / impresión</span>
                  <span>{formatearPrecio(packElegido.precio)}</span>
                </div>
                <div className="pack-total__row">
                  <span>Envío — {zonaElegida.nombre}</span>
                  <span>{formatearPrecio(zonaElegida.precio)}</span>
                </div>
                <div className="pack-total__row pack-total__row--sum">
                  <span>Total estimado</span>
                  <span>{formatearPrecio(totalPedido)}</span>
                </div>
              </div>

              <div className="pack-modal__actions">
                <button type="button" className="btn btn-secondary" onClick={copiarResumenPedido}>
                  📋 Copiar resumen
                </button>
                <button type="button" className="btn btn-primary" onClick={abrirWhatsAppPedido}>
                  💬 Pedir por WhatsApp
                </button>
              </div>

              <p className="pack-modal__note">
                Precios de referencia en pesos. El diseño ya está incluido; confirmamos stock y envío por WhatsApp.
              </p>
            </div>
          </div>
        </Portal>
      )}

      {/* Modal de compartir (en portal → centrado real en el viewport) */}
      {showShareModal && (
        <Portal>
          <div className="modal-overlay" onClick={() => setShowShareModal(false)}>
            <div
              className="modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="share-modal-title"
              onClick={e => e.stopPropagation()}
            >
            <button
              className="modal-close"
              onClick={() => setShowShareModal(false)}
              aria-label="Cerrar compartir CV"
            >
              ✕
            </button>

            <h2
              id="share-modal-title"
              style={{
              fontFamily: 'var(--font-family-heading)',
              textAlign: 'center',
              marginBottom: 'var(--spacing-xl)',
              color: 'var(--text-1)',
              fontSize: 'var(--font-size-xl)'
            }}>
              📤 Compartir CV
            </h2>

            {previewImage && (
              <div className="share-card">
                <img
                  src={previewImage}
                  alt="CV Share"
                  className="download-image"
                />
              </div>
            )}

            <div style={{ marginBottom: 'var(--spacing-lg)' }}>
              <h4 style={{ marginBottom: 'var(--spacing-sm)', color: 'var(--text-1)' }}>Texto sugerido:</h4>
              <div className="share-text" style={{
                background: 'var(--gradient-cats-cafe)',
                padding: 'var(--spacing-lg)',
                borderRadius: 'var(--radius-md)',
                fontFamily: 'Plus Jakarta Sans, Inter, monospace',
                fontSize: 'var(--font-size-sm)',
                margin: '0.5rem 0',
                wordBreak: 'break-all',
                textAlign: 'left',
                border: '1px solid var(--color-border-medium)'
              }}>
                {shareText}
              </div>
            </div>

            <div className="afinidad" aria-label="Afinidad entre el humano y la mascota">
              <p className="afinidad__kicker">🐾 ¿Qué tan parecido sos a tu mascota?</p>
              <div className="afinidad__head">
                <strong className="afinidad__pct">{afinidadHumano.pct}%</strong>
                <span className="afinidad__titulo">{afinidadHumano.tramo.titulo}</span>
              </div>
              <span className="afinidad__bar" aria-hidden="true">
                <span className="afinidad__fill" style={{ width: `${afinidadHumano.pct}%` }} />
              </span>
              <p className="afinidad__frase">{afinidadHumano.tramo.frase}</p>
              <button type="button" className="btn btn-secondary afinidad__share" onClick={compartirAfinidad}>
                🔗 Compartir afinidad
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
              <button
                className="btn"
                onClick={handleShareToSocial}
                style={{
                  background: 'var(--accent)',
                  borderColor: 'var(--accent-hover)',
                  color: 'var(--on-accent)'
                }}
              >
                {readOnly ? '🔒 Publicar (requiere cuenta)' : `${speciesData.emoji} Compartir en Muro Social`}
              </button>

              <button
                className="btn btn-secondary"
                onClick={invitarConSuBicho}
              >
                🐾 Invitar con su bicho
              </button>

              <button
                className="btn"
                onClick={copyToClipboard}
                style={{
                  background: 'var(--color-accent-secondary)',
                  borderColor: 'var(--color-accent-secondary-dark)',
                  color: 'var(--on-accent)'
                }}
              >
                📋 Copiar texto
              </button>

              <button
                className="btn"
                onClick={downloadImage}
                style={{
                  background: 'var(--accent)',
                  borderColor: 'var(--accent-hover)',
                  color: 'var(--on-accent)'
                }}
              >
                📥 Descargar imagen
              </button>

              <button
                className="btn btn-secondary"
                onClick={() => setShowShareModal(false)}
              >
                ✕ Cerrar
              </button>
            </div>

            <div style={{
              textAlign: 'center',
              marginTop: 'var(--spacing-xl)',
              padding: 'var(--spacing-sm)',
              fontSize: 'var(--font-size-xs)',
              color: 'var(--color-text-secondary)'
            }}>
              <p style={{ margin: '0.25rem 0' }}>Comparte su credencial con el mundo 🐾</p>
            </div>
          </div>
          </div>
        </Portal>
      )}

      {/* Aviso discreto de instalación PWA (solo después de exportar y fuera de la vitrina) */}
      {installBanner && !readOnly && (
        <div className="install-banner" role="status" aria-live="polite">
          <span className="install-banner__icon" aria-hidden="true">📲</span>
          <div className="install-banner__body">
            <p className="install-banner__title">Llevá PatitasCV en el bolsillo</p>
            <p className="install-banner__text">
              {installEvent
                ? 'Instalala y abrí la credencial desde tu pantalla de inicio.'
                : 'En el menú del navegador elegí “Agregar a pantalla de inicio”.'}
            </p>
          </div>
          <div className="install-banner__actions">
            {installEvent ? (
              <button type="button" className="btn btn-primary install-banner__btn" onClick={instalarApp}>
                📲 Instalar app
              </button>
            ) : null}
            <button
              type="button"
              className="install-banner__close"
              onClick={cerrarSugerenciaInstalacion}
              aria-label="Cerrar aviso de instalación"
            >
              ✕
            </button>
          </div>
        </div>
      )}
      {/* Selector de descarga con formato y relación de aspecto (en portal) */}
      {showDownloadSelector && (
        <Portal>
        <div className="modal-overlay" onClick={() => setShowDownloadSelector(false)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="download-modal-title"
            onClick={e => e.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setShowDownloadSelector(false)}
              aria-label="Cerrar selector de descarga"
            >
              ✕
            </button>

            <h2
              id="download-modal-title"
              style={{
              fontFamily: 'var(--font-family-heading)',
              textAlign: 'center',
              marginBottom: 'var(--spacing-xl)',
              color: 'var(--text-1)',
              fontSize: 'var(--font-size-xl)'
            }}>
              📥 Descargar CV
            </h2>

            {/* Formato */}
            <div style={{ marginBottom: 'var(--spacing-lg)' }}>
              <div style={{
                fontFamily: 'var(--font-family-heading)',
                fontSize: 'var(--font-size-xs)',
                fontWeight: 600,
                color: 'var(--accent)',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                display: 'block',
                marginBottom: 'var(--spacing-sm)'
              }}>
                📄 Formato
              </div>
              <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
                {['PNG', 'JPG', 'PDF'].map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setSelectedFormat(fmt)}
                    style={{
                      flex: 1,
                      padding: 'var(--spacing-sm) var(--spacing-md)',
                      borderRadius: 'var(--radius-md)',
                      border: `2px solid ${selectedFormat === fmt ? 'var(--accent)' : 'var(--border-strong)'}`,
                      background: selectedFormat === fmt ? 'var(--accent)' : 'var(--surface-0)',
                      color: selectedFormat === fmt ? 'var(--on-accent)' : 'var(--text-1)',
                      cursor: 'pointer',
                      fontSize: 'var(--font-size-sm)',
                      fontWeight: 500,
                      fontFamily: 'var(--font-family-heading)'
                    }}
                  >
                    {fmt === 'PDF' ? 'PDF' : fmt}
                  </button>
                ))}
              </div>
            </div>

            {/* Tamaño de hoja (solo PDF) */}
            {selectedFormat === 'PDF' && (
              <div style={{ marginBottom: 'var(--spacing-lg)' }}>
                <div style={{
                  fontFamily: 'var(--font-family-heading)',
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 600,
                  color: 'var(--accent)',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  display: 'block',
                  marginBottom: 'var(--spacing-sm)'
                }}>
                  📄 Tamaño de hoja
                </div>
                <div style={{ display: 'flex', gap: 'var(--spacing-sm)', flexWrap: 'wrap' }}>
                  {[
                    { id: 'a5', label: 'A5 · Tarjetita' },
                    { id: 'a4', label: 'A4 · Estándar' },
                    { id: 'a3', label: 'A3 · Diploma' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPdfSize(opt.id)}
                      aria-pressed={pdfSize === opt.id}
                      style={{
                        flex: '1 1 120px',
                        padding: 'var(--spacing-sm) var(--spacing-md)',
                        borderRadius: 'var(--radius-md)',
                        border: `2px solid ${pdfSize === opt.id ? 'var(--accent)' : 'var(--border-strong)'}`,
                        background: pdfSize === opt.id ? 'var(--accent)' : 'var(--surface-0)',
                        color: pdfSize === opt.id ? 'var(--on-accent)' : 'var(--text-1)',
                        cursor: 'pointer',
                        fontSize: 'var(--font-size-sm)',
                        fontWeight: 500,
                        fontFamily: 'var(--font-family-heading)'
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Orientación / Relación de aspecto */}
            <div style={{ marginBottom: 'var(--spacing-lg)' }}>
              <div style={{
                fontFamily: 'var(--font-family-heading)',
                fontSize: 'var(--font-size-xs)',
                fontWeight: 600,
                color: 'var(--accent)',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                display: 'block',
                marginBottom: 'var(--spacing-sm)'
              }}>
                {selectedFormat === 'PDF'
                  ? '📐 Orientación A4'
                  : '📐 Relación de Aspecto'}
              </div>
              <div style={{ display: 'flex', gap: 'var(--spacing-sm)', flexWrap: 'wrap' }}>
                {selectedFormat === 'PDF'
                  ? ['Vertical', 'Horizontal'].map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setSelectedAspect(opt)}
                        style={{
                          padding: 'var(--spacing-sm) var(--spacing-md)',
                          borderRadius: 'var(--radius-md)',
                          border: `2px solid ${selectedAspect === opt ? 'var(--accent)' : 'var(--border-strong)'}`,
                          background: selectedAspect === opt ? 'var(--accent)' : 'var(--surface-0)',
                          color: selectedAspect === opt ? 'var(--on-accent)' : 'var(--text-1)',
                          cursor: 'pointer',
                          fontSize: 'var(--font-size-sm)',
                          fontWeight: 500,
                          fontFamily: 'var(--font-family-heading)'
                        }}
                      >
                        {opt}
                      </button>
                    ))
                  : ['natural', '1:1', '4:5', '9:16', '16:9'].map((opt) => {
                      const labels = {
                        natural: 'Natural',
                        '1:1': '1:1',
                        '4:5': '4:5',
                        '9:16': '9:16',
                        '16:9': '16:9'
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setSelectedAspect(opt)}
                          style={{
                            padding: 'var(--spacing-sm) var(--spacing-md)',
                            borderRadius: 'var(--radius-md)',
                            border: `2px solid ${selectedAspect === opt ? 'var(--accent)' : 'var(--border-strong)'}`,
                            background: selectedAspect === opt ? 'var(--accent)' : 'var(--surface-0)',
                            color: selectedAspect === opt ? 'var(--on-accent)' : 'var(--text-1)',
                            cursor: 'pointer',
                            fontSize: 'var(--font-size-sm)',
                            fontWeight: 500,
                            fontFamily: 'var(--font-family-heading)'
                          }}
                        >
                          {labels[opt]}
                        </button>
                      )
                    })}
              </div>
            </div>

            {/* Paleta / tono de la pieza exportable (PDF + PNG/JPG) */}
            <div style={{ marginBottom: 'var(--spacing-lg)' }}>
              <div style={{
                fontFamily: 'var(--font-family-heading)',
                fontSize: 'var(--font-size-xs)',
                fontWeight: 600,
                color: 'var(--accent)',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                display: 'block',
                marginBottom: 'var(--spacing-sm)'
              }}>
                🎨 Paleta de la pieza
              </div>
              <div
                role="group"
                aria-label="Paleta de color para la descarga"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(104px, 1fr))',
                  gap: '8px',
                  maxHeight: '190px',
                  overflowY: 'auto',
                  paddingRight: '4px',
                  WebkitOverflowScrolling: 'touch'
                }}
              >
                {/* Auto: hereda el fondo elegido para el CV */}
                {(() => {
                  const activo = selectedExportTone === 'auto'
                  return (
                    <button
                      type="button"
                      onClick={() => setSelectedExportTone('auto')}
                      aria-pressed={activo}
                      title="Usa el fondo elegido para la tarjeta del CV"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        minHeight: '44px',
                        padding: '6px 8px',
                        borderRadius: 'var(--radius-md)',
                        border: `2px solid ${activo ? 'var(--accent)' : 'var(--border-strong)'}`,
                        background: activo ? 'var(--accent-soft)' : 'var(--surface-0)',
                        color: activo ? 'var(--accent)' : 'var(--text-1)',
                        cursor: 'pointer',
                        fontFamily: 'var(--font-family-heading)',
                        fontSize: '11px',
                        fontWeight: 600,
                        textAlign: 'left',
                        lineHeight: 1.15
                      }}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          flex: '0 0 auto',
                          width: '18px',
                          height: '18px',
                          borderRadius: '50%',
                          background: `linear-gradient(135deg, ${shareTone.bg} 0%, ${shareTone.accent} 100%)`,
                          border: '2px solid rgba(255,255,255,0.7)',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                        }}
                      />
                      <span>Auto<br />fondo del CV</span>
                    </button>
                  )
                })()}

                {PALETTES.map(p => {
                  const activo = selectedExportTone === p.id
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedExportTone(p.id)}
                      aria-pressed={activo}
                      title={p.description}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        minHeight: '44px',
                        padding: '6px 8px',
                        borderRadius: 'var(--radius-md)',
                        border: `2px solid ${activo ? p.sheet.accent : 'var(--border-strong)'}`,
                        background: activo ? p.sheet.page1 : 'var(--surface-0)',
                        color: activo ? p.sheet.ink : 'var(--text-1)',
                        cursor: 'pointer',
                        fontFamily: 'var(--font-family-heading)',
                        fontSize: '11px',
                        fontWeight: 600,
                        textAlign: 'left',
                        lineHeight: 1.15
                      }}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          flex: '0 0 auto',
                          width: '18px',
                          height: '18px',
                          borderRadius: '50%',
                          background: `linear-gradient(135deg, ${p.sheet.ribbon1} 0%, ${p.sheet.ribbon2} 100%)`,
                          border: '2px solid rgba(255,255,255,0.7)',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                        }}
                      />
                      <span>{p.label}</span>
                    </button>
                  )
                })}
              </div>
              <p style={{
                margin: '6px 0 0',
                fontSize: '11px',
                color: 'var(--text-3)',
                lineHeight: 1.35
              }}>
                Se aplica al PDF A4 (vertical u horizontal) y a las tarjetas PNG / JPG.
                Los textos conservan contraste alto al imprimir.
              </p>
            </div>

            {/* Vista previa final antes de descargar */}
            <div className={'dl-preview' + (previewReal ? ' is-real' : '')} onContextMenu={(e) => e.preventDefault()}>
              <div ref={previewHostRef} className="dl-preview__real" aria-hidden="true" />
              <p className="dl-preview__label">
                👁️ Vista previa {selectedFormat === 'PDF' ? `· PDF ${pdfSize.toUpperCase()}` : `· ${selectedFormat}`}
                {selectedFormat === 'PDF' ? ` ${selectedAspect === 'Horizontal' ? 'Horizontal' : 'Vertical'}` : ` · ${selectedAspect === 'natural' ? 'Natural' : selectedAspect}`}
              </p>
              <div
                className={`dl-preview__sheet${selectedFormat === 'PDF' ? ` dl-preview__sheet--${pdfSize}` : ''}${selectedAspect === 'Horizontal' ? ' is-landscape' : ''}${selectedFormat !== 'PDF' ? ` dl-preview__sheet--${String(selectedAspect === 'natural' ? '4x5' : selectedAspect).replace(':', 'x')}` : ''}`}
                style={selectedFormat === 'PDF' ? undefined : { background: `linear-gradient(160deg, ${shareTone.bg || '#eef4ff'} 0%, ${shareTone.bg2 || shareTone.bg || '#dde9ff'} 100%)` }}
              >
                {formData.photoPreview || formData.foto_url ? (
                  <img
                    className="dl-preview__photo"
                    src={formData.photoPreview || formData.foto_url}
                    alt=""
                    style={{ objectPosition: fotoEncuadre }}
                    draggable={false}
                  />
                ) : (
                  <span className="dl-preview__emoji" aria-hidden="true">{speciesData.emoji}</span>
                )}
                <span className="dl-preview__name">{formData.name || 'Tu mascota'}</span>
                <span className="dl-preview__role">
                  {speciesData.label}{formData.breed ? ` · ${formData.breed}` : ''}
                </span>
                <span className="dl-preview__medals" aria-hidden="true">
                  {'★'.repeat(Math.min(5, Array.isArray(formData.medals) ? formData.medals.length : 0)) || '—'}
                </span>
                <span className="dl-preview__badge">{selectedFormat === 'PDF' ? `${pdfSize.toUpperCase()} ${selectedAspect === 'Horizontal' ? 'H' : 'V'}` : selectedFormat}</span>
              </div>
              <p className="dl-preview__hint">
                Así se verá el archivo. Se descarga con la foto encuadrada como la elegiste.
              </p>
            </div>

            {/* Botón de ejecutar descarga */}
            <button
              type="button"
              onClick={handleDownloadExecute}
              style={{
                width: '100%',
                padding: 'var(--spacing-md)',
                borderRadius: 'var(--radius-md)',
                border: 'none',
                background: 'var(--accent)',
                color: 'var(--on-accent)',
                fontSize: 'var(--font-size-base)',
                fontWeight: 600,
                fontFamily: 'var(--font-family-heading)',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              {readOnly ? '🔒 Descargar (requiere cuenta)' : '⬇️ Descargar archivo'}
            </button>

            {/* Patrocinador del modal (oculto mientras esté desactivado) */}
            <SponsorSlot slot={SPONSOR_SLOTS.DOWNLOAD_MODAL} variant="modal" />
          </div>
        </div>
        </Portal>
      )}
      
    </>
  )
}

export default CVPreview
