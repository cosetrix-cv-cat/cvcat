// ============================================================
// MiauCV · Configuración de patrocinadores
// ------------------------------------------------------------
// Estructura lista para activar en el futuro marcas de alimento
// para mascotas, pet shops o veterinarias.
//
// ⚠️ POR DEFECTO ESTÁ DESACTIVADO (`enabled: false`): mientras
// siga así, <SponsorSlot /> no renderiza absolutamente nada y la
// lámina PDF queda exactamente igual que sin patrocinadores.
//
// Para activar un patrocinio basta con:
//   1. Poner `enabled: true` en `sponsorsConfig`.
//   2. Rellenar el slot correspondiente en `sponsorsConfig.slots`.
// No hace falta tocar ningún componente.
// ============================================================

/**
 * @typedef {Object} Sponsor
 * @property {string} id           Identificador interno estable.
 * @property {string} name         Nombre de la marca (texto visible).
 * @property {string} tagline      Lema corto (una línea).
 * @property {string} url          Enlace de destino (https://…).
 * @property {string} [coupon]     Código de descuento opcional.
 * @property {'download-modal'|'pdf-footer'|'app-footer'} location
 *                                 Dónde se muestra el patrocinio.
 * @property {string} [accent]     Color de acento (hex) opcional.
 * @property {string} [emoji]      Emoji identificativo opcional.
 */

/** Slots disponibles en la app */
export const SPONSOR_SLOTS = {
  DOWNLOAD_MODAL: 'download-modal',
  PDF_FOOTER: 'pdf-footer',
  APP_FOOTER: 'app-footer'
}

/**
 * Configuración central. `enabled: false` apaga TODOS los slots.
 * @type {{ enabled: boolean, slots: Record<string, Sponsor|null> }}
 */
export const sponsorsConfig = {
  enabled: false,
  slots: {
    [SPONSOR_SLOTS.DOWNLOAD_MODAL]: null,
    [SPONSOR_SLOTS.PDF_FOOTER]: null,
    [SPONSOR_SLOTS.APP_FOOTER]: null
  }
}

/**
 * Estructura de ejemplo (documental). Copiar en `slots` para activar.
 * @type {Sponsor}
 */
export const sponsorExample = {
  id: 'miau-croqueta',
  name: 'MiauCroquetas',
  tagline: 'Croquetas que sí merecen una siesta',
  url: 'https://example.com/miaucroquetas',
  coupon: 'MIAU10',
  location: SPONSOR_SLOTS.DOWNLOAD_MODAL,
  accent: '#5775D0',
  emoji: '🐟'
}

/**
 * Devuelve el patrocinador activo de un slot, o `null` si el
 * sistema está apagado o el slot está vacío.
 * Nunca lanza: ante datos incompletos devuelve `null`.
 *
 * @param {string} slot
 * @returns {Sponsor|null}
 */
export function getSponsor(slot) {
  if (!sponsorsConfig.enabled) return null

  const sponsor = sponsorsConfig.slots?.[slot]
  if (!sponsor) return null

  // Datos mínimos para que valga la pena mostrarlo
  if (!sponsor.name || !sponsor.url) return null

  return sponsor
}

/** ¿Hay algún patrocinio activo en este slot? */
export const hasSponsor = (slot) => Boolean(getSponsor(slot))

// ============================================================
// PATITASCV · REGISTRO DE PROFESIONALES Y MARCAS
// ------------------------------------------------------------
// Cualquier veterinaria, peluquería, paseador, pet shop o marca
// de alimento puede postularse. Por defecto las postulaciones
// quedan en estado PENDIENTE y NO se muestran al público: el
// sistema de patrocinios sigue apagado (`enabled: false`).
// ============================================================

/** Rubros admitidos en la postulación */
export const PARTNER_RUBROS = [
  { value: 'veterinaria', label: 'Veterinaria', emoji: '🩺' },
  { value: 'peluqueria', label: 'Peluquería', emoji: '✂️' },
  { value: 'paseador', label: 'Paseador / Adiestrador', emoji: '🦮' },
  { value: 'petshop', label: 'Pet Shop', emoji: '🛍️' },
  { value: 'alimento', label: 'Marca de alimento / snacks', emoji: '🍖' }
]

/** Estados posibles de una postulación */
export const PARTNER_STATUS = {
  PENDING: 'Pendiente de aprobación',
  APPROVED: 'Aprobado',
  REJECTED: 'Rechazado'
}

/** Clave de almacenamiento local de postulaciones */
export const PARTNER_REQUESTS_KEY = 'patitascv_partner_requests'

