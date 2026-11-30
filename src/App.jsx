import React, { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import CVForm from './components/CVForm.jsx'
import CVPreview from './components/CVPreview.jsx'
import SocialFeed from './components/SocialFeed.jsx'
import CatMatch from './components/CatMatch.jsx'
import CatProfile from './components/CatProfile.jsx'
import PartnerRegisterModal from './components/PartnerRegisterModal.jsx'
import SuperAdminPanel from './components/SuperAdminPanel.jsx'
import Landing from './components/Landing.jsx'
import { supabase, uploadCatPhoto, saveCV, loadCV, isTestUserId, fetchMascotas, upsertMascota, deleteMascota, esUuid, normalizarEspecie,
  checkIsSuperAdmin
} from './lib/supabaseClient.js'
import {
  THEMES,
  MODES,
  DEFAULT_THEME,
  DEFAULT_MODE,
  STORAGE_KEYS,
  isValidTheme,
  isValidMode
} from './data/themes.js'
import { getSpeciesData } from './data/catOptions.js'

// ============================================================
// USUARIOS DE PRUEBA - Perfiles gatunos realistas para testing
// ============================================================
const TEST_USERS = {
  'test-pelusa': {
    id: 'test-pelusa-001',
    email: 'pelusa.demo@miau cv.test',
    raw_user_meta_data: { full_name: 'Pelusa Demo', alias: '🐱 Pelusa' },
    nombre: 'Pelusa Demo',
    alias: '🐱 Pelusa',
    edad: 3,
    ubicacion: 'CABA, Argentina',
    bandera: '🇦🇷',
    color_pelaje: '#FFA500',
    patron: 'Naranja',
    compatibilidad: 'Muy compatible',
    horas_sueño: 16,
    salario_deseado: '🐱 $2.5K',
    fondo: 'pastel-blue',
    profesiones: [
      { id: 'ronroneador-oficial', name: 'Ronroneador Oficial de la Casa', level: 4, description: 'Calibrador emocional certificado', icon: '🐱' },
      { id: 'cazador-de-hormigas', name: 'Cazador de Hormigas', level: 3, description: 'Especialista en presas pequeñas y deliciosas', icon: '🐜' }
    ],
    habilidades: { ronroneo: 5, caza: 4, siesta: 5 },
    medallas: [
      { id: 'medalla-siestero', name: 'Maestro de la Siesta', emoji: '😴', color: '#4CAF50' },
      { id: 'medalla-cazador', name: 'Cazador Experto', emoji: '🎯', color: '#FF9800' }
    ],
    foto_url: '',
    photo: null,
    photoPreview: ''
  },
  'test-minino': {
    id: 'test-minino-002',
    email: 'minino.demo@miau cv.test',
    raw_user_meta_data: { full_name: 'Minino Demo', alias: '🐾 Minino' },
    nombre: 'Minino Demo',
    alias: '🐾 Minino',
    edad: 5,
    ubicacion: 'La Plata, Argentina',
    bandera: '🇦🇷',
    color_pelaje: '#000000',
    patron: 'Negro Profundo',
    compatibilidad: 'Compatible',
    horas_sueño: 14,
    salario_deseado: '🐱 $3.0K',
    fondo: 'pastel-pink',
    profesiones: [
      { id: 'chef', name: 'Chef de comida humana no autorizada', level: 3, description: 'Cocina excepcional con ingredientes prohibidos', icon: '🍽️' },
      { id: 'terapeuta-felinario', name: 'Terapeuta Felinario', level: 2, description: 'Ayuda a humanos a entender el lenguaje de ronroneo', icon: '🧘' }
    ],
    habilidades: { cocina: 4, terapia: 3, sigilo: 5 },
    medallas: [
      { id: 'medalla-chef', name: 'Chef Gatuno', emoji: '👨‍🍳', color: '#FF5722' },
      { id: 'medalla-terapeuta', name: 'Terapeuta Felino', emoji: '🧘', color: '#9C27B0' }
    ],
    foto_url: '',
    photo: null,
    photoPreview: ''
  },
  'test-nube': {
    id: 'test-nube-003',
    email: 'nube.demo@miau cv.test',
    raw_user_meta_data: { full_name: 'Nube Demo', alias: '☁️ Nube' },
    nombre: 'Nube Demo',
    alias: '☁️ Nube',
    edad: 2,
    ubicacion: 'Rosario, Argentina',
    bandera: '🇦🇷',
    color_pelaje: '#FFFFFF',
    patron: 'Blanco Puro',
    compatibilidad: 'Muy compatible',
    horas_sueño: 18,
    salario_deseado: '🐱 $1.8K',
    fondo: 'pastel-purple',
    profesiones: [
      { id: 'diseñador-de-niveles', name: 'Diseñador de Niveles de Supervivencia', level: 5, description: 'Crea desafíos para gatos curiosos', icon: '🎯' },
      { id: 'conductor-de-cajas', name: 'Conductor de Cajas', level: 4, description: 'Transporte seguro de objetos pequeños', icon: '📦' }
    ],
    habilidades: { cajas: 5, saltos: 4, curiosidad: 5 },
    medallas: [
      { id: 'medalla-explorador', name: 'Explorador Curioso', emoji: '🔍', color: '#2196F3' },
      { id: 'medalla-caja', name: 'Maestro de Cajas', emoji: '📦', color: '#795548' }
    ],
    foto_url: '',
    photo: null,
    photoPreview: ''
  }
}

// Clave de almacenamiento local para modo prueba
const TEST_STORAGE_PREFIX = 'miau cv test_'

function getTestStorageKey(userId, field) {
  return `${TEST_STORAGE_PREFIX}${userId}_${field}`
}

function saveTestDataLocally(userId, data) {
  try {
    Object.entries(data).forEach(([key, value]) => {
      localStorage.setItem(getTestStorageKey(userId, key), JSON.stringify(value))
    })
  } catch (e) {
    console.warn('No se pudo guardar datos de prueba en localStorage:', e)
  }
}

function loadTestDataLocally(userId) {
  try {
    const keys = ['nombre','alias','edad','ubicacion','bandera','color_pelaje','patron','foto_url','horas_sueño','salario_deseado','compatibilidad','fondo','profesiones','habilidades','medallas','photo','photoPreview','combo']
    const result = {}
    keys.forEach(key => {
      const raw = localStorage.getItem(getTestStorageKey(userId, key))
      if (raw !== null) {
        try { result[key] = JSON.parse(raw) } catch { result[key] = raw }
      }
    })
    return Object.keys(result).length > 0 ? result : null
  } catch (e) {
    console.warn('No se pudo cargar datos de prueba desde localStorage:', e)
    return null
  }
}

function clearTestDataLocally(userId) {
  try {
    const keys = ['nombre','alias','edad','ubicacion','bandera','color_pelaje','patron','foto_url','horas_sueño','salario_deseado','compatibilidad','fondo','profesiones','habilidades','medallas','photo','photoPreview','combo']
    keys.forEach(key => {
      localStorage.removeItem(getTestStorageKey(userId, key))
    })
  } catch (e) {
    console.warn('No se pudo limpiar datos de prueba de localStorage:', e)
  }
}

// Limpieza de datos del usuario al cerrar sesión.
// Evita que queden DNI, contactos o credenciales en equipos compartidos.
function limpiarDatosLocalesDeUsuario(userId) {
  try {
    if (typeof localStorage === 'undefined') return

    if (userId) {
      localStorage.removeItem(`patitascv_pets_${userId}`)
    }
    localStorage.removeItem('patitascv_embajador')
    // Postulaciones de aliados: guardan nombre, ciudad y contacto (PII)
    localStorage.removeItem('patitascv_partner_requests')

    // Tarjetas y extras guardados con el prefijo de la app
    const sobrantes = []
    for (let i = 0; i < localStorage.length; i += 1) {
      const clave = localStorage.key(i)
      if (clave && clave.startsWith('PatitasCV_')) sobrantes.push(clave)
    }
    sobrantes.forEach((clave) => localStorage.removeItem(clave))
  } catch (e) {
    console.warn('No se pudieron limpiar los datos locales del usuario:', e)
  }

  // Referidos, retos y avisos de la sesión (aliado, ciudad, reto, instalación)
  try {
    if (typeof sessionStorage !== 'undefined') sessionStorage.clear()
  } catch (e) {
    console.warn('No se pudo limpiar el sessionStorage:', e)
  }
}

// Componente de recordatorio PWA
const PWANotification = ({ showUpdate, onUpdate }) => {
  if (!showUpdate) return null

  return (
    <div style={{
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      background: 'linear-gradient(135deg, var(--accent), var(--accent-hover))',
      color: 'var(--on-accent)',
      padding: '1rem 1.5rem',
      borderRadius: '16px',
      boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)',
      maxWidth: '350px',
      zIndex: 1000,
      animation: 'slideUp 0.3s ease-out',
      fontFamily: 'var(--font-family-heading)'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span style={{ fontSize: '1.5rem' }}>🔄</span>
        <div>
          <strong>¡Actualización disponible!</strong>
          <div style={{ fontSize: '0.85rem', opacity: 0.9 }}>
            Hay una nueva versión de PatitasCV
          </div>
        </div>
      </div>
      <button
        onClick={onUpdate}
        style={{
          marginTop: '0.75rem',
          width: '100%',
          padding: '0.5rem',
          borderRadius: '12px',
          border: 'none',
          background: 'var(--surface-0)',
          color: 'var(--accent)',
          cursor: 'pointer',
          fontWeight: 500
        }}
      >
        Actualizar ahora
      </button>
    </div>
  )
}

// ============================================================
// TOASTS - Notificaciones no bloqueantes (sustituyen alert())
// ============================================================
const TOAST_ICONS = {
  success: '✅',
  error: '❌',
  warning: '⚠️',
  info: '🐱'
}

const TOAST_TITLES = {
  success: 'Listo',
  error: 'Ups',
  warning: 'Atención',
  info: 'PatitasCV'
}

function ToastHost({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null

  return (
    <div className="toast-stack" role="region" aria-label="Notificaciones">
      {toasts.map(t => (
        <div
          key={t.id}
          className={`toast toast--${t.type}`}
          role={t.type === 'error' ? 'alert' : 'status'}
          aria-live={t.type === 'error' ? 'assertive' : 'polite'}
        >
          <span className="toast__icon" aria-hidden="true">
            {TOAST_ICONS[t.type] || TOAST_ICONS.info}
          </span>
          <span className="toast__msg">{t.message}</span>
          <button
            type="button"
            className="toast__close"
            onClick={() => onDismiss(t.id)}
            aria-label={`Cerrar notificación: ${TOAST_TITLES[t.type] || 'aviso'}`}
            title="Cerrar"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  )
}

// ============================================================
// SELECTOR DE APARIENCIA (modo Día / Noche / Auto + tema)
// Accesible: role="dialog", aria-pressed, Escape para cerrar.
// ============================================================
function AppearancePanel({ mode, theme, onChangeMode, onChangeTheme, onClose, panelRef }) {
  // Cerrar con Escape
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // Enfocar el panel al abrir
  useEffect(() => {
    if (panelRef?.current) panelRef.current.focus()
  }, [panelRef])

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="modal appearance-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="appearance-title"
        tabIndex={-1}
        ref={panelRef}
        onClick={e => e.stopPropagation()}
        style={{ maxWidth: '520px' }}
      >
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="Cerrar selector de apariencia"
        >
          ✕
        </button>

        <h2
          id="appearance-title"
          style={{
            margin: '0 0 var(--spacing-xs)',
            fontSize: 'var(--font-size-xl)',
            color: 'var(--text-1)',
            textAlign: 'center'
          }}
        >
          🎨 Apariencia
        </h2>
        <p style={{
          margin: '0 0 var(--spacing-xl)',
          fontSize: 'var(--font-size-xs)',
          color: 'var(--text-3)',
          textAlign: 'center'
        }}>
          La tarjeta de tu CV siempre se mantiene clara para imprimir.
        </p>

        {/* ── Modo ── */}
        <fieldset style={{ border: 'none', padding: 0, margin: '0 0 var(--spacing-lg)' }}>
          <legend style={{
            fontFamily: 'var(--font-family-heading)',
            fontSize: 'var(--font-size-xs)',
            fontWeight: 700,
            color: 'var(--accent)',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            marginBottom: 'var(--spacing-sm)'
          }}>
            Modo
          </legend>
          <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
            {MODES.map(m => {
              const active = mode === m.id
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeMode(m.id)}
                  aria-pressed={active}
                  style={{
                    flex: 1,
                    minHeight: '44px',
                    padding: 'var(--spacing-sm)',
                    borderRadius: 'var(--radius-md)',
                    border: `2px solid ${active ? 'var(--accent)' : 'var(--border-strong)'}`,
                    background: active ? 'var(--accent)' : 'var(--surface-0)',
                    color: active ? 'var(--on-accent)' : 'var(--text-1)',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-family-heading)',
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: 600
                  }}
                >
                  <span aria-hidden="true">{m.emoji}</span> {m.label}
                </button>
              )
            })}
          </div>
        </fieldset>

        {/* ── Tema ── */}
        <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
          <legend style={{
            fontFamily: 'var(--font-family-heading)',
            fontSize: 'var(--font-size-xs)',
            fontWeight: 700,
            color: 'var(--accent)',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            marginBottom: 'var(--spacing-sm)'
          }}>
            Tema
          </legend>
          <div
            role="group"
            aria-label="Temas de color"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))',
              gap: 'var(--spacing-sm)'
            }}
          >
            {THEMES.map(t => {
              const active = theme === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeTheme(t.id)}
                  aria-pressed={active}
                  title={t.description}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px',
                    minHeight: '72px',
                    padding: 'var(--spacing-sm)',
                    borderRadius: 'var(--radius-md)',
                    border: `2px solid ${active ? 'var(--accent)' : 'var(--border-strong)'}`,
                    background: active ? 'var(--accent-soft)' : 'var(--surface-0)',
                    color: 'var(--text-1)',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-family-heading)',
                    fontSize: 'var(--font-size-xs)',
                    fontWeight: 600
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: '26px',
                      height: '26px',
                      borderRadius: '50%',
                      background: t.accent,
                      border: '2px solid rgba(255,255,255,0.65)',
                      boxShadow: '0 1px 4px rgba(0,0,0,0.25)'
                    }}
                  />
                  <span>{t.emoji} {t.label}</span>
                  {active && <span style={{ fontSize: '10px', color: 'var(--accent)' }}>✓ activo</span>}
                </button>
              )
            })}
          </div>
        </fieldset>
      </div>
    </div>
  )
}

// ============================================================
// VALIDACIÓN DE CAMPOS OBLIGATORIOS DEL CV
// Se usa antes de guardar, descargar o compartir.
// ============================================================
const CAMPOS_OBLIGATORIOS_CV = [
  { key: 'name', label: 'Nombre' },
  { key: 'alias', label: 'Alias/Apodo' },
  { key: 'age', label: 'Edad' },
  { key: 'location', label: 'Ubicación' },
  { key: 'flag', label: 'Bandera/País' },
  { key: 'furColor', label: 'Color de pelaje' },
  { key: 'breed', label: 'Raza' },
  { key: 'favoriteFood', label: 'Alimento preferido' },
  { key: 'hunterLevel', label: 'Nivel de cazador' },
  { key: 'schedule', label: 'Horario de trabajo' },
  { key: 'desiredSalary', label: 'Salario deseado' }
]

// Devuelve [{ key, label }] de lo que falta (vacío = todo listo).
// La `key` sirve para marcar en rojo el campo exacto en el formulario.
function obtenerCamposFaltantes(formData) {
  if (!formData) return [{ key: 'name', label: 'Datos del CV' }]

  const faltantes = CAMPOS_OBLIGATORIOS_CV
    .filter(({ key }) => {
      const valor = formData[key]
      if (Array.isArray(valor)) return valor.length === 0
      return valor === null || valor === undefined || String(valor).trim() === ''
    })
    .map(({ key, label }) => ({ key, label }))

  if (!Array.isArray(formData.professional) || formData.professional.length === 0) {
    faltantes.push({ key: 'professional', label: 'al menos 1 profesión' })
  }

  if (!Array.isArray(formData.medals) || formData.medals.length === 0) {
    faltantes.push({ key: 'medals', label: 'al menos 1 medalla' })
  }

  if (!Array.isArray(formData.gifts) || formData.gifts.length === 0) {
    faltantes.push({ key: 'gifts', label: 'al menos 1 regalo que trae a casa' })
  }

  return faltantes
}

// ── Mascotas múltiples · plantilla y almacenamiento local ────
const FORM_VACIO = {
  name: '',
  alias: '',
  age: '',
  location: '',
  flag: '🇺🇸',
  species: 'gato',
  furColor: '',
  furPattern: 'Regular',
  breed: '',
  favoriteFood: '',
  hunterLevel: '',
  gifts: [],
  professional: [],
  skills: {},
  schedule: 'Mañana (7-14h)',
  sleepHours: 12,
  desiredSalary: '',
  compatibility: 'Muy compatible',
  background: 'pastel-blue',
  medals: [],
  photo: null,
  photoPreview: '',
  combo: null,
  // ── DNI de mascota ──
  birthDate: '',
  registryId: '',
  guardian: '',
  emergencyContact: '',
  // ── Modo regalo (dedicatoria) ──
  giftMode: false,
  giftTo: '',
  giftFrom: '',
  // ── Mañas / superpoderes rápidos ──
  quirks: [],
  // ── Modo pareja / familia ──
  familyMode: false,
  familyPartnerName: '',
  familyPartnerSpecies: 'gato',
  familyNote: ''
}

// Número de registro del DNI de mascota (editable por el usuario)
function generarRegistro() {
  const año = new Date().getFullYear()
  const num = Math.floor(1000 + Math.random() * 9000)
  return `PT-${año}-${num}`
}

// Fila de `currículums` (CV legado) → objeto del formulario
function formDataDesdeCV(savedCV) {
  if (!savedCV) return { ...FORM_VACIO }
  return {
    ...FORM_VACIO,
    name: savedCV.nombre || '',
    alias: savedCV.alias || '',
    age: savedCV.edad ? String(savedCV.edad) : '',
    location: savedCV.ubicacion || '',
    flag: savedCV.bandera || '🇺🇸',
    furColor: savedCV.color_pelaje || '',
    furPattern: savedCV.patron || 'Regular',
    species: savedCV.especie || 'gato', // CVs antiguos => gato
    breed: savedCV.raza || '',
    favoriteFood: savedCV.alimento_preferido || '',
    hunterLevel: savedCV.nivel_cazador || '',
    gifts: Array.isArray(savedCV.regalos) ? savedCV.regalos : [],
    professional: savedCV.profesiones || [],
    skills: savedCV.habilidades || {},
    schedule: savedCV.horas_sueño ? 'flexible' : 'Mañana (7-14h)',
    sleepHours: savedCV.horas_sueño || 12,
    desiredSalary: savedCV.salario_deseado || '',
    compatibility: savedCV.compatibilidad || 'Muy compatible',
    background: savedCV.fondo || 'pastel-blue',
    medals: savedCV.medallas || [],
    photo: null,
    photoPreview: savedCV.foto_url || '',
    combo: null
  }
}

// Fila de `mascotas` → mascota del selector
function mascotaDesdeFila(fila) {
  const datos = (fila && typeof fila.datos === 'object' && fila.datos) ? fila.datos : {}
  const especie = fila?.especie || datos.species || 'gato'
  return {
    id: fila.id,
    remoteId: fila.id,
    name: fila.nombre || datos.name || '',
    emoji: getSpeciesData(especie).emoji,
    data: { ...FORM_VACIO, ...datos, species: especie }
  }
}

const PETS_STORAGE_PREFIX = 'patitascv_pets_'

function cargarMascotasLocales(userId) {
  try {
    const raw = localStorage.getItem(`${PETS_STORAGE_PREFIX}${userId}`)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || !Array.isArray(parsed.pets) || parsed.pets.length === 0) return null
    return parsed
  } catch {
    return null
  }
}

function guardarMascotasLocales(userId, pets, activeId) {
  try {
    localStorage.setItem(
      `${PETS_STORAGE_PREFIX}${userId}`,
      JSON.stringify({ pets, activeId, actualizado: new Date().toISOString() })
    )
  } catch {
    // Modo privado o cuota llena: las mascotas viven solo en memoria
  }
}

// ── Selector de mascotas (chips) ────────────────────────────
function PetSwitcher({ pets, activeId, onSelect, onAdd, onDelete, disabled = false }) {
  const [confirmId, setConfirmId] = useState(null)

  if (!pets || pets.length === 0) return null

  return (
    <div className="pet-switcher" role="group" aria-label="Mis mascotas">
      <span className="pet-switcher__label">🐾 Mis mascotas</span>

      <div className="pet-switcher__chips">
        {pets.map((pet) => {
          const activa = pet.id === activeId
          return (
            <span key={pet.id} className={`pet-chip${activa ? ' is-active' : ''}`}>
              <button
                type="button"
                className="pet-chip__main"
                onClick={() => onSelect(pet.id)}
                aria-pressed={activa}
                disabled={disabled}
                title={pet.name || 'Mascota sin nombre'}
              >
                <span aria-hidden="true">{pet.emoji || '🐾'}</span>
                <span className="pet-chip__name">{pet.name || 'Sin nombre'}</span>
              </button>

              {!disabled && pets.length > 1 && (
                <button
                  type="button"
                  className={`pet-chip__del${confirmId === pet.id ? ' is-armed' : ''}`}
                  aria-label={confirmId === pet.id ? `Confirmar eliminar ${pet.name || 'mascota'}` : `Eliminar ${pet.name || 'mascota'}`}
                  onClick={() => {
                    if (confirmId === pet.id) {
                      setConfirmId(null)
                      onDelete(pet.id)
                    } else {
                      setConfirmId(pet.id)
                      setTimeout(() => setConfirmId(c => (c === pet.id ? null : c)), 3000)
                    }
                  }}
                >
                  {confirmId === pet.id ? '¿Eliminar?' : '✕'}
                </button>
              )}
            </span>
          )
        })}
      </div>

      {!disabled && (
        <button type="button" className="pet-switcher__add" onClick={onAdd}>
          ➕ Nueva mascota
        </button>
      )}
    </div>
  )
}

// ============================================================
// MODAL · Candado de la vitrina de muestra
// Invita a crear cuenta cuando alguien intenta editar, guardar,
// descargar o compartir desde una credencial de ejemplo.
// ============================================================
function VitrinaLockModal({ open, motivo, onGoogle, onExit, onClose }) {
  useEffect(() => {
    if (!open) return

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    const scrollPrevio = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = scrollPrevio
    }
  }, [open, onClose])

  if (!open) return null

  const motivoTexto = {
    editar: 'Para editar los datos de esta credencial necesitás tu propia cuenta.',
    guardar: 'Para guardar tu credencial en la nube necesitás una cuenta.',
    descargar: 'Para descargar el PDF, PNG o JPG necesitás una cuenta.',
    compartir: 'Para compartir tu credencial necesitás una cuenta.',
    publicar: 'Para publicar en el Muro Social necesitás una cuenta.'
  }[motivo] || 'Esta es una credencial de muestra en modo solo lectura.'

  const contenido = (
    <div
      className="lock-modal-overlay"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        className="lock-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lock-modal-title"
      >
        <button
          type="button"
          className="lock-modal__close"
          onClick={onClose}
          aria-label="Cerrar aviso de la vitrina"
        >
          ✕
        </button>

        <span className="lock-modal__icon" aria-hidden="true">🔒</span>
        <h2 id="lock-modal-title">Estás en la vitrina de muestra</h2>
        <p className="lock-modal__text">{motivoTexto}</p>
        <p className="lock-modal__note">
          La vitrina sirve para explorar: las credenciales son de ejemplo y están en
          <strong> modo solo lectura</strong>. Con tu cuenta armás la tuya, la descargás
          y la compartís.
        </p>

        <button type="button" className="btn btn-primary lock-modal__google" onClick={onGoogle}>
          Continuar con Google
        </button>
        <button type="button" className="btn btn-secondary" onClick={onExit}>
          Salir de la vitrina y registrarme
        </button>
        <button type="button" className="link-btn lock-modal__later" onClick={onClose}>
          Seguir mirando la muestra
        </button>
      </div>
    </div>
  )

  if (typeof document === 'undefined' || !document.body) return contenido
  return createPortal(contenido, document.body)
}

function App() {
  const [formData, setFormData] = useState({
    name: '',
    alias: '',
    age: '',
    location: '',
    flag: '🇺🇸',
    species: 'gato', // multi-mascota: 'gato' | 'perro' | 'ave' | 'huron' | 'lagarto' | 'otro'
    furColor: '',
    furPattern: 'Regular',
    breed: '',          // Raza
    favoriteFood: '',   // Alimento preferido
    hunterLevel: '',    // Nivel de cazador
    gifts: [],          // Regalos que trae a casa
    professional: [],
    skills: {},
    schedule: 'Mañana (7-14h)',
    sleepHours: 12,
    desiredSalary: '',
    compatibility: 'Muy compatible',
    background: 'pastel-blue',
    medals: [],
    photo: null,
    photoPreview: '',
    combo: null,
    // ── DNI de mascota ──
    birthDate: '',
    registryId: generarRegistro(),
    guardian: '',
    emergencyContact: '',
    // ── Modo regalo (dedicatoria) ──
    giftMode: false,
    giftTo: '',
    giftFrom: '',
    // ── Mañas / superpoderes rápidos ──
    quirks: [],
    // ── Modo pareja / familia ──
    familyMode: false,
    familyPartnerName: '',
    familyPartnerSpecies: 'gato',
    familyNote: ''
  })

  // Errores de validación (claves de campos faltantes) para marcar en rojo
  const [camposConError, setCamposConError] = useState([])
  const [validationTick, setValidationTick] = useState(0)

  // Mascotas múltiples (persistencia local por usuario)
  const [pets, setPets] = useState([])
  const [activePetId, setActivePetId] = useState(null)
  const petsRestoredRef = useRef(false)
  const petsInitRef = useRef(false)
  const petsRef = useRef([])
  const mascotasNubeRef = useRef(false)
  const avisoNubeRef = useRef(false)

  const [showShareModal, setShowShareModal] = useState(false)
  const [previewImage, setPreviewImage] = useState('')
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('cv')
  const [authMode, setAuthMode] = useState('login')
  const [showAuth, setShowAuth] = useState(false)
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [photoUploadError, setPhotoUploadError] = useState('')
  const [cvSaved, setCvSaved] = useState(false) // Indica si el CV actual está guardado
  const [testUser, setTestUser] = useState(null) // Usuario de prueba activo (null = modo real)
  const [showCatProfile, setShowCatProfile] = useState(false) // Vista de Perfil Felino (usuarios_gato)
  const [toasts, setToasts] = useState([]) // Notificaciones no bloqueantes
  const toastTimersRef = useRef(new Map())

  // Refs para evitar cargas duplicadas del CV y bucles infinitos
  const cvLoadedRef = useRef(new Set())
  const isLoadingCVRef = useRef(false)
  const lastUserIdRef = useRef(null)
  const testUserRef = useRef(null) // Ref para proteger el modo prueba del listener de auth

  // PWA State
  const [showUpdate, setShowUpdate] = useState(false)
  const [isOffline, setIsOffline] = useState(!navigator.onLine)

  // ------------------------------------------------------------
  // Apariencia: modo Día/Noche/Auto + tema (Capa A)
  // ------------------------------------------------------------
  const [appearanceMode, setAppearanceMode] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.mode)
      return isValidMode(saved) ? saved : DEFAULT_MODE
    } catch {
      return DEFAULT_MODE
    }
  })

  const [appearanceTheme, setAppearanceTheme] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.theme)
      return isValidTheme(saved) ? saved : DEFAULT_THEME
    } catch {
      return DEFAULT_THEME
    }
  })

  const [showAppearance, setShowAppearance] = useState(false)
  const appearancePanelRef = useRef(null)

  // Registro de profesionales y marcas del sector mascotas
  const [showPartnerRegister, setShowPartnerRegister] = useState(false)
  // Panel Superadmin ("Modo Dios"): solo si public.app_admins lo confirma
  const [showAdminPanel, setShowAdminPanel] = useState(false)

  // Ruta dedicada /superadmin: se sincroniza con history (pushState + popstate)
  const RUTA_ADMIN = '/superadmin'
  const [rutaAdmin, setRutaAdmin] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.location.pathname.replace(/\/+$/, '') === RUTA_ADMIN
  })
  // `showAuth` (declarado arriba) alterna Landing ↔ pantalla de acceso
  const [esSuperAdmin, setEsSuperAdmin] = useState(false)
  // 'inactivo' | 'verificando' | 'ok' | 'denegado' — evita la carrera entre
  // la comprobación async de app_admins y el saneamiento de la URL
  const [adminEstado, setAdminEstado] = useState('inactivo')
  const abrirRegistroAliado = () => setShowPartnerRegister(true)
  // Activar el modo pareja/familia desde el estado vacío del preview
  const activarFamilia = () => {
    if (enVitrina) { pedirCuenta('editar'); return }
    setFormData((prev) => ({ ...prev, familyMode: true }))
  }
  const cerrarRegistroAliado = () => setShowPartnerRegister(false)

  // ------------------------------------------------------------
  // VITRINA DE MUESTRA (modo solo lectura)
  // Los usuarios demo ven credenciales de ejemplo, pero no pueden
  // editar ni descargar: cualquier intento abre una invitación a
  // registrarse / entrar con Google.
  // ------------------------------------------------------------
  const enVitrina = Boolean(testUser)

  // ¿El usuario real está en public.app_admins? (RLS · nunca para test-*)
  useEffect(() => {
    let cancelado = false

    if (!user?.id || testUser || enVitrina) {
      setEsSuperAdmin(false)
      setAdminEstado('inactivo')
      setShowAdminPanel(false)
      return () => { cancelado = true }
    }

    setAdminEstado('verificando')
    checkIsSuperAdmin(user.id)
      .then((esAdmin) => {
        if (cancelado) return
        setEsSuperAdmin(Boolean(esAdmin))
        setAdminEstado(esAdmin ? 'ok' : 'denegado')
        if (!esAdmin) setShowAdminPanel(false)
      })
      .catch(() => {
        if (cancelado) return
        setEsSuperAdmin(false)
        setAdminEstado('denegado')
      })

    return () => { cancelado = true }
  }, [user?.id, testUser, enVitrina])

  // Mantiene la URL y la vista de admin en sintonía (entrar directo, atrás/adelante)
  useEffect(() => {
    if (typeof window === 'undefined') return

    const leerRuta = () => window.location.pathname.replace(/\/+$/, '') === RUTA_ADMIN
    const onPop = () => {
      const enRuta = leerRuta()
      setRutaAdmin(enRuta)
      setShowAdminPanel(enRuta && esSuperAdmin)
    }

    setRutaAdmin(leerRuta())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [esSuperAdmin])

  // Si se entra a /superadmin sin ser superadmin real (o en vitrina), se vuelve a "/"
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!rutaAdmin) return
    if (loading) return
    if (adminEstado === 'verificando') return

    const puedeVer = adminEstado === 'ok' && Boolean(esSuperAdmin) && Boolean(user?.id) && !enVitrina && !testUser
    if (puedeVer) return

    setRutaAdmin(false)
    setShowAdminPanel(false)
    if (window.location.pathname !== '/') {
      window.history.replaceState({}, '', '/')
    }
  }, [rutaAdmin, esSuperAdmin, loading, user?.id, enVitrina, testUser])

  // Abrir la consola como vista dedicada (/superadmin)
  const abrirConsolaAdmin = () => {
    if (!esSuperAdmin || !user?.id || enVitrina) {
      notify('El panel interno requiere una cuenta real con permisos.', 'warning')
      return
    }
    setShowAdminPanel(true)
    setRutaAdmin(true)
    if (typeof window !== 'undefined' && window.location.pathname !== RUTA_ADMIN) {
      window.history.pushState({ panel: 'superadmin' }, '', RUTA_ADMIN)
    }
  }

  // Volver a la app principal desde la consola
  const cerrarConsolaAdmin = () => {
    setShowAdminPanel(false)
    setRutaAdmin(false)
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.pushState({}, '', '/')
    }
  }

  const [lockMotivo, setLockMotivo] = useState(null)

  const MOTIVOS_CANDADO = {
    editar: 'Editar los datos de la credencial',
    guardar: 'Guardar tu propia credencial',
    descargar: 'Descargar el PDF, PNG o JPG',
    compartir: 'Compartir la credencial',
    publicar: 'Publicar en el Muro Social'
  }

  const pedirCuenta = (motivo = 'editar') => {
    const accion = MOTIVOS_CANDADO[motivo] || MOTIVOS_CANDADO.editar
    notify(`🔒 ${accion} requiere una cuenta. Creá la tuya o entrá con Google.`, 'warning', 6000)
    setLockMotivo(motivo)
  }

  const cerrarCandado = () => setLockMotivo(null)


  // Aplica modo + tema en <html>, persiste y actualiza theme-color
  useEffect(() => {
    const root = document.documentElement
    root.setAttribute('data-mode', appearanceMode)
    root.setAttribute('data-theme', appearanceTheme)

    try {
      localStorage.setItem(STORAGE_KEYS.mode, appearanceMode)
      localStorage.setItem(STORAGE_KEYS.theme, appearanceTheme)
    } catch { /* modo privado: seguimos sin persistir */ }

    const applyThemeColor = () => {
      const prefersDark = window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches
      const isDark = appearanceMode === 'dark' || (appearanceMode === 'auto' && prefersDark)

      root.style.colorScheme = isDark ? 'dark' : 'light'

      // color de acento resuelto (cambia entre día/noche)
      const accent = getComputedStyle(root).getPropertyValue('--accent').trim()
      const meta = document.querySelector('meta[name="theme-color"]')
      if (meta && accent) meta.setAttribute('content', accent)
    }

    applyThemeColor()

    // Re-evaluar cuando el sistema cambia, solo en modo auto
    if (appearanceMode === 'auto' && typeof window.matchMedia === 'function') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)')
      const handler = () => applyThemeColor()
      if (mq.addEventListener) mq.addEventListener('change', handler)
      else if (mq.addListener) mq.addListener(handler)

      return () => {
        if (mq.removeEventListener) mq.removeEventListener('change', handler)
        else if (mq.removeListener) mq.removeListener(handler)
      }
    }
  }, [appearanceMode, appearanceTheme])

  const ETIQUETAS_MODO = { light: '☀️ Modo Día', dark: '🌙 Modo Noche', auto: '🌗 Modo Auto' }
  const ETIQUETAS_TEMA = { indigo: 'Índigo', sunset: 'Atardecer', forest: 'Bosque', violet: 'Violeta', olive: 'Oliva' }

  const handleChangeMode = (nextMode) => {
    if (!isValidMode(nextMode)) return
    setAppearanceMode(nextMode)
    notify(`${ETIQUETAS_MODO[nextMode] || 'Apariencia'} activado.`, 'success', 2200)
  }

  const handleChangeTheme = (nextTheme) => {
    if (!isValidTheme(nextTheme)) return
    setAppearanceTheme(nextTheme)
    notify(`🎨 Tema ${ETIQUETAS_TEMA[nextTheme] || nextTheme} aplicado.`, 'success', 2200)
  }

  // ------------------------------------------------------------
  // Toasts: notificaciones no bloqueantes (auto-cierre + cierre manual)
  // ------------------------------------------------------------
  const dismissToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
    const timer = toastTimersRef.current.get(id)
    if (timer) {
      clearTimeout(timer)
      toastTimersRef.current.delete(id)
    }
  }

  const notify = (message, type = 'info', duration = 4000) => {
    if (!message) return
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

    setToasts(prev => {
      // Máximo 3 toasts visibles para no tapar la interfaz
      const next = [...prev, { id, message: String(message), type }]
      return next.slice(-3)
    })

    const timer = setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
      toastTimersRef.current.delete(id)
    }, duration)

    toastTimersRef.current.set(id, timer)
  }

  // Valida los campos obligatorios y avisa por toast.
  // Devuelve true si el CV está listo para guardar/descargar/compartir.
  // Limpia la marca roja de varios campos a la vez (asistente exprés)
  const limpiarErrores = (campos = []) => {
    if (!Array.isArray(campos) || campos.length === 0) return
    setCamposConError(prev => prev.filter(k => !campos.includes(k)))
  }

  const validarCV = () => {
    const faltantes = obtenerCamposFaltantes(formData)

    if (faltantes.length === 0) {
      setCamposConError([])
      return true
    }

    const lista = faltantes.map(f => f.label).join(' · ')
    notify(`Para continuar completa: ${lista}`, 'warning', 7000)
    // Marca en rojo los campos faltantes; CVForm hace scroll+foco al primero
    setCamposConError(faltantes.map(f => f.key))
    setValidationTick(t => t + 1)
    return false
  }

  // Limpiar temporizadores al desmontar
  useEffect(() => {
    return () => {
      toastTimersRef.current.forEach(timer => clearTimeout(timer))
      toastTimersRef.current.clear()
    }
  }, [])

  // Escuchar cambios de autenticación - ÚNICO useEffect para auth
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        const newUser = session?.user ?? null
        
        // Limpiar fragmentos residuales del hash tras autenticación
        if (session && window.location.hash) {
          window.history.replaceState({}, document.title, window.location.pathname + window.location.search)
        }

        // Modo prueba activo: no permitir que el listener real pise la sesión de prueba
        if (testUserRef.current) {
          setLoading(false)
          return
        }

        // Solo actualizar si el usuario cambió (evitar re-renders innecesarios)
        if (newUser?.id !== lastUserIdRef.current) {
          lastUserIdRef.current = newUser?.id ?? null
          setUser(newUser)
        }
        setLoading(false)

        if (!newUser) {
          // Limpiar formData al cerrar sesión
          setFormData(prev => ({
            ...prev,
            name: '', alias: '', age: '', location: '', flag: '🇺🇸',
            furColor: '', furPattern: 'Regular', professional: [], skills: {},
            schedule: 'Mañana (7-14h)', sleepHours: 12, desiredSalary: '',
            compatibility: 'Muy compatible', background: 'pastel-blue',
            medals: [], photo: null, photoPreview: '', photoPosition: 50, combo: null
          }))
          cvLoadedRef.current.clear()
          setCvSaved(false)
        }
      }
    )

    // Verificar sesión inicial (solo una vez)
    const checkSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        const initialUser = session?.user ?? null
        
        if (session && window.location.hash) {
          window.history.replaceState({}, document.title, window.location.pathname + window.location.search)
        }

        // Modo prueba activo: no pisar la sesión de prueba
        if (testUserRef.current) {
          setLoading(false)
          return
        }

        if (initialUser?.id !== lastUserIdRef.current) {
          lastUserIdRef.current = initialUser?.id ?? null
          setUser(initialUser)
        }
        setLoading(false)
      } catch (err) {
        console.error('Error verificando sesión:', err)
        setLoading(false)
      }
    }
    checkSession()

    return () => subscription.unsubscribe()
  }, [])

  // ── Mascotas múltiples · restaurar desde este dispositivo ──
  useEffect(() => {
    const currentUser = testUser || user

    if (!currentUser) {
      petsInitRef.current = false
      petsRestoredRef.current = false
      setPets([])
      setActivePetId(null)
      return
    }

    if (enVitrina) return // la vitrina de muestra no gestiona mascotas
    if (petsInitRef.current) return
    petsInitRef.current = true

    const guardado = cargarMascotasLocales(currentUser.id)

    if (guardado) {
      // Hay mascotas guardadas: mandan sobre el CV de Supabase en esta sesión
      petsRestoredRef.current = true
      setPets(guardado.pets)
      const activa = guardado.pets.find(p => p.id === guardado.activeId) || guardado.pets[0]
      setActivePetId(activa.id)
      setFormData({ ...FORM_VACIO, ...(activa.data || {}) })
    } else {
      const id = `pet-${Date.now()}`
      setPets([{ id, name: '', emoji: '🐱', data: { ...FORM_VACIO } }])
      setActivePetId(id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, testUser, enVitrina])

  // Mantener la mascota activa sincronizada con el formulario
  useEffect(() => {
    if (!activePetId) return
    const emoji = getSpeciesData(formData.species).emoji
    setPets(prev => prev.map(pet => (
      pet.id === activePetId
        ? { ...pet, name: formData.name, emoji, data: formData }
        : pet
    )))
  }, [formData, activePetId])

  // Guardar las mascotas en este dispositivo (con retardo para no escribir en cada tecla)
  useEffect(() => {
    const currentUser = testUser || user
    if (!currentUser || pets.length === 0) return
    const timer = setTimeout(() => {
      guardarMascotasLocales(currentUser.id, pets, activePetId)
    }, 500)
    return () => clearTimeout(timer)
  }, [pets, activePetId, user, testUser])

  // Espejo de `pets` para leerlo dentro de funciones async
  useEffect(() => {
    petsRef.current = pets
  }, [pets])

  // ── Sincronización con public.mascotas (solo sesión real) ──
  const nubeDisponible = () => Boolean(user?.id) && !testUser && !enVitrina

  // Sube/actualiza una mascota y fija su id remoto en el estado
  const empujarMascotaANube = async (pet) => {
    if (!nubeDisponible() || !pet) return null
    const fila = await upsertMascota(user.id, {
      ...pet,
      nombre: pet.name,
      especie: normalizarEspecie(pet.data?.species),
      datos: pet.data
    })
    if (!fila) {
      if (!avisoNubeRef.current) {
        avisoNubeRef.current = true
        notify('⚠️ No se pudo sincronizar con la nube. Tus mascotas siguen guardadas en este dispositivo.', 'warning', 6000)
      }
      return null
    }
    setPets(prev => prev.map(p => (p.id === pet.id ? { ...p, remoteId: fila.id } : p)))
    return fila
  }

  // Carga inicial: nube → local, con migración en ambos sentidos
  useEffect(() => {
    if (!user?.id || testUser || enVitrina) return
    if (mascotasNubeRef.current) return
    mascotasNubeRef.current = true

    // A partir de acá las mascotas mandan sobre el CV legado de `currículums`
    petsRestoredRef.current = true

    let cancelado = false

    const sincronizar = async () => {
      const filas = await fetchMascotas(user.id)
      if (cancelado) return

      // Si el estado todavía no se hidrató, leer el caché local para no perder nada
      const locales = petsRef.current.length > 0
        ? petsRef.current
        : (cargarMascotasLocales(user.id)?.pets || [])

      // 1) La nube ya tiene mascotas: son la fuente de verdad
      if (filas.length > 0) {
        const deNube = filas.map(mascotaDesdeFila)

        // Recuperar la última mascota usada en este dispositivo (si sigue existiendo)
        const cache = cargarMascotasLocales(user.id)
        const previa = cache?.pets?.find(p => p.id === cache.activeId)
        const objetivo = (previa?.remoteId && deNube.find(p => p.id === previa.remoteId)) || deNube[0]

        setPets(deNube)
        setActivePetId(objetivo.id)
        setFormData({ ...FORM_VACIO, ...objetivo.data })
        setCamposConError([])
        notify(
          `☁️ ${deNube.length} mascota${deNube.length === 1 ? '' : 's'} cargada${deNube.length === 1 ? '' : 's'} de la nube.`,
          'info',
          3000
        )

        // Mascotas creadas sin conexión: mantenerlas y subirlas
        const huerfanas = locales.filter(p => !p.remoteId && !deNube.some(n => n.id === p.id))
        if (huerfanas.length > 0) {
          setPets([...deNube, ...huerfanas])
        }
        for (const pet of huerfanas) {
          await empujarMascotaANube(pet)
        }
        return
      }

      // 2) Nube vacía con mascotas locales: migrarlas
      if (locales.length > 0) {
        let migradas = 0
        for (const pet of locales) {
          const fila = await empujarMascotaANube(pet)
          if (fila) migradas += 1
        }
        if (migradas > 0 && !cancelado) {
          notify(
            `☁️ ${migradas} mascota${migradas === 1 ? '' : 's'} sincronizada${migradas === 1 ? '' : 's'} con la nube.`,
            'success',
            3500
          )
        }
        return
      }

      // 3) Cuenta sin mascotas: recuperar el CV legado como primera mascota
      const legado = await loadCV(user.id)
      if (cancelado) return

      const datos = legado ? formDataDesdeCV(legado) : { ...FORM_VACIO }
      if (legado) setCvSaved(true)

      const id = `pet-${Date.now()}`
      const semilla = {
        id,
        remoteId: null,
        name: datos.name,
        emoji: getSpeciesData(datos.species).emoji,
        data: datos
      }

      setPets([semilla])
      setActivePetId(id)
      setFormData(datos)

      const fila = await upsertMascota(user.id, {
        ...semilla,
        nombre: datos.name,
        especie: normalizarEspecie(datos.species),
        datos
      })
      if (fila && !cancelado) {
        setPets(prev => prev.map(p => (p.id === id ? { ...p, remoteId: fila.id } : p)))
      }
    }

    sincronizar()
    return () => { cancelado = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, testUser, enVitrina])

  // ── Acciones de mascotas ──
  const crearMascota = () => {
    if (enVitrina) { pedirCuenta('guardar'); return }
    const id = `pet-${Date.now()}`
    const datos = { ...FORM_VACIO, registryId: generarRegistro() }
    const nueva = { id, remoteId: null, name: '', emoji: '🐱', data: datos }
    setPets(prev => [...prev, nueva])
    setActivePetId(id)
    setFormData(datos)
    setCamposConError([])
    notify('🐾 Nueva mascota creada. Completá sus datos.', 'success', 3500)

    // Sincronizar con la nube (si falla, queda el respaldo local)
    empujarMascotaANube(nueva)
  }

  const cambiarMascota = (id) => {
    if (!id || id === activePetId) return
    const pet = pets.find(p => p.id === id)
    if (!pet) return

    // Guardar en la nube la mascota que dejamos, con los cambios recién hechos
    const saliente = pets.find(p => p.id === activePetId)
    if (saliente) empujarMascotaANube(saliente)

    setActivePetId(id)
    setFormData({ ...FORM_VACIO, ...(pet.data || {}) })
    setCamposConError([])
    notify(`🐾 Ahora editás a ${pet.name || 'tu mascota'}`, 'info', 2500)
  }

  const eliminarMascota = (id) => {
    if (enVitrina) { pedirCuenta('guardar'); return }
    if (pets.length <= 1) {
      notify('Necesitás al menos una mascota en tu cuenta.', 'warning')
      return
    }
    const eliminada = pets.find(p => p.id === id)
    const idRemoto = eliminada?.remoteId || (esUuid(eliminada?.id) ? eliminada.id : null)
    if (idRemoto && nubeDisponible()) {
      deleteMascota(user.id, idRemoto)
    }

    const restantes = pets.filter(p => p.id !== id)
    setPets(restantes)
    if (id === activePetId && restantes.length > 0) {
      const siguiente = restantes[0]
      setActivePetId(siguiente.id)
      setFormData({ ...FORM_VACIO, ...(siguiente.data || {}) })
      setCamposConError([])
    }
    notify(nubeDisponible() ? '🗑️ Mascota eliminada de la nube y de este dispositivo.' : '🗑️ Mascota eliminada de este dispositivo.', 'info', 3000)
  }

  // Cargar CV del usuario - Efecto separado que depende de user
  // Se ejecuta solo cuando el usuario cambia, con guardas anti-bucle
  useEffect(() => {
    if (!user?.id) return
    if (testUserRef.current) return // Modo prueba: los datos ya se cargaron desde localStorage
    if (isLoadingCVRef.current) return
    if (cvLoadedRef.current.has(user.id)) return
    if (petsRestoredRef.current) return // mascotas locales activas

    const loadCVData = async () => {
      isLoadingCVRef.current = true
      try {
        const savedCV = await loadCV(user.id)
        if (savedCV) {
          setFormData(formDataDesdeCV(savedCV))
          setCvSaved(true)
        }
        cvLoadedRef.current.add(user.id)
      } catch (err) {
        console.error('Error cargando CV (una sola vez):', err)
      } finally {
        isLoadingCVRef.current = false
      }
    }

    loadCVData()
  }, [user?.id])

  // Estado de red (PWA)
  useEffect(() => {
    const handleOnline = () => setIsOffline(false)
    const handleOffline = () => setIsOffline(true)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  // PWA - Exponer función para service worker
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      window.MiauCVShowUpdateNotice = () => {
        setShowUpdate(true)
      }
    }
  }, [])

  const handleUpdateApp = () => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then((registration) => {
        if (registration && registration.waiting) {
          registration.waiting.postMessage({ type: 'SKIP_WAITING' })
          window.location.reload()
        }
      })
    }
    setShowUpdate(false)
  }

  const updateField = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))

    // Si el campo estaba marcado en rojo y ya tiene valor, se limpia solo
    setCamposConError(prev => {
      if (!prev.includes(field)) return prev
      const lleno = Array.isArray(value)
        ? value.length > 0
        : String(value ?? '').trim() !== ''
      return lleno ? prev.filter(k => k !== field) : prev
    })
  }

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    // Mostrar vista previa inmediata en local
    const previewUrl = URL.createObjectURL(file)
    updateField('photo', file)
    updateField('photoPreview', previewUrl)
    setPhotoUploadError('')

    // Validar tipo de archivo
    if (!file.type.startsWith('image/')) {
      setPhotoUploadError('El archivo debe ser una imagen (JPG, PNG, WebP, GIF)')
      updateField('photoPreview', '')
      return
    }

    // Validar tamaño (5MB)
    if (file.size > 5 * 1024 * 1024) {
      setPhotoUploadError('La imagen no puede superar 5MB')
      updateField('photoPreview', '')
      return
    }

    // Modo prueba: mantener solo la vista previa local (no subir a Supabase)
    if (testUser) {
      // El blob: URL ya se asigna arriba; no se sube nada a la nube
      return
    }

    // Subir a Supabase solo si hay usuario autenticado
    if (user) {
      try {
        const result = await uploadCatPhoto(file, user.id)
        if (result.error) {
          setPhotoUploadError(`Error al subir: ${result.error}`)
          console.error('Error subiendo foto:', result.error)
        } else {
          // La vista previa ya está en local, pero actualizamos con la URL de Supabase para persistencia
          updateField('photoPreview', result.url)
          setPhotoUploadError('')
        }
      } catch (err) {
        setPhotoUploadError(`Error inesperado: ${err.message}`)
        console.error('Error subiendo foto:', err)
      }
    }
    // En modo demo o sin usuario, solo usamos la vista previa local
  }

  // Referencia directa a la función de descarga de CVPreview (evita carreras con useEffect)
  const downloadFnRef = useRef(null)
  
  const handleDownload = async () => {
    if (testUser) { pedirCuenta('descargar'); return }

    // Campos obligatorios: si falta algo, se detiene y se avisa
    if (!validarCV()) return

    try {
      if (downloadFnRef.current) {
        await downloadFnRef.current()
      } else {
        notify('Vista previa no disponible. Intenta de nuevo.', 'warning')
      }
    } catch (err) {
      console.error('Error al descargar:', err)
      notify('Error al descargar la imagen', 'error')
    }
  }

  const handleShare = async () => {
    if (testUser) { pedirCuenta('compartir'); return }

    // Campos obligatorios: si falta algo, se detiene y se avisa
    if (!validarCV()) return

    try {
      setShowShareModal(true)
    } catch (err) {
      console.error('Error al compartir:', err)
      notify('Error al abrir el modal de compartir', 'error')
    }
  }

  // Handler para manejar feedback de los botones en CVForm
  const handleFormAction = async (action) => {
    try {
      if (action === 'download') {
        await handleDownload()
      } else if (action === 'share') {
        await handleShare()
      } else if (action === 'save') {
        await handleSaveCV()
      }
    } catch (err) {
      console.error(`Error en ${action}:`, err)
    }
  }

  // Abrir el Perfil Felino (tabla usuarios_gato)
  const handleOpenCatProfile = () => {
    if (!user) {
      notify('Debes iniciar sesión para editar tu perfil felino', 'warning')
      return
    }
    // Modo prueba: el perfil se guarda en Supabase y requiere user_id real
    if (testUser || isTestUserId(user.id)) {
      notify('Modo PRUEBA: editar el Perfil Felino requiere una cuenta real.', 'info')
      return
    }
    setShowCatProfile(true)
  }

  const handleCloseCatProfile = () => {
    setShowCatProfile(false)
  }

  // Google OAuth
  const handleGoogleAuth = async () => {
    setAuthError('')
    // Salir del modo prueba antes de iniciar sesión real
    if (testUserRef.current) {
      testUserRef.current = null
      setTestUser(null)
      setUser(null)
    }
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin
        }
      })
      if (error) {
        setAuthError('Error al iniciar sesión con Google: ' + error.message)
      }
    } catch (err) {
      setAuthError('Error inesperado con Google: ' + err.message)
    }
  }

  // Auth functions
  const handleSignUp = async (e) => {
    e.preventDefault()
    setAuthError('')

    // Salir del modo prueba antes de registrarse
    if (testUserRef.current) {
      testUserRef.current = null
      setTestUser(null)
      setUser(null)
    }

    const { data, error } = await supabase.auth.signUp({
      email: authEmail,
      password: authPassword
    })

    if (error) {
      setAuthError(error.message)
    } else {
      notify('¡Revisa tu email para confirmar la cuenta!', 'success')
      setAuthMode('login')
    }
  }

  const handleSignIn = async (e) => {
    e.preventDefault()
    setAuthError('')

    // Salir del modo prueba antes de iniciar sesión real
    if (testUserRef.current) {
      testUserRef.current = null
      setTestUser(null)
      setUser(null)
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: authEmail,
      password: authPassword
    })

    if (error) {
      setAuthError(error.message)
    }
  }

  const handleSaveCV = async () => {
    // Vitrina: guardar requiere cuenta real
    if (testUser) { pedirCuenta('guardar'); return }

    const currentUser = testUser || user

    if (!currentUser) {
      notify('Debes iniciar sesión primero', 'warning')
      return
    }

    // Campos obligatorios: si falta algo, se detiene y se avisa
    if (!validarCV()) return

    // Mostrar estado de carga
    const saveBtn = document.querySelector('button[onclick*="handleSaveCV"]')
    if (saveBtn) {
      saveBtn.disabled = true
      saveBtn.innerHTML = '⏳ Guardando...'
    }

    try {
      let photoUrl = formData.photoPreview

      // En modo prueba, guardar localmente en localStorage
      if (testUser) {
        saveTestDataLocally(testUser.id, {
          nombre: formData.name,
          alias: formData.alias,
          edad: formData.age,
          ubicacion: formData.location,
          bandera: formData.flag,
          color_pelaje: formData.furColor,
          patron: formData.furPattern,
          foto_url: photoUrl,
          horas_sueño: formData.sleepHours,
          salario_deseado: formData.desiredSalary,
          compatibilidad: formData.compatibility,
          fondo: formData.background,
          profesiones: formData.professional,
          habilidades: formData.skills,
          medallas: formData.medals,
          photo: formData.photo,
          photoPreview: formData.photoPreview,
      photoPosition: formData.photoPosition ?? 50,
          combo: formData.combo
        })
        setCvSaved(true)
        notify('¡CV guardado en modo PRUEBA! Solo en este dispositivo.', 'success')
        if (saveBtn) {
          saveBtn.disabled = false
          saveBtn.innerHTML = '💾 Guardar'
        }
        return
      }

      // Modo real: subir foto a Supabase si es necesario
      if (formData.photo && formData.photoPreview.startsWith('blob:')) {
        const result = await uploadCatPhoto(formData.photo, user.id)
        if (result.error) {
          notify('Error al subir la foto: ' + result.error, 'error')
          return
        }
        photoUrl = result.url
      }

      const result = await saveCV(user.id, formData, photoUrl)

      // Sincronizar la mascota activa (incluye los datos del DNI frente/dorso)
      const activa = petsRef.current.find(p => p.id === activePetId)
      const filaMascota = activePetId
        ? await empujarMascotaANube({ ...(activa || { id: activePetId }), name: formData.name, data: formData })
        : null

      if ((result && result.id) || filaMascota) {
        setCvSaved(true)
        notify(
          filaMascota
            ? '☁️ CV y mascota guardados en la nube.'
            : '¡CV guardado en la nube!',
          'success'
        )
      } else {
        notify('No se pudo guardar el CV. Verifica tu sesión y los datos del formulario.', 'error')
      }
    } catch (err) {
      console.error('Error al guardar CV:', err)
      // Mostrar el mensaje real del error si está disponible
      const errorMsg = err?.message || 'Error inesperado al guardar'
      notify(`Error al guardar: ${errorMsg}`, 'error')
    } finally {
      // Restaurar botón
      if (saveBtn && !testUser) {
        saveBtn.disabled = false
        saveBtn.innerHTML = '💾 Guardar'
      }
    }
  }


  // Activar un usuario de prueba
  const activateTestUser = (testKey) => {
    const testUserData = TEST_USERS[testKey]
    if (!testUserData) return

    // Cargar datos guardados localmente o usar datos por defecto
    const saved = loadTestDataLocally(testUserData.id) || {}

    const testUserObj = {
      id: testUserData.id,
      email: testUserData.email,
      raw_user_meta_data: testUserData.raw_user_meta_data
    }

    // Marcar modo prueba ANTES de setear user (protege listeners de auth)
    testUserRef.current = testUserObj

    setTestUser(testUserObj)
    setUser(testUserObj)
    setLoading(false)

    // Cargar datos del CV de prueba
    setFormData({
      name: saved.nombre || testUserData.nombre,
      alias: saved.alias || testUserData.alias,
      age: saved.edad !== undefined ? String(saved.edad) : String(testUserData.edad),
      location: saved.ubicacion || testUserData.ubicacion,
      flag: saved.bandera || testUserData.bandera,
      furColor: saved.color_pelaje || testUserData.color_pelaje,
      furPattern: saved.patron || testUserData.patron,
      species: saved.especie || testUserData.especie || 'gato',
      breed: saved.raza || testUserData.raza || '',
      favoriteFood: saved.alimento_preferido || testUserData.alimento_preferido || '',
      hunterLevel: saved.nivel_cazador || testUserData.nivel_cazador || '',
      gifts: Array.isArray(saved.regalos) ? saved.regalos : (Array.isArray(testUserData.regalos) ? testUserData.regalos : []),
      professional: saved.profesiones || testUserData.profesiones,
      skills: saved.habilidades || testUserData.habilidades,
      schedule: saved.horas_sueño ? 'flexible' : 'Mañana (7-14h)',
      sleepHours: saved.horas_sueño || testUserData.horas_sueño,
      desiredSalary: saved.salario_deseado || testUserData.salario_deseado,
      compatibility: saved.compatibilidad || testUserData.compatibilidad,
      background: saved.fondo || testUserData.fondo,
      medals: saved.medallas || testUserData.medallas,
      photo: saved.photo || testUserData.photo,
      photoPreview: saved.photoPreview || testUserData.foto_url || '',
      photoPosition: saved.photoPosition || 50,
      combo: saved.combo || null
    })
    setCvSaved(true)

    // Mostrar aviso de modo prueba
    notify('Modo PRUEBA activado: los datos se guardan solo en este dispositivo.', 'info')
  }


  // Salir de modo prueba o cerrar sesión real
  const handleSignOut = async () => {
    if (testUser) {
      // Salir de modo prueba
      clearTestDataLocally(testUser.id)
      limpiarDatosLocalesDeUsuario(testUser.id)
      testUserRef.current = null
      setTestUser(null)
      setUser(null)
      setFormData({
        name: '', alias: '', age: '', location: '', flag: '🇺🇸',
        furColor: '', furPattern: 'Regular', professional: [], skills: {},
        schedule: 'Mañana (7-14h)', sleepHours: 12, desiredSalary: '',
        compatibility: 'Muy compatible', background: 'pastel-blue',
        medals: [], photo: null, photoPreview: '', photoPosition: 50, combo: null
      })
      setCvSaved(false)
      cvLoadedRef.current.clear()
      setShowCatProfile(false)
      notify('Modo PRUEBA desactivado. ¡Hasta pronto!', 'info')
      return
    }

    // Cerrar sesión real de Supabase
    const idQueSale = user?.id
    await supabase.auth.signOut()
    limpiarDatosLocalesDeUsuario(idQueSale)
    setUser(null)
    setAuthError('')
    setFormData({
      name: '', alias: '', age: '', location: '', flag: '🇺🇸',
      furColor: '', furPattern: 'Regular', professional: [], skills: {},
      schedule: 'Mañana (7-14h)', sleepHours: 12, desiredSalary: '',
      compatibility: 'Muy compatible', background: 'pastel-blue',
      medals: [], photo: null, photoPreview: '', photoPosition: 50, combo: null
    })
    setCvSaved(false)
    cvLoadedRef.current.clear()
    setShowCatProfile(false)
  }

  const LoginScreen = () => (
    <>
      <header className="cv-header" style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '1rem'
      }}>
        <h1 style={{ margin: 0, fontSize: 'var(--font-size-xxxl)', fontWeight: 700 }}>🐾 PatitasCV</h1>
      </header>

      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.5rem' }}>
        <button
          type="button"
          className="landing__back"
          onClick={() => setShowAuth(false)}
        >
          ← Volver a la presentación
        </button>
      </div>

      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: 'calc(100vh - 80px)',
        background: 'var(--gradient-cats-cafe)',
        padding: '2rem'
      }}>
        <div className="clay-card" style={{
          background: 'var(--surface-0)',
          borderRadius: 'var(--radius-xl)',
          padding: '2rem',
          boxShadow: 'var(--shadow-xl)',
          maxWidth: '400px',
          width: '100%',
          border: '1px solid var(--color-border-light)'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
            <h1 style={{ margin: 0, fontSize: 'var(--font-size-xxxl)', fontWeight: 700, fontFamily: 'var(--font-family-heading)' }}>🐾 PatitasCV</h1>
            <p style={{ color: 'var(--text-soft)', margin: '0.5rem 0', fontSize: 'var(--font-size-base)' }}>Inicia sesión o regístrate</p>
          </div>

          {/* Botón Google OAuth */}
          <button
            type="button"
            className="clay-google"
            onClick={handleGoogleAuth}
            style={{
              width: '100%',
              padding: '0.75rem 1rem',
              borderRadius: 'var(--radius-md)',
              border: '2px solid var(--color-accent-primary)',
              background: 'var(--surface-0)',
              color: 'var(--text-2)',
              cursor: 'pointer',
              fontSize: 'var(--font-size-base)',
              fontWeight: 500,
              fontFamily: 'var(--font-family-heading)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              marginBottom: '1rem',
              transition: 'all 0.2s ease'
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" style={{ marginRight: '0.5rem' }}>
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continuar con Google
          </button>

          {authError && (
            <div style={{
              background: 'var(--danger-bg)',
              color: 'var(--danger-fg)',
              padding: 'var(--spacing-md)',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1rem',
              fontSize: 'var(--font-size-sm)'
            }}>
              {authError}
            </div>
          )}

          <form onSubmit={authMode === 'signup' ? handleSignUp : handleSignIn}>
            <div style={{ marginBottom: '1rem' }}>
              <input
                type="email"
                className="clay-field"
                placeholder="Email"
                value={authEmail}
                onChange={e => setAuthEmail(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: 'var(--spacing-md) var(--spacing-lg)',
                  borderRadius: 'var(--radius-md)',
                  border: '2px solid var(--color-border-medium)',
                  fontSize: 'var(--font-size-base)'
                }}
              />
            </div>
            <div style={{ marginBottom: '1.5rem' }}>
              <input
                type="password"
                className="clay-field"
                placeholder="Contraseña"
                value={authPassword}
                onChange={e => setAuthPassword(e.target.value)}
                required
                minLength="6"
                style={{
                  width: '100%',
                  padding: 'var(--spacing-md) var(--spacing-lg)',
                  borderRadius: 'var(--radius-md)',
                  border: '2px solid var(--color-border-medium)',
                  fontSize: 'var(--font-size-base)'
                }}
              />
            </div>
            <button
              type="submit"
              style={{
                width: '100%',
                padding: 'var(--spacing-md)',
                borderRadius: 'var(--radius-md)',
                border: 'none',
                background: 'var(--color-accent-primary)',
                color: 'var(--on-accent)',
                fontSize: 'var(--font-size-base)',
                fontWeight: 500,
                cursor: 'pointer'
              }}
            >
              {authMode === 'signup' ? 'Crear Cuenta' : 'Iniciar Sesión'}
            </button>
          </form>

          <div style={{
            textAlign: 'center',
            marginTop: '1rem',
            color: 'var(--text-faint)',
            fontSize: 'var(--font-size-sm)'
          }}>
            {authMode === 'login' ? (
              <>
                ¿No tienes cuenta?{' '}
                <button
                  onClick={() => setAuthMode('signup')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--color-accent-primary)',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    padding: 0
                  }}
                >
                  Regístrate
                </button>
              </>
            ) : (
              <>
                ¿Ya tienes cuenta?{' '}
                <button
                  onClick={() => setAuthMode('login')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--color-accent-primary)',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    padding: 0
                  }}
                >
                  Inicia sesión
                </button>
              </>
            )}
          </div>

          {/* Vitrina de muestra · acceso discreto y colapsado (mobile-first) */}
          <details className="demo-gate">
            <summary className="demo-gate__summary">
              <span aria-hidden="true">🧪</span>
              <span>¿Solo querés mirar? <strong>Ver la vitrina de muestra</strong></span>
              <span className="demo-gate__chevron" aria-hidden="true">▾</span>
            </summary>
            <div className="demo-gate__body">
              <p className="demo-gate__hint">
                Credenciales de ejemplo en <strong>modo solo lectura</strong>: podés explorar,
                pero no editar ni descargar. Para armar la tuya, creá una cuenta.
              </p>
              <div className="demo-gate__chips">
                {Object.entries(TEST_USERS).map(([key, testProfile]) => (
                  <button
                    key={key}
                    type="button"
                    className="demo-chip"
                    onClick={() => activateTestUser(key)}
                    title={`Ver la credencial de ${testProfile.nombre}`}
                  >
                    <span aria-hidden="true">{testProfile.alias.split(' ')[0]}</span>
                    <span>{testProfile.nombre}</span>
                  </button>
                ))}
              </div>
            </div>
          </details>

          <div style={{
            textAlign: 'center',
            marginTop: '1.5rem',
            padding: '1rem',
            fontSize: 'var(--font-size-xs)',
            color: 'var(--text-soft)'
          }}>
            <p style={{ margin: '0.25rem 0' }}>🐾 PatitasCV - Credenciales para mascotas</p>
            <p style={{ margin: '0.25rem 0', fontSize: '10px', opacity: 0.85 }}>
              con 🐱 Jacinto como gato fundador
            </p>
            <p style={{ margin: 0, color: 'var(--accent)' }}>
            creado por{' '}
            <a
              href="https://www.instagram.com/jacinto.cards"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-ig-link"
            >
              <strong style={{ fontWeight: 600 }}>@Jacinto.Cards</strong>
            </a>
          </p>
          </div>
        </div>
      </div>
    </>
  )

  if (loading && !user) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        background: 'var(--gradient-cats-cafe)'
      }}>
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ fontSize: 'var(--font-size-xxxl)', fontWeight: 700, fontFamily: 'var(--font-family-heading)' }}>🐾 PatitasCV</h1>
          <p style={{ color: 'var(--text-soft)' }}>Cargando...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    if (!showAuth) {
      return (
        <>
          <Landing
            onEntrar={() => setShowAuth(true)}
            onVitrina={() => activateTestUser('test-pelusa')}
            onAliados={abrirRegistroAliado}
          />
          <PartnerRegisterModal
            open={showPartnerRegister}
            onClose={cerrarRegistroAliado}
            onNotify={notify}
          />
          <ToastHost toasts={toasts} onDismiss={dismissToast} />
        </>
      )
    }

    return (
      <>
        <LoginScreen />
        <ToastHost toasts={toasts} onDismiss={dismissToast} />
      </>
    )
  }

  // Vista dedicada /superadmin: nunca "pantalla en blanco"
  if (rutaAdmin) {
    const autorizado = adminEstado === 'ok' && Boolean(esSuperAdmin) && !enVitrina && !testUser

    // Mientras se confirma la sesión / app_admins, mostramos un estado de carga
    if (!autorizado) {
      const verificando = adminEstado === 'verificando' || loading
      return (
        <>
          <div className="adm-boot" role="status" aria-live="polite">
            <p className="adm-boot__kicker">Consola interna</p>
            <h1 className="adm-boot__title">
              {verificando ? 'Verificando permisos…' : 'Acceso restringido'}
            </h1>
            <p className="adm-boot__sub">
              {verificando
                ? 'Comprobando tu sesión en public.app_admins. Un segundo.'
                : 'Esta cuenta no tiene permisos de superadmin. Te llevamos a la app…'}
            </p>
            <div className="adm-boot__actions">
              {!verificando ? (
                <button type="button" className="adm-btn adm-btn--primary" onClick={cerrarConsolaAdmin}>
                  ← Volver a la app
                </button>
              ) : null}
              <button type="button" className="adm-btn adm-btn--ghost" onClick={() => setRutaAdmin(false)}>
                Cancelar
              </button>
            </div>
          </div>
          <ToastHost toasts={toasts} onDismiss={dismissToast} />
        </>
      )
    }

    return (
      <>
        <SuperAdminPanel
          modo="pagina"
          open
          onClose={cerrarConsolaAdmin}
          onNotify={notify}
          user={user}
        />
        <ToastHost toasts={toasts} onDismiss={dismissToast} />
      </>
    )
  }

  // Vista dedicada: Perfil Felino (tabla usuarios_gato)
  if (showCatProfile) {
    return (
      <div className="app-container" style={{
        minHeight: '100vh',
          background: 'var(--gradient-cats-cafe)',
        padding: 'var(--spacing-lg)'
      }}>
        <CatProfile user={user} onClose={handleCloseCatProfile} especie={formData.species || 'gato'} />
        <ToastHost toasts={toasts} onDismiss={dismissToast} />

        <button
          type="button"
          onClick={() => setShowAppearance(true)}
          aria-haspopup="dialog"
          aria-expanded={showAppearance}
          aria-label="Cambiar apariencia (modo y tema)"
          style={{
            position: 'fixed',
            bottom: '16px',
            right: '16px',
            zIndex: 2000,
            width: '44px',
            height: '44px',
            borderRadius: '50%',
            border: '2px solid var(--border-strong)',
            background: 'var(--surface-0)',
            color: 'var(--text-1)',
            cursor: 'pointer',
            fontSize: '1.15rem',
            boxShadow: 'var(--shadow-md)'
          }}
        >
          🎨
        </button>

        {showAppearance && (
          <AppearancePanel
            mode={appearanceMode}
            theme={appearanceTheme}
            onChangeMode={handleChangeMode}
            onChangeTheme={handleChangeTheme}
            onClose={() => setShowAppearance(false)}
            panelRef={appearancePanelRef}
          />
        )}
      </div>
    )
  }

  return (
    <div className="app-container" style={{
      minHeight: '100vh',
    }}>
      {/* Desktop Tabs */}
      <div className="desktop-only" style={{
        display: 'flex',
        background: 'var(--surface-0)',
        boxShadow: 'var(--shadow-sm)',
        padding: 'var(--spacing-sm)',
        marginBottom: 'var(--spacing-lg)',
        borderRadius: 'var(--radius-lg)',
        justifyContent: 'center',
        gap: 'var(--spacing-sm)',
        border: '1px solid var(--color-border-light)'
      }}>
        <button
          onClick={() => setActiveTab('cv')}
          style={{
            flex: 1,
            padding: 'var(--spacing-md) var(--spacing-lg)',
            borderRadius: 'var(--radius-full)',
            border: 'none',
            background: activeTab === 'cv' ? 'var(--color-accent-primary)' : 'var(--color-bg-secondary)',
            color: activeTab === 'cv' ? 'var(--on-accent)' : 'var(--text-2)',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: 'var(--font-size-base)',
            transition: 'all 0.2s ease',
            fontFamily: 'var(--font-family-heading)',
            minHeight: '44px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem'
          }}
        >
          📄 Mi CV
        </button>
        <button
          onClick={() => setActiveTab('social')}
          style={{
            flex: 1,
            padding: 'var(--spacing-md) var(--spacing-lg)',
            borderRadius: 'var(--radius-full)',
            border: 'none',
            background: activeTab === 'social' ? 'var(--color-accent-primary)' : 'var(--color-bg-secondary)',
            color: activeTab === 'social' ? 'var(--on-accent)' : 'var(--text-2)',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: 'var(--font-size-base)',
            transition: 'all 0.2s ease',
            fontFamily: 'var(--font-family-heading)',
            minHeight: '44px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem'
          }}
        >
          🐱 Muro Social
        </button>
        <button
          onClick={() => setActiveTab('match')}
          style={{
            flex: 1,
            padding: 'var(--spacing-md) var(--spacing-lg)',
            borderRadius: 'var(--radius-full)',
            border: 'none',
            background: activeTab === 'match' ? 'var(--color-accent-primary)' : 'var(--color-bg-secondary)',
            color: activeTab === 'match' ? 'var(--on-accent)' : 'var(--text-2)',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: 'var(--font-size-base)',
            transition: 'all 0.2s ease',
            fontFamily: 'var(--font-family-heading)',
            minHeight: '44px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem'
          }}
        >
          💘 Match Felino
        </button>
      </div>

      {/* Contenido basado en tab */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        {activeTab === 'cv' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-lg)' }}>
            {/* Header con usuario y logout */}
            <header className="cv-header glass-card-light" style={{
              padding: 'var(--spacing-lg) var(--spacing-xl)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '1px solid var(--color-border-light)',
              marginBottom: 'var(--spacing-lg)',
              minHeight: '44px'
            }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 'var(--font-size-xl)', fontWeight: 700, fontFamily: 'var(--font-family-heading)' }}>🐾 PatitasCV</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)', marginTop: '2px', flexWrap: 'wrap' }}>
                  <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', opacity: 0.8 }}>
                    {user?.email || 'Usuario'}
                  </p>
                  {testUser && (
                    <span style={{
                      background: 'var(--color-accent-error)',
                      color: 'var(--on-accent)',
                      padding: '2px 8px',
                      borderRadius: 'var(--radius-full)',
                      fontSize: 'var(--font-size-xs)',
                      fontWeight: 700,
                      fontFamily: 'var(--font-family-heading)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}>
                      🧪 MODO PRUEBA
                    </span>
                  )}
                  {cvSaved && (
                    <span style={{
                      background: 'var(--color-accent-secondary)',
                      color: 'var(--on-accent)',
                      padding: '2px 8px',
                      borderRadius: 'var(--radius-full)',
                      fontSize: 'var(--font-size-xs)',
                      fontWeight: 600,
                      fontFamily: 'var(--font-family-heading)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}>
                      {testUser ? '✅ Guardado localmente' : '✅ Guardado en la nube'}
                    </span>
                  )}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 'var(--spacing-sm)', alignItems: 'center' }}>
                <button
                  onClick={() => handleFormAction('save')}
                  className="btn btn-primary"
                  id="save-cv-btn"
                  style={{
                    background: 'var(--color-accent-primary)',
                    borderColor: 'var(--color-accent-primary-dark)',
                    padding: '0.5rem 1rem',
                    fontSize: 'var(--font-size-sm)',
                    minHeight: '44px'
                  }}
                >
                  {enVitrina ? '🔒 Guardar' : '💾 Guardar'}
                </button>
                <button
                  onClick={handleOpenCatProfile}
                  className="btn btn-secondary"
                  style={{
                    background: 'var(--surface-0)',
                    borderColor: 'var(--color-accent-primary)',
                    color: 'var(--color-accent-primary)',
                    padding: '0.5rem 1rem',
                    fontSize: 'var(--font-size-sm)',
                    minHeight: '44px'
                  }}
                >
                  🐱 Mi Perfil
                </button>
                {esSuperAdmin ? (
                  <button
                    type="button"
                    onClick={abrirConsolaAdmin}
                    className="btn btn-secondary admin-fab"
                    aria-haspopup="dialog"
                    title="Panel interno (solo superadmins)"
                  >
                    🛡️ Modo Dios
                  </button>
                ) : null}
                <button
                  onClick={handleSignOut}
                  className="btn btn-secondary"
                  style={{
                    background: 'var(--btn-neutral-bg)',
                    borderColor: 'var(--btn-neutral-border)',
                    padding: '0.5rem 1rem',
                    fontSize: 'var(--font-size-sm)',
                    minHeight: '44px'
                  }}
                >
                  {enVitrina ? '🚪 Salir de la vitrina' : '🚪 Salir'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAppearance(true)}
                  aria-haspopup="dialog"
                  aria-expanded={showAppearance}
                  aria-label="Cambiar apariencia (modo y tema)"
                  title="Apariencia"
                  className="btn btn-secondary"
                  style={{
                    background: 'var(--surface-0)',
                    borderColor: 'var(--border-strong)',
                    padding: '0.5rem 0.75rem',
                    fontSize: 'var(--font-size-base)',
                    minHeight: '44px',
                    minWidth: '44px'
                  }}
                >
                  🎨
                </button>
              </div>
            </header>

            {/* Selector de mascotas (varias mascotas por usuario) */}
            <PetSwitcher
              pets={pets}
              activeId={activePetId}
              onSelect={cambiarMascota}
              onAdd={crearMascota}
              onDelete={eliminarMascota}
              disabled={enVitrina}
            />

            <div className="two-column-layout">
              {/* Columna izquierda - Formulario scrollable */}
              <div className="form-scrollable" style={{ minWidth: 0 }}>
                <CVForm
                  formData={formData}
                  updateField={updateField}
                  onPhotoUpload={handlePhotoUpload}
                  onDownload={handleDownload}
                  onNuevaMascota={crearMascota}
                  onShare={handleShare}
                  onSave={handleSaveCV}
                  onNotify={notify}
                  photoUploadError={photoUploadError}
                  setPhotoUploadError={setPhotoUploadError}
                  readOnly={enVitrina}
                  onLockedAction={pedirCuenta}
                  errors={camposConError}
                  validationTick={validationTick}
                  onClearErrors={limpiarErrores}
                />
              </div>

              {/* Columna derecha - Vista previa sticky */}
              <div className="preview-sticky glass-card-light" style={{ padding: 'var(--spacing-lg)' }}>
                <CVPreview
                  key={activePetId || 'pet-unica'}
                  formData={formData}
                  onDownload={handleDownload}
                  onNuevaMascota={crearMascota}
                  onDownloadReady={(fn) => { downloadFnRef.current = fn }}
                  showShareModal={showShareModal}
                  setShowShareModal={setShowShareModal}
                  previewImage={previewImage}
                  setPreviewImage={setPreviewImage}
                  user={user}
                  onNotify={notify}
                  onValidate={validarCV}
                  onOpenPartnerRegister={abrirRegistroAliado}
                  onActivarFamilia={activarFamilia}
                  readOnly={enVitrina}
                  onLockedAction={pedirCuenta}
                  errors={camposConError}
                  validationTick={validationTick}
                  pets={pets}
                  activePetId={activePetId}
                />
              </div>
            </div>
          </div>
        ) : activeTab === 'social' ? (
          <SocialFeed user={user} CVData={formData} isDemo={enVitrina} onNotify={notify} onOpenPartnerRegister={abrirRegistroAliado} />
        ) : (
          <CatMatch user={user} CVData={formData} isDemo={enVitrina} onNotify={notify} />
        )}

        {/* Panel Superadmin · "Modo Dios" (portal + Escape) */}
        <SuperAdminPanel
          open={showAdminPanel && !rutaAdmin}
          onClose={cerrarConsolaAdmin}
          onNotify={notify}
          user={user}
        />

        {/* Registro de profesionales y marcas (portal + Escape) */}
        <PartnerRegisterModal
          open={showPartnerRegister}
          onClose={cerrarRegistroAliado}
          onNotify={notify}
        />

        {/* Candado de la vitrina de muestra (portal + Escape) */}
        <VitrinaLockModal
          open={Boolean(lockMotivo)}
          motivo={lockMotivo}
          onGoogle={() => {
            cerrarCandado()
            handleGoogleAuth()
          }}
          onExit={() => {
            cerrarCandado()
            handleSignOut()
          }}
          onClose={cerrarCandado}
        />

        {/* Notificación PWA */}
        <PWANotification showUpdate={showUpdate} onUpdate={handleUpdateApp} />

        {/* Toasts no bloqueantes */}
        <ToastHost toasts={toasts} onDismiss={dismissToast} />

        {/* Selector de apariencia (modo Día/Noche/Auto + tema) */}
        {showAppearance && (
          <AppearancePanel
            mode={appearanceMode}
            theme={appearanceTheme}
            onChangeMode={handleChangeMode}
            onChangeTheme={handleChangeTheme}
            onClose={() => setShowAppearance(false)}
            panelRef={appearancePanelRef}
          />
        )}

        {/* Indicador offline */}
        {isOffline && user && (
          <div style={{
            position: 'fixed',
            bottom: '70px',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'var(--accent-warning)',
            color: 'var(--on-accent)',
            padding: '0.5rem 1rem',
            borderRadius: 'var(--radius-full)',
            fontSize: 'var(--font-size-sm)',
            animation: 'slideUp 0.3s ease-out',
            zIndex: 1000,
            boxShadow: 'var(--shadow-sm)'
          }}>
            🐱 Modo offline - Algunos datos pueden no estar actualizados
          </div>
        )}
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav">
        <button
          onClick={() => setActiveTab('cv')}
          className={activeTab === 'cv' ? 'active' : ''}
        >
          📄
          <span>CV</span>
        </button>
        <button
          onClick={() => setActiveTab('social')}
          className={activeTab === 'social' ? 'active' : ''}
        >
          🐱
          <span>Social</span>
        </button>
        <button
          onClick={() => setActiveTab('match')}
          className={activeTab === 'match' ? 'active' : ''}
        >
          💘
          <span>Match</span>
        </button>
      </nav>
    </div>
  )
}

export default App
