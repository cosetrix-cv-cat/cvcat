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