/**
 * @typedef {Object} PartnerRequest
 * @property {string} id
 * @property {string} nombre        Nombre comercial o del profesional.
 * @property {string} rubro         Valor de PARTNER_RUBROS.
 * @property {string} ciudad        Ciudad / zona de atención.
 * @property {string} contacto      Email, teléfono o red social.
 * @property {string} beneficio     Promoción o beneficio (opcional).
 * @property {string} estado        PARTNER_STATUS.
 * @property {string} creadoEn      ISO timestamp.
 */

/** Busca la etiqueta legible de un rubro (nunca lanza). */
export function getRubroLabel(value) {
  const rubro = PARTNER_RUBROS.find(r => r.value === value)
  return rubro ? rubro.label : (value || '')
}

/** Emoji del rubro, con fallback genérico. */
export function getRubroEmoji(value) {
  const rubro = PARTNER_RUBROS.find(r => r.value === value)
  return rubro ? rubro.emoji : '🐾'
}

/**
 * Normaliza y crea una postulación en estado PENDIENTE.
 * Función pura: no toca localStorage ni red (la persiste el llamador).
 *
 * @param {{nombre:string, rubro:string, ciudad:string, contacto:string, beneficio?:string}} data
 * @returns {PartnerRequest}
 */
export function createPartnerRequest(data = {}) {
  const recorte = (v) => (typeof v === 'string' ? v.trim() : '')

  return {
    id: `partner-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    nombre: recorte(data.nombre),
    rubro: recorte(data.rubro),
    ciudad: recorte(data.ciudad),
    contacto: recorte(data.contacto),
    beneficio: recorte(data.beneficio),
    estado: PARTNER_STATUS.PENDING,
    creadoEn: new Date().toISOString()
  }
}

/** Campos obligatorios de una postulación (para validar y avisar). */
export const PARTNER_REQUIRED_FIELDS = [
  { key: 'nombre', label: 'Nombre comercial o profesional' },
  { key: 'rubro', label: 'Rubro' },
  { key: 'ciudad', label: 'Ciudad / zona' },
  { key: 'contacto', label: 'Contacto o redes' }
]

/**
 * Devuelve las postulaciones guardadas en este dispositivo.
 * Nunca lanza: ante datos corruptos devuelve [].
 *
 * @returns {PartnerRequest[]}
 */
export function getPartnerRequests() {
  try {
    const raw = localStorage.getItem(PARTNER_REQUESTS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/**
 * Guarda una postulación al final de la lista local.
 * @param {PartnerRequest} request
 * @returns {PartnerRequest[]} lista actualizada (o la previa si falla el guardado)
 */
export function savePartnerRequest(request) {
  const actuales = getPartnerRequests()
  const siguientes = [...actuales, request]
  try {
    localStorage.setItem(PARTNER_REQUESTS_KEY, JSON.stringify(siguientes))
  } catch {
    // Modo privado o cuota llena: la postulación queda solo en memoria
  }
  return siguientes
}

// ------------------------------------------------------------
// Alianzas aprobadas (se muestran en la app y en el pie del PDF)
// ------------------------------------------------------------
// Para publicar una marca/profesional aprobado:
//   1. sponsorsConfig.enabled = true
//   2. Añadir el objeto a sponsorsConfig.partners
// Mientras `enabled` siga en false, getApprovedPartners() devuelve []
// y NADA cambia en la interfaz ni en la lámina A4.
// ------------------------------------------------------------

/**
 * @typedef {Object} ApprovedPartner
 * @property {string} id
 * @property {string} nombre
 * @property {string} rubro        Valor de PARTNER_RUBROS.
 * @property {string} ciudad
 * @property {string} [beneficio]
 * @property {string} [url]
 * @property {string} [emoji]
 * @property {string} location     'app-footer' | 'pdf-footer' | 'download-modal'
 */

/** @type {ApprovedPartner[]} */
export const approvedPartners = []

// Amplía la configuración central con la lista de alianzas aprobadas
sponsorsConfig.partners = approvedPartners

/**
 * Alianzas aprobadas que deben mostrarse. Devuelve [] si el
 * sistema de patrocinios está apagado.
 *
 * @param {string} [location]
 * @returns {ApprovedPartner[]}
 */
export function getApprovedPartners(location) {
  if (!sponsorsConfig.enabled) return []
  const lista = Array.isArray(sponsorsConfig.partners) ? sponsorsConfig.partners : []
  const validas = lista.filter(p => p && p.nombre && p.rubro)
  return location ? validas.filter(p => p.location === location) : validas
}

/** ¿Hay alianzas aprobadas visibles en este espacio? */
export const hasApprovedPartners = (location) => getApprovedPartners(location).length > 0