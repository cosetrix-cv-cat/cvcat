import React, { useState, useMemo, useEffect, useRef } from 'react'
import {
  flagOptions,
  furPatternOptions,
  skills,
  schedules,
  compatibilityOptions,
  backgrounds,
  levels,
  furColorOptions,
  species,
  getSpeciesData,
  salaryPresets,
  cargarSugerenciasEspecie,
  guardarSugerenciaEspecie,
  eliminarSugerenciaEspecie,
  limpiarRasgo,
  RASGO_MAX_LARGO
} from '../data/catOptions.js'

const CUSTOM_COLORS_KEY = 'miaucv_custom_colors'

// Convierte un código ISO-3166 alfa-2 (AR) en su bandera emoji (🇦🇷)
const flagFromCountryCode = (iso2) => {
  if (typeof iso2 !== 'string' || iso2.length !== 2) return ''
  try {
    return iso2.toUpperCase().replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)))
  } catch {
    return ''
  }
}

// Lee los colores personalizados guardados en este dispositivo
const leerColoresGuardados = () => {
  try {
    const raw = localStorage.getItem(CUSTOM_COLORS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed)
      ? parsed.filter(c => c && typeof c.value === 'string' && typeof c.label === 'string')
      : []
  } catch {
    return []
  }
}

// ── Campo de texto con sugerencias desplegables ──────────────
// Al enfocar o pulsar la flecha muestra TODAS las opciones de la
// especie (aunque ya haya texto escrito) y sigue permitiendo
// escribir libremente. Sin datalist: así no hay que borrar nada.
function SuggestionField({
  id,
  value,
  options = [],
  onChange,
  placeholder,
  required = false,
  emptyLabel = 'Sin sugerencias para esta especie'
}) {
  const [open, setOpen] = useState(false)
  const [filtro, setFiltro] = useState('')
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!open) return

    const onDocDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false)
        setFiltro('')
      }
    }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        setFiltro('')
      }
    }

    document.addEventListener('mousedown', onDocDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const visibles = filtro
    ? options.filter(o => String(o).toLowerCase().includes(filtro.toLowerCase()))
    : options

  const abrir = () => {
    setFiltro('')
    setOpen(true)
  }

  return (
    <div className="suggest" ref={wrapRef}>
      <div className="suggest__control">
        <input
          id={id}
          type="text"
          className="input"
          value={value}
          onChange={(e) => {
            onChange(e.target.value)
            setFiltro(e.target.value)
            setOpen(true)
          }}
          onFocus={abrir}
          onClick={() => { if (!open) abrir() }}
          placeholder={placeholder}
          aria-required={required}
          aria-expanded={open}
          aria-controls={`${id}-lista`}
          role="combobox"
          autoComplete="off"
        />
        <button
          type="button"
          className="suggest__toggle"
          aria-label="Mostrar todas las sugerencias"
          aria-expanded={open}
          tabIndex={-1}
          onClick={() => (open ? setOpen(false) : abrir())}
        >
          ▾
        </button>
      </div>

      {open && (
        <ul className="suggest__list" id={`${id}-lista`} role="listbox">
          {visibles.length === 0 ? (
            <li className="suggest__empty">{emptyLabel}</li>
          ) : (
            visibles.map((opt) => (
              <li key={opt}>
                <button
                  type="button"
                  role="option"
                  aria-selected={opt === value}
                  className={`suggest__option${opt === value ? ' is-selected' : ''}`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChange(opt)
                    setOpen(false)
                    setFiltro('')
                  }}
                >
                  {opt}
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}

// ============================================================
// MAÑAS Y SUPERPODERES · atajos rápidos por especie
// ============================================================
const QUIRKS_POR_ESPECIE = {
  gato: [
    'Duerme en cajas 📦',
    'Ronronea afinado 🎶',
    'Abre puertas 🚪',
    'Caza láser 🔴',
    'Hace pan (biscuits) 🍞',
    'Domina el teclado ⌨️'
  ],
  perro: [
    'Cola a 200 rpm 🌀',
    'Detecta el queso a 3 cuadras 🧀',
    'Trae la pelota (a veces) 🎾',
    'Habla con las orejas 👂',
    'Excava túneles secretos 🕳️',
    'Saluda a todos en la calle 👋'
  ],
  ave: [
    'Silba la intro de la novela 🎵',
    'Repite “¡hola!” con estilo 🗣️',
    'Ordena el hombro 🧭',
    'Baila frente al espejo 🪩',
    'Aprende ringtones 📱',
    'Despierta a todos a las 6 ☀️'
  ],
  otro: [
    'Cava túneles que nadie pidió 🕳️',
    'Salta como resorte 🦘',
    'Roe agendas 📓',
    'Duerme en modo pan 🥐',
    'Se esconde en el heno 🌾',
    'Hace zoomies de medianoche 🌙'
  ]
}

// ============================================================
// ASISTENTE EXPRÉS · 3 pasos para la primera credencial
// ============================================================
function ExpresWizard({
  formData,
  updateField,
  onPhotoUpload,
  photoUploadError,
  speciesList,
  speciesData,
  profesiones,
  medallas,
  colorOptions,
  patrones,
  paso,
  onPaso,
  onCompleto,
  onClearErrors,
  readOnly
}) {
  const PASOS = ['Especie y nombre', 'Foto o pelaje', 'Profesión y medalla']
  const colores = (colorOptions || []).slice(0, 8)
  const profesTop = (profesiones || []).slice(0, 8)
  const medallasTop = (medallas || []).slice(0, 8)

  const profesionActiva = Array.isArray(formData.professional) ? formData.professional[0] : null
  const medallaActiva = Array.isArray(formData.medals) ? formData.medals[0] : null

  const agregarProfesion = (prof) => {
    const existentes = Array.isArray(formData.professional) ? formData.professional : []
    const yaEsta = existentes.some(p => p.id === prof.id)
    const nueva = yaEsta
      ? existentes.filter(p => p.id !== prof.id)
      : [...existentes, { id: prof.id, name: prof.name, level: prof.level || 1, description: prof.description, icon: prof.icon }]
    updateField('professional', nueva)
    if (nueva.length > 0 && typeof onClearErrors === 'function') onClearErrors(['professional'])
  }

  const agregarMedalla = (medalla) => {
    const existentes = Array.isArray(formData.medals) ? formData.medals : []
    const yaEsta = existentes.some(m => m.id === medalla.id)
    const nueva = yaEsta
      ? existentes.filter(m => m.id !== medalla.id)
      : [...existentes, { id: medalla.id, name: medalla.name, emoji: medalla.emoji, color: medalla.color }]
    updateField('medals', nueva)
    if (nueva.length > 0 && typeof onClearErrors === 'function') onClearErrors(['medals'])
  }

  const avanzar = () => {
    // Al pasar de paso, limpia el rojo de lo que ya quedó completo
    if (typeof onClearErrors === 'function') {
      if (paso === 1) onClearErrors(['name', 'alias'])
      if (paso === 2) onClearErrors(['furColor', 'breed'])
      if (paso === 3) onClearErrors(['professional', 'medals'])
    }
    if (paso < 3) onPaso(paso + 1)
    else onCompleto()
  }

  return (
    <section className="wizard" aria-label="Asistente exprés en 3 pasos">
      <header className="wizard__head">
        <p className="wizard__kicker">✨ Modo exprés</p>
        <ol className="wizard__steps">
          {PASOS.map((titulo, i) => {
            const n = i + 1
            const estado = n === paso ? 'is-active' : n < paso ? 'is-done' : ''
            return (
              <li key={titulo} className={`wizard__step ${estado}`.trim()}>
                <button
                  type="button"
                  className="wizard__step-btn"
                  onClick={() => onPaso(n)}
                  aria-current={n === paso ? 'step' : undefined}
                >
                  <span className="wizard__step-num" aria-hidden="true">{n < paso ? '✓' : n}</span>
                  <span className="wizard__step-label">{titulo}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </header>

      <div className="wizard__body">
        {paso === 1 && (
          <div className="wizard__block" data-field="name">
            <p className="wizard__hint">¿Qué mascota es y cómo se llama?</p>

            <div className="species-picker__row" role="group" aria-label="Especie de la mascota">
              {(speciesList || []).map(sp => {
                const active = formData.species === sp.value
                return (
                  <button
                    key={sp.value}
                    type="button"
                    className={`species-chip${active ? ' is-active' : ''}`}
                    aria-pressed={active}
                    onClick={() => updateField('species', sp.value)}
                  >
                    <span className="species-chip__emoji" aria-hidden="true">{sp.emoji}</span>
                    <span className="species-chip__text">{sp.label}</span>
                  </button>
                )
              })}
            </div>

            <label className="wizard__field" htmlFor="expres-name">
              <span>Nombre *</span>
              <input
                id="expres-name"
                type="text"
                className="input"
                value={formData.name || ''}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder={speciesData?.placeholders?.name || 'Nombre de la mascota'}
                maxLength={40}
              />
            </label>

            <label className="wizard__field" htmlFor="expres-alias">
              <span>Alias (opcional)</span>
              <input
                id="expres-alias"
                type="text"
                className="input"
                value={formData.alias || ''}
                onChange={(e) => updateField('alias', e.target.value)}
                placeholder="Ej: Pelusa"
                maxLength={40}
              />
            </label>
          </div>
        )}

        {paso === 2 && (
          <div className="wizard__block">
            <p className="wizard__hint">Una foto o un color de pelaje: lo que tengas a mano.</p>

            <label className="wizard__field" htmlFor="expres-photo">
              <span>Foto (opcional)</span>
              <input id="expres-photo" type="file" accept="image/*" className="input" onChange={onPhotoUpload} />
            </label>

            {photoUploadError && <p className="wizard__error">⚠️ {photoUploadError}</p>}

            {formData.photoPreview && (
              <img className="wizard__photo" src={formData.photoPreview} alt="Vista previa de la foto" />
            )}

            <div className="wizard__field">
              <span>Color de pelaje *</span>
              <div className="wizard__colors" role="group" aria-label="Color de pelaje">
                {colores.map(color => (
                  <button
                    key={color.value}
                    type="button"
                    className={`wizard__color${formData.furColor === color.value ? ' is-active' : ''}`}
                    style={{ background: color.value }}
                    aria-label={color.name}
                    aria-pressed={formData.furColor === color.value}
                    onClick={() => {
                      updateField('furColor', color.value)
                      if (typeof onClearErrors === 'function') onClearErrors(['furColor'])
                    }}
                    title={color.name}
                  />
                ))}
              </div>
            </div>

            <label className="wizard__field" htmlFor="expres-breed">
              <span>Raza *</span>
              <select
                id="expres-breed"
                className="select"
                value={formData.breed || ''}
                onChange={(e) => updateField('breed', e.target.value)}
              >
                <option value="">Elegí una raza…</option>
                {(speciesData?.breedOptions || []).map(raza => (
                  <option key={raza} value={raza}>{raza}</option>
                ))}
              </select>
            </label>
          </div>
        )}

        {paso === 3 && (
          <div className="wizard__block">
            <p className="wizard__hint">Elegí una profesión y una medalla para cerrar la credencial.</p>

            <div className="wizard__field">
              <span>Profesión clave</span>
              <div className="wizard__chips">
                {profesTop.map(prof => (
                  <button
                    key={prof.id}
                    type="button"
                    className={`wizard__chip${profesionActiva?.id === prof.id ? ' is-active' : ''}`}
                    aria-pressed={profesionActiva?.id === prof.id}
                    onClick={() => agregarProfesion(prof)}
                  >
                    {prof.icon || '💼'} {prof.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="wizard__field">
              <span>Medalla clave</span>
              <div className="wizard__chips">
                {medallasTop.map(medalla => (
                  <button
                    key={medalla.id}
                    type="button"
                    className={`wizard__chip${medallaActiva?.id === medalla.id ? ' is-active' : ''}`}
                    aria-pressed={medallaActiva?.id === medalla.id}
                    onClick={() => agregarMedalla(medalla)}
                  >
                    {medalla.emoji} {medalla.name}
                  </button>
                ))}
              </div>
            </div>

            {Array.isArray(formData.quirks) && formData.quirks.length > 0 && (
              <p className="wizard__summary">🦸 Mañas: {formData.quirks.join(' · ')}</p>
            )}
          </div>
        )}
      </div>

      <footer className="wizard__foot">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => (paso > 1 ? onPaso(paso - 1) : onCompleto())}
        >
          ← {paso > 1 ? 'Atrás' : 'Formulario completo'}
        </button>

        <button type="button" className="btn btn-primary" onClick={avanzar}>
          {paso < 3 ? 'Siguiente →' : 'Ver mi credencial ✨'}
        </button>
      </footer>
    </section>
  )
}

function CVForm({ formData, updateField, onPhotoUpload, onDownload, onShare, onSave, onNotify, photoUploadError, setPhotoUploadError, readOnly = false, onLockedAction, errors = [], validationTick = 0, onClearErrors }) {
  const err = (key) => (Array.isArray(errors) ? errors.includes(key) : false)

  // Al fallar una validación: llevar la vista al primer campo pendiente y enfocarlo
  useEffect(() => {
    if (!validationTick) return
    const lista = Array.isArray(errors) ? errors : []
    if (lista.length === 0) return

    const nodo = document.querySelector(`[data-field="${lista[0]}"]`)
    if (!nodo) return

    nodo.scrollIntoView({ behavior: 'smooth', block: 'center' })
    const control = nodo.querySelector('input, select, textarea, button')
    if (control && typeof control.focus === 'function') {
      const timer = setTimeout(() => {
        try {
          control.focus({ preventScroll: true })
        } catch {
          control.focus()
        }
      }, 350)
      return () => clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [validationTick])
  // Candado de la vitrina: cualquier intento de edición avisa al usuario
  const bloquear = () => {
    if (typeof onLockedAction === 'function') onLockedAction('editar')
  }
  // Asistente exprés
  const [modoExpres, setModoExpres] = useState(false)
  const [pasoExpres, setPasoExpres] = useState(1)

  // ── Mañas rápidas: suma o quita una ──
  const toggleQuirk = (texto) => {
    if (readOnly) { bloquear(); return }
    const actuales = Array.isArray(formData.quirks) ? formData.quirks : []
    const nuevas = actuales.includes(texto)
      ? actuales.filter(q => q !== texto)
      : [...actuales, texto]
    updateField('quirks', nuevas)
  }

  // ── Sorprendeme: combinación graciosa respetando la especie ──
  const sorprendeme = () => {
    if (readOnly) { bloquear(); return }

    const sp = getSpeciesData(formData.species)
    const elegir = (lista) => (Array.isArray(lista) && lista.length ? lista[Math.floor(Math.random() * lista.length)] : null)

    const nombres = ['Tofu', 'Miga', 'Chispa', 'Bombón', 'Pixel', 'Canela', 'Mafalda', 'Rulo', 'Tostada', 'Coco']
    const alias = ['El Jefe', 'La Reina de la Casa', 'Don Siesta', 'Capitán Croqueta', 'Sr. Bigotes', 'La Sombra', 'Doctora Mimitos']
    const lugares = ['CABA, Argentina', 'Rosario, Argentina', 'Córdoba, Argentina', 'Montevideo, Uruguay', 'Santiago, Chile', 'Lima, Perú']
    const banderas = ['🇦🇷', '🇺🇾', '🇨🇱', '🇵🇪']
    const patrones = ['Regular', 'Rayas', 'Manchado', 'Tortoiseshell']

    const profes = (sp.professions || []).slice(0, 30)
    const medallas = (sp.medals || []).slice(0, 30)
    const sabores = (sp.breadOptions || sp.breedOptions || []).filter(Boolean)

    // Datos base: solo se completan si están vacíos (no pisa lo que ya cargó)
    if (!formData.name) updateField('name', elegir(nombres))
    if (!formData.age) updateField('age', String(1 + Math.floor(Math.random() * 8)))
    if (!formData.location) {
      updateField('location', elegir(lugares))
      updateField('flag', elegir(banderas))
    }

    // Datos divertidos: siempre cambian para que se note la sorpresa
    updateField('alias', elegir(alias))
    updateField('furColor', elegir(furColorOptions)?.value || formData.furColor)
    updateField('furPattern', elegir(patrones))
    if (sabores.length) updateField('breed', elegir(sabores))
    if (sp.foodOptions?.length) updateField('favoriteFood', elegir(sp.foodOptions))
    if (sp.talentOptions?.length) updateField('hunterLevel', elegir(sp.talentOptions).label)
    if (schedules?.length) updateField('schedule', elegir(schedules).label)
    updateField('sleepHours', 12 + Math.floor(Math.random() * 9))
    if (salaryPresets?.length) {
      const preset = elegir(salaryPresets)
      updateField('desiredSalary', String(preset.value || preset).replace('🐾', sp.emoji))
    }
    if (compatibilityOptions?.length) updateField('compatibility', elegir(compatibilityOptions).label)

    // Profesión y medalla de la especie
    const prof = elegir(profes)
    if (prof) {
      updateField('professional', [{
        id: prof.id,
        name: prof.name,
        level: 1 + Math.floor(Math.random() * 4),
        description: prof.description,
        icon: prof.icon
      }])
    }

    const medalla = elegir(medallas)
    if (medalla) {
      updateField('medals', [{ id: medalla.id, name: medalla.name, emoji: medalla.emoji, color: medalla.color }])
    }

    const mañas = elegir(QUIRKS_POR_ESPECIE[sp.id] || QUIRKS_POR_ESPECIE.otro)
    if (mañas) updateField('quirks', [mañas])

    // Limpiar las marcas rojas de lo que acaba de completarse
    if (typeof onClearErrors === 'function') {
      onClearErrors(['name', 'alias', 'furColor', 'breed', 'favoriteFood', 'hunterLevel', 'schedule', 'desiredSalary', 'professional', 'medals'])
    }

    if (typeof onNotify === 'function') {
      onNotify('🎲 ¡Combinación sorpresa aplicada! Cambiá lo que no te guste.', 'success', 4000)
    }
  }

  // Estados locales para selectores con búsqueda
  const [flagSearch, setFlagSearch] = useState('')
  const [colorSearch, setColorSearch] = useState('')
  const [showCustomColor, setShowCustomColor] = useState(false)
  const [showColorList, setShowColorList] = useState(false)
  const colorFieldRef = useRef(null)
  const [customColorValue, setCustomColorValue] = useState('')
  const [customColorLabel, setCustomColorLabel] = useState('')

  // Colores personalizados persistidos en este dispositivo
  const [customColors, setCustomColors] = useState(leerColoresGuardados)

  // Autocompletado de ubicación (Photon · gratis, sin clave)
  const [locationSuggestions, setLocationSuggestions] = useState([])
  const [locationLoading, setLocationLoading] = useState(false)
  const [showLocationList, setShowLocationList] = useState(false)
  const locationAbortRef = useRef(null)

  // Regalo personalizado
  const [customGift, setCustomGift] = useState('')

  // Rasgos propios (características cortas sugeridas por el usuario)
  const [rasgoInput, setRasgoInput] = useState('')

  // Navegación del formulario en 3 bloques
  const [bloqueForm, setBloqueForm] = useState('cv')
  const [confirmandoNueva, setConfirmandoNueva] = useState(false)

  // Campo → bloque: si falta algo, saltamos automáticamente a su sección
  const MAPA_BLOQUES = {
    cv: ['name', 'alias', 'age', 'location', 'flag', 'customTraits', 'professional', 'favoriteFood'],
    dni: ['furColor', 'breed', 'dniDoc'],
    extras: ['hunterLevel', 'gifts', 'medals', 'desiredSalary', 'schedule']
  }

  useEffect(() => {
    if (!Array.isArray(errors) || errors.length === 0) return
    const bloque = Object.keys(MAPA_BLOQUES).find((b) => MAPA_BLOQUES[b].some((f) => errors.includes(f)))
    if (!bloque) return
    if (bloque !== bloqueForm) {
      setBloqueForm(bloque)
      const nombre = bloque === 'cv' ? 'Currículum' : bloque === 'dni' ? 'DNI' : 'Extras'
      if (typeof onNotify === 'function') {
        onNotify(`Falta un dato obligatorio en ${nombre}. Te llevamos ahí.`, 'warning')
      }
    }
    const primero = errors.find((f) => MAPA_BLOQUES[bloque].includes(f)) || errors[0]
    const t = setTimeout(() => {
      const el = typeof document !== 'undefined' ? document.querySelector(`[data-field="${primero}"]`) : null
      if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 140)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errors])

  const irABloque = (bloque) => {
    setBloqueForm(bloque)
    if (typeof document === 'undefined') return
    const mapa = { cv: 'bloque-cv', dni: 'bloque-dni', extras: 'bloque-extras' }
    const el = document.getElementById(mapa[bloque])
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }
  const [rasgosGuardados, setRasgosGuardados] = useState([])

  // Al cambiar de especie, recargamos los rasgos guardados de esa especie
  useEffect(() => {
    setRasgosGuardados(cargarSugerenciasEspecie(formData.species || 'gato'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.species])

  const rasgosActivos = Array.isArray(formData.customTraits) ? formData.customTraits : []

  const agregarRasgoPropio = () => {
    const texto = limpiarRasgo(rasgoInput)
    if (!texto) return
    const res = guardarSugerenciaEspecie(formData.species || 'gato', texto)
    setRasgosGuardados(res.rasgos || [])
    if (res.ok && !rasgosActivos.some((r) => r.toLowerCase() === texto.toLowerCase())) {
      updateField('customTraits', [...rasgosActivos, texto].slice(0, 6))
    }
    if (!res.ok) {
      if (typeof onNotify === 'function') onNotify(res.error || 'No se pudo guardar el rasgo.', 'warning')
    } else if (res.repetido) {
      if (typeof onNotify === 'function') onNotify('Ese rasgo ya estaba guardado; lo sumamos a la credencial.', 'info')
    } else if (typeof onNotify === 'function') {
      onNotify(`✨ Rasgo guardado: "${texto}"`, 'success')
    }
    setRasgoInput('')
  }

  const alternarRasgo = (texto) => {
    const limpio = limpiarRasgo(texto)
    if (!limpio) return
    const existe = rasgosActivos.some((r) => r.toLowerCase() === limpio.toLowerCase())
    updateField('customTraits', existe
      ? rasgosActivos.filter((r) => r.toLowerCase() !== limpio.toLowerCase())
      : [...rasgosActivos, limpio].slice(0, 6))
  }

  const borrarRasgoGuardado = (id) => {
    setRasgosGuardados(eliminarSugerenciaEspecie(formData.species || 'gato', id))
  }

  // Cerrar el desplegable de colores al hacer clic fuera o con Escape
  useEffect(() => {
    if (!showColorList) return

    const onDocDown = (e) => {
      if (colorFieldRef.current && !colorFieldRef.current.contains(e.target)) {
        setShowColorList(false)
      }
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setShowColorList(false)
    }

    document.addEventListener('mousedown', onDocDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [showColorList])

  // ¿El valor actual es un hex utilizable por <input type="color">?
  const esHexValido = (value) =>
    typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim())

  // ---- Especie seleccionada (multi-mascota) ----
  // Retrocompatible: los CV guardados sin `species` se tratan como 'gato'.
  const speciesData = getSpeciesData(formData.species)
  const currentSpecies = speciesData.id
  const speciesProfessions = speciesData.professions
  const speciesMedals = speciesData.medals
  const speciesCombos = speciesData.combos


  // Colores de pelaje: catálogo base + personalizados, ordenados y filtrados
  const allColors = useMemo(() => {
    const base = [...furColorOptions, ...customColors]
    const unicos = []
    const vistos = new Set()
    for (const c of base) {
      const key = (c.value || '').toUpperCase()
      if (!key || vistos.has(key)) continue
      vistos.add(key)
      unicos.push(c)
    }
    return unicos.sort((a, b) => a.label.localeCompare(b.label))
  }, [customColors])

  const filteredColors = useMemo(() => {
    let colors = allColors
    if (colorSearch) {
      colors = colors.filter(c =>
        c.label.toLowerCase().includes(colorSearch.toLowerCase()) ||
        c.value.toLowerCase().includes(colorSearch.toLowerCase())
      )
    }
    return colors
  }, [colorSearch, allColors])

  // Banderas filtradas
  const filteredFlags = useMemo(() => {
    let flags = [...flagOptions]
    if (flagSearch) {
      flags = flags.filter(f => 
        f.country.toLowerCase().includes(flagSearch.toLowerCase()) ||
        f.flag.includes(flagSearch) ||
        f.code.toLowerCase().includes(flagSearch.toLowerCase())
      )
    }
    return flags
  }, [flagSearch])

  // ── Autocompletado de ubicación (Photon · gratis, sin API key) ──
  // Debounce 400 ms + AbortController. Fallback silencioso a escritura libre.
  useEffect(() => {
    const consulta = (formData.location || '').trim()

    if (!showLocationList || consulta.length < 3) {
      setLocationSuggestions([])
      setLocationLoading(false)
      return
    }

    const timer = setTimeout(async () => {
      try {
        if (locationAbortRef.current) locationAbortRef.current.abort()
        const controller = new AbortController()
        locationAbortRef.current = controller
        setLocationLoading(true)

        const res = await fetch(
          `https://photon.komoot.io/api/?q=${encodeURIComponent(consulta)}&limit=5&lang=es`,
          { signal: controller.signal }
        )
        if (!res.ok) throw new Error('Respuesta no válida')

        const data = await res.json()
        const items = (data.features || [])
          .map((f) => {
            const p = f.properties || {}
            const ciudad = p.city || p.name || p.county || p.district || ''
            const region = p.state || ''
            const pais = p.country || ''
            const partes = [ciudad, region && region !== ciudad ? region : '', pais].filter(Boolean)
            return {
              id: `${p.osm_type || 'n'}-${p.osm_id || Math.random()}`,
              label: partes.join(', '),
              city: ciudad,
              country: pais,
              countryCode: (p.countrycode || '').toUpperCase(),
              flag: flagFromCountryCode(p.countrycode || '')
            }
          })
          .filter(item => item.label)

        setLocationSuggestions(items)
      } catch (err) {
        if (err.name !== 'AbortError') {
          // Sin conexión o límite alcanzado: seguimos con escritura libre
          setLocationSuggestions([])
        }
      } finally {
        setLocationLoading(false)
      }
    }, 400)

    return () => clearTimeout(timer)
  }, [formData.location, showLocationList])

  // Al desmontar, cancelar cualquier petición pendiente
  useEffect(() => () => {
    if (locationAbortRef.current) locationAbortRef.current.abort()
  }, [])

  const elegirUbicacion = (item) => {
    updateField('location', item.city || item.label)
    if (item.flag) updateField('flag', item.flag)
    if (item.country) setFlagSearch(item.country)
    setLocationSuggestions([])
    setShowLocationList(false)
  }

  // ¿Horario / compatibilidad actuales son un valor libre?
  // Escritura libre: si el valor guardado es un slug antiguo, mostramos su
  // etiqueta; si es texto libre, lo mostramos tal cual.
  const valorVisible = (raw, opciones) => {
    if (raw === null || raw === undefined || raw === '') return ''
    const encontrada = (opciones || []).find(o => o.value === raw)
    return encontrada ? encontrada.label : String(raw)
  }

  // Regalos: toggle + agregar uno personalizado
  const toggleRegalo = (gift) => {
    const actuales = Array.isArray(formData.gifts) ? formData.gifts : []
    const existe = actuales.some(g => g.value === gift.value)
    updateField('gifts', existe ? actuales.filter(g => g.value !== gift.value) : [...actuales, gift])
  }

  const agregarRegaloLibre = () => {
    const texto = customGift.trim()
    if (!texto) return
    const actuales = Array.isArray(formData.gifts) ? formData.gifts : []
    const value = `libre-${texto.toLowerCase().replace(/\s+/g, '-')}`
    if (!actuales.some(g => g.value === value)) {
      updateField('gifts', [...actuales, { value, label: texto, emoji: '🎁' }])
    }
    setCustomGift('')
  }


  // Cambio de especie: limpia los catálogos que ya no aplican
  const handleSpeciesChange = (nextSpecies) => {
    if (nextSpecies === currentSpecies) return

    const next = getSpeciesData(nextSpecies)

    // NO se borran profesiones, medallas, DNI ni foto: sólo cambia el catálogo visible
    updateField('species', next.id)

    const conservadas = (formData.professional || []).length
    const conservadasMedallas = (formData.medals || []).length
    const extra = conservadas + conservadasMedallas > 0
      ? ` Conservamos tus ${conservadas} profesión(es) y ${conservadasMedallas} medalla(s).`
      : ''
    const mensaje = `${next.emoji} Modo ${next.label}: cargadas ${next.professions.length} profesiones y ${next.medals.length} medallas de ${next.credentialLabel.toLowerCase()}.${extra}`
    if (typeof onNotify === 'function') {
      onNotify(mensaje, 'info')
    } else {
      console.info(mensaje)
    }
  }


  // Helper para formatear salario en USD
  const formatSalary = (value) => {
    if (!value) return ''
    // Si ya tiene formato con emoji, devolverlo
    if (value.includes(speciesData.emoji)) return value
    // Si es solo número, formatear con el emoji de la especie
    const num = parseFloat(value.replace(/[^0-9.]/g, ''))
    if (!isNaN(num)) {
      return `${speciesData.emoji} $${num.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 1 })}K`
    }
    return value
  }

  const handleSalaryChange = (e) => {
    const value = e.target.value
    // Escritura libre: se conserva tal cual mientras el usuario escribe
    updateField('desiredSalary', value)
  }

  const handleBlurSalary = () => {
    // Al perder foco: si solo escribió un número, lo formateamos con el emoji de la especie
    const value = formData.desiredSalary
    if (!value) return
    if (value.includes('$') || /[a-zA-Z]/.test(value)) return
    const num = parseFloat(value.replace(/[^0-9.]/g, ''))
    if (!isNaN(num)) {
      updateField('desiredSalary', `${speciesData.emoji} $${num.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 1 })}K`)
    }
  }

  // Sugerencia de salario: aplica el monto con el emoji de la especie elegida
  const aplicarSalarioSugerido = (presetValue) => {
    updateField('desiredSalary', presetValue.replace('🐾', speciesData.emoji))
  }

  const addCustomColor = () => {
    if (customColorValue && customColorLabel) {
      const newColor = {
        value: (customColorValue.startsWith('#') ? customColorValue : `#${customColorValue}`).toUpperCase(),
        label: customColorLabel.trim()
      }

      // Persistencia local del dispositivo (compartida para este navegador)
      setCustomColors(prev => {
        const siguientes = [...prev.filter(c => c.value.toUpperCase() !== newColor.value), newColor]
        try {
          localStorage.setItem(CUSTOM_COLORS_KEY, JSON.stringify(siguientes))
        } catch {
          // modo privado / cuota llena: seguimos solo en memoria
        }
        return siguientes
      })

      updateField('furColor', newColor.value)
      setColorSearch(newColor.label)
      setShowCustomColor(false)
      setCustomColorValue('')
      setCustomColorLabel('')
    }
  }

  // ── Vitrina de muestra: resumen compacto en lugar del formulario bloqueado ──
  if (readOnly) {
    const resumen = [
      formData.name ? { icono: '🐾', texto: formData.name } : null,
      formData.alias ? { icono: '🏷️', texto: formData.alias } : null,
      formData.age ? { icono: '👶', texto: `${formData.age} años` } : null,
      formData.location ? { icono: '📍', texto: formData.location } : null
    ].filter(Boolean)

    return (
      <div
        className="cv-form-root"
        style={{
          background: 'var(--gradient-cats-cafe)',
          padding: 'clamp(12px, 2.2vw, 28px)',
          overflowY: 'auto',
          flex: 1
        }}
      >
        <div className="form-header">
          <h2 style={{ margin: 0, fontSize: 'var(--font-size-xxl)', fontWeight: 700, fontFamily: 'var(--font-family-heading)' }}>
            🐾 Vitrina de muestra
          </h2>
          <p style={{ color: 'var(--text-soft)', margin: '0.5rem 0', fontSize: 'var(--font-size-base)' }}>
            Así se ve una credencial real. Estás en modo solo lectura: mirá, probá fondos y creá la tuya cuando quieras.
          </p>
        </div>

        <div className="vitrina-banner" role="status">
          <span className="vitrina-banner__icon" aria-hidden="true">🔒</span>
          <div className="vitrina-banner__text">
            <strong>Los datos son de ejemplo</strong>
            <span>No se pueden editar ni descargar en la vitrina.</span>
          </div>
          <div className="vitrina-banner__fondos">
            <span className="vitrina-banner__label">Probá fondos:</span>
            <div className="vitrina-banner__swatches" role="group" aria-label="Cambiar el fondo de la tarjeta">
              {backgrounds.map((bg) => (
                <button
                  key={bg.value}
                  type="button"
                  className={`bg-swatch${formData.background === bg.value ? ' is-active' : ''}`}
                  style={{ background: bg.color }}
                  onClick={() => updateField('background', bg.value)}
                  aria-pressed={formData.background === bg.value}
                  aria-label={`Fondo ${bg.label}`}
                  title={bg.label}
                />
              ))}
            </div>
          </div>
        </div>

        {resumen.length > 0 && (
          <ul className="vitrina-resumen" aria-label="Datos de ejemplo de la credencial">
            {resumen.map((item) => (
              <li key={item.icono} className="vitrina-resumen__chip">
                <span aria-hidden="true">{item.icono}</span> {item.texto}
              </li>
            ))}
          </ul>
        )}

        <ul className="vitrina-resumen__list">
          <li>💼 20 profesiones y 20 medallas para personalizar la credencial</li>
          <li>🪪 DNI de mascota con frente, dorso y lámina para imprimir</li>
          <li>📸 Tarjetas para compartir: realidad, batalla, empleado del mes y dupla</li>
        </ul>

        <div className="vitrina-resumen__cta">
          <button
            type="button"
            className="btn btn-primary vitrina-cta__btn"
            onClick={() => {
              if (typeof onLockedAction === 'function') onLockedAction('guardar')
            }}
          >
            <span>✨ Crear mi credencial</span>
          </button>
          <p className="vitrina-resumen__sign">
            creado por <strong>@Jacinto.Cards</strong>
          </p>
        </div>
      </div>
    )
  }

  return (
    <div
      className="cv-form-root"
      style={{
        background: 'var(--gradient-cats-cafe)',
        padding: 'clamp(12px, 2.2vw, 28px)',
        overflowY: 'auto',
        flex: 1
      }}
    >
      <div className="form-header">
        <h2 style={{ margin: 0, fontSize: 'var(--font-size-xxl)', fontWeight: 700, fontFamily: 'var(--font-family-heading)' }}>📝 Información del CV</h2>
        <p style={{ color: 'var(--text-soft)', margin: '0.5rem 0', fontSize: 'var(--font-size-base)' }}>
          {readOnly
            ? 'Estás viendo una credencial de ejemplo en modo solo lectura'
            : 'Completa los datos para que tu credencial salga perfecta'}
        </p>
        <p id="campos-obligatorios" className="form-required-hint">
          Los campos con <span aria-hidden="true">*</span> son obligatorios
        </p>
      </div>

      {/* ── Aviso de vitrina + probador de fondos ── */}
      {readOnly && (
        <div className="vitrina-banner" role="status">
          <span className="vitrina-banner__icon" aria-hidden="true">🔒</span>
          <div className="vitrina-banner__text">
            <strong>Vitrina de muestra</strong>
            <span>Los datos son de ejemplo y no se pueden editar ni descargar.</span>
          </div>
          <div className="vitrina-banner__fondos">
            <span className="vitrina-banner__label">Probá fondos:</span>
            <div className="vitrina-banner__swatches" role="group" aria-label="Cambiar el fondo de la tarjeta">
              {backgrounds.map((bg) => (
                <button
                  key={bg.value}
                  type="button"
                  className={`bg-swatch${formData.background === bg.value ? ' is-active' : ''}`}
                  style={{ background: bg.color }}
                  onClick={() => updateField('background', bg.value)}
                  aria-pressed={formData.background === bg.value}
                  aria-label={`Fondo ${bg.label}`}
                  title={bg.label}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Bloque bloqueado en la vitrina ── */}
      <div className={readOnly ? 'vitrina-lock' : undefined}>
        {readOnly && (
          <button
            type="button"
            className="vitrina-lock__overlay"
            onClick={bloquear}
            aria-label="Los datos de la vitrina son de ejemplo. Tocá para crear tu cuenta."
          />
        )}

        {/* ── Barra de modos: completo · exprés · sorpresa ── */}
        <div className="modo-bar">
          <div className="modo-bar__switch" role="group" aria-label="Modo del formulario">
            <button
              type="button"
              className={`modo-bar__btn${!modoExpres ? ' is-active' : ''}`}
              aria-pressed={!modoExpres}
              onClick={() => setModoExpres(false)}
            >
              📝 Formulario completo
            </button>
            <button
              type="button"
              className={`modo-bar__btn${modoExpres ? ' is-active' : ''}`}
              aria-pressed={modoExpres}
              onClick={() => { setModoExpres(true); setPasoExpres(1) }}
            >
              ✨ Exprés (3 pasos)
            </button>
          </div>

          <button
            type="button"
            className="modo-bar__sorpresa"
            onClick={sorprendeme}
            title="Completa una combinación divertida y aleatoria"
          >
            🎲 Sorprendeme
          </button>
        </div>

        {/* ── Navegación por bloques + acción de limpiar ── */}
        <div className="bloques-nav">
          <div className="bloques-nav__tabs" role="group" aria-label="Bloques del formulario">
            {[
              { id: 'cv', label: '📄 Currículum' },
              { id: 'dni', label: '🆔 DNI' },
              { id: 'extras', label: '✨ Extras / Realidad' }
            ].map((b) => (
              <button
                key={b.id}
                type="button"
                className={`bloques-nav__btn${bloqueForm === b.id ? ' is-active' : ''}`}
                aria-pressed={bloqueForm === b.id}
                onClick={() => irABloque(b.id)}
              >
                {b.label}
              </button>
            ))}
          </div>

          {!readOnly && (
            <div className="bloques-nav__acciones">
              {confirmandoNueva ? (
                <span className="bloques-nav__confirm">
                  <span>¿Crear una ficha en blanco?</span>
                  <button
                    type="button"
                    className="btn btn-secondary bloques-nav__mini"
                    onClick={() => {
                      setConfirmandoNueva(false)
                      if (typeof onNuevaMascota === 'function') {
                        onNuevaMascota()
                      } else if (typeof onNotify === 'function') {
                        onNotify('No se pudo crear la mascota. Probá de nuevo.', 'warning')
                      }
                    }}
                  >
                    Sí, crear
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost bloques-nav__mini"
                    onClick={() => setConfirmandoNueva(false)}
                  >
                    Cancelar
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="btn btn-ghost bloques-nav__btn-limpiar"
                  onClick={() => setConfirmandoNueva(true)}
                  title="Crea una mascota nueva en blanco (tus datos actuales quedan guardados en la ficha anterior)"
                >
                  🧹 Limpiar / Nueva mascota
                </button>
              )}
            </div>
          )}
        </div>

        {modoExpres && (
          <ExpresWizard
            formData={formData}
            updateField={updateField}
            onPhotoUpload={onPhotoUpload}
            photoUploadError={photoUploadError}
            speciesList={species}
            speciesData={speciesData}
            profesiones={speciesProfessions}
            medallas={speciesMedals}
            colorOptions={furColorOptions}
            patrones={furPatternOptions}
            paso={pasoExpres}
            onPaso={setPasoExpres}
            onCompleto={() => setModoExpres(false)}
            onClearErrors={onClearErrors}
            readOnly={readOnly}
          />
        )}

        {/* ── Formulario completo (se oculta en modo exprés) ── */}
        <div className={modoExpres ? 'form-full is-hidden' : 'form-full'}>

        {/* Encabezado limpio del bloque activo */}
        <div className="bloque-head" role="region" aria-live="polite">
          <p className="bloque-head__kicker">
            {bloqueForm === 'cv' ? 'Paso 1 de 3' : bloqueForm === 'dni' ? 'Paso 2 de 3' : 'Paso 3 de 3'}
          </p>
          <h2 className="bloque-head__title">
            {bloqueForm === 'cv' ? '📄 Currículum' : bloqueForm === 'dni' ? '🆔 DNI de la mascota' : '✨ Extras y Realidad'}
          </h2>
          <p className="bloque-head__sub">
            {bloqueForm === 'cv'
              ? 'Especie, foto, datos base, rasgos propios, profesiones y habilidades.'
              : bloqueForm === 'dni'
                ? 'Color y tipo de pelaje, raza y datos del documento de identidad.'
                : 'Talento, regalos, medallas, estilo de la tarjeta y resumen final.'}
          </p>
          <div className="bloque-head__acciones">
            {bloqueForm === 'cv' && (
              <button type="button" className="btn btn-primary bloque-head__next" onClick={() => irABloque('dni')}>
                Siguiente → DNI
              </button>
            )}
            {bloqueForm === 'dni' && (
              <>
                <button type="button" className="btn btn-ghost bloque-head__next" onClick={() => irABloque('cv')}>← Currículum</button>
                <button type="button" className="btn btn-primary bloque-head__next" onClick={() => irABloque('extras')}>Siguiente → Extras</button>
              </>
            )}
            {bloqueForm === 'extras' && (
              <>
                <button type="button" className="btn btn-ghost bloque-head__next" onClick={() => irABloque('dni')}>← DNI</button>
                <button
                  type="button"
                  className="btn btn-primary bloque-head__next"
                  onClick={() => {
                    if (typeof onDownload === 'function') onDownload()
                    else if (typeof onNotify === 'function') onNotify('Abrí la vista previa para descargar.', 'info')
                  }}
                >
                  Ver vista previa / Descargar
                </button>
              </>
            )}
          </div>
        </div>
        {/* ── Selector de especie (multi-mascota) ── */}
        <div className="species-picker bloque-ancla" id="bloque-cv">
        <span className="species-picker__label">¿Qué mascota es?</span>
        <div className="species-picker__row" role="group" aria-label="Especie de la mascota">
          {species.map(sp => {
            const active = currentSpecies === sp.value
            return (
              <button
                key={sp.value}
                type="button"
                className={`species-chip${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => handleSpeciesChange(sp.value)}
                title={`${sp.label} · ${sp.credentialLabel}`}
              >
                <span className="species-chip__emoji" aria-hidden="true">{sp.emoji}</span>
                <span className="species-chip__text">{sp.label}</span>
              </button>
            )
          })}
        </div>
        <p className="species-picker__hint">
          {speciesData.credentialLabel} · {speciesProfessions.length} profesiones y {speciesMedals.length} medallas de {speciesData.label.toLowerCase()}
        </p>
      </div>

      <div className="form-grid" aria-describedby="campos-obligatorios" data-bloque-form={bloqueForm}>
        {/* Foto */}
        <div style={{ gridColumn: 'span 2' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
            <span style={{ fontWeight: 500, color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-heading)' }}>Foto (opcional)</span>
            <input
              type="file"
              accept="image/*"
              onChange={onPhotoUpload}
              style={{
                padding: 'var(--spacing-md)',
                borderRadius: 'var(--radius-md)',
                border: '2px solid var(--color-border-medium)',
                cursor: 'pointer',
                background: 'var(--surface-0)'
              }}
            />
            {photoUploadError && (
              <div style={{
                color: 'var(--color-accent-error)',
                fontSize: 'var(--font-size-xs)',
                fontFamily: 'var(--font-family-heading)',
                padding: 'var(--spacing-xs) 0'
              }}>
                ⚠️ {photoUploadError}
              </div>
            )}
            {formData.photoPreview && (
              <div style={{ 
                position: 'relative', 
                display: 'inline-block', 
                maxWidth: '100%',
                width: '100%',
                aspectRatio: '4 / 3',
                borderRadius: 'var(--radius-md)',
                overflow: 'hidden',
                boxShadow: 'var(--shadow-sm)',
                background: 'var(--color-border-medium)'
              }}>
                <img
                  src={formData.photoPreview}
                  alt="Preview"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: '50% ' + String(Number(formData.photoPosition ?? 50)) + '%',
                    display: 'block'
                  }}
                />
              </div>
            )}
            {formData.photoPreview && (
              <div className="foto-encuadre">
                <label htmlFor="foto-encuadre-range" className="foto-encuadre__label">
                  <span aria-hidden="true">🖼️</span> Encuadre de la foto
                </label>
                <input
                  id="foto-encuadre-range"
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={Number(formData.photoPosition ?? 50)}
                  onChange={(e) => updateField('photoPosition', Number(e.target.value))}
                  className="foto-encuadre__range"
                  aria-label="Ajustar el encuadre vertical de la foto"
                />
                <span className="foto-encuadre__hint">
                  Arriba <span aria-hidden="true">↑</span> · Centro · Abajo <span aria-hidden="true">↓</span>
                </span>
              </div>
            )}
          </label>
        </div>

        {/* Nombre */}
        {/* ── Rasgos propios de la especie (sugerencias guardadas) ── */}
        <div className="rasgos-block" data-field="customTraits">
          <div className="rasgos-block__head">
            <span className="rasgos-block__title">
              {speciesData.emoji} Rasgos propios de tu {speciesData.label.toLowerCase()}
            </span>
            <span className="rasgos-block__hint">Cortos, con humor. Se guardan en este dispositivo.</span>
          </div>

          <div className="rasgos-block__input-row">
            <input
              type="text"
              className="input"
              value={rasgoInput}
              maxLength={RASGO_MAX_LARGO}
              placeholder={`Ej: ${speciesData.id === 'perro' ? 'Experto en pedir dos veces' : speciesData.id === 'ave' ? 'Silba el timbre mejor que el timbre' : 'Duerme encima del teclado'}`}
              onChange={(e) => setRasgoInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') { e.preventDefault(); agregarRasgoPropio() }
              }}
              aria-label="Nueva característica para la credencial"
            />
            <button type="button" className="btn btn-secondary rasgos-block__add" onClick={agregarRasgoPropio}>
              + Agregar
            </button>
          </div>

          {rasgosGuardados.length > 0 && (
            <div className="rasgos-block__saved" role="group" aria-label="Rasgos guardados en este dispositivo">
              {rasgosGuardados.map((r) => {
                const activo = rasgosActivos.some((x) => x.toLowerCase() === r.texto.toLowerCase())
                return (
                  <span key={r.id} className={`rasgo-chip${activo ? ' is-active' : ''}`}>
                    <button
                      type="button"
                      className="rasgo-chip__toggle"
                      aria-pressed={activo}
                      onClick={() => alternarRasgo(r.texto)}
                      title={activo ? 'Quitar de la credencial' : 'Agregar a la credencial'}
                    >
                      {activo ? '✓' : '+'} {r.texto}
                    </button>
                    <button
                      type="button"
                      className="rasgo-chip__del"
                      onClick={() => borrarRasgoGuardado(r.id)}
                      aria-label={`Olvidar el rasgo ${r.texto}`}
                      title="Olvidar este rasgo"
                    >
                      ✕
                    </button>
                  </span>
                )
              })}
            </div>
          )}

          {rasgosActivos.length > 0 && (
            <p className="rasgos-block__count" role="status">
              {rasgosActivos.length} {rasgosActivos.length === 1 ? 'rasgo' : 'rasgos'} en la credencial
              {rasgosActivos.length >= 6 ? ' (máximo alcanzado)' : ''}
            </p>
          )}
        </div>

        <div data-field="name" className={err('name') ? 'has-error' : undefined}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontWeight: 500, color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-heading)' }}>Nombre <span className="req-mark" aria-hidden="true">*</span></span>
            <input
              type="text"
              className="input"
              value={formData.name}
              onChange={e => updateField('name', e.target.value)}
              placeholder={speciesData.placeholders.name}
            />
          </label>
        </div>

        {/* Alias */}
        <div data-field="alias" className={err('alias') ? 'has-error' : undefined}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontWeight: 500, color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-heading)' }}>Alias/Apodo <span className="req-mark" aria-hidden="true">*</span></span>
            <input
              type="text"
              className="input"
              value={formData.alias}
              onChange={e => updateField('alias', e.target.value)}
              placeholder={speciesData.placeholders.alias}
            />
          </label>
        </div>

        {/* Edad */}
        <div data-field="age" className={err('age') ? 'has-error' : undefined}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontWeight: 500, color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-heading)' }}>Edad <span className="req-mark" aria-hidden="true">*</span></span>
            <input
              type="number"
              className="input"
              value={formData.age}
              onChange={e => updateField('age', e.target.value)}
              placeholder="Edad en años"
              min="1"
              max="30"
            />
          </label>
        </div>

        {/* Ubicación con autocompletado (Photon) */}
        <div data-field="location" className={err('location') ? 'has-error' : undefined}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontWeight: 500, color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-heading)' }}>Ubicación <span className="req-mark" aria-hidden="true">*</span></span>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                className="input"
                value={formData.location}
                onChange={e => {
                  updateField('location', e.target.value)
                  setShowLocationList(true)
                }}
                onFocus={() => setShowLocationList(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setShowLocationList(false)
                }}
                placeholder={speciesData.placeholders.location}
                autoComplete="off"
                aria-required="true"
                aria-autocomplete="list"
                aria-expanded={showLocationList && locationSuggestions.length > 0}
                aria-controls="location-suggestions"
                role="combobox"
                style={{ paddingRight: '40px' }}
              />

              {(formData.flag || locationLoading) && (
                <span className="location-flag-badge" aria-hidden="true">
                  {locationLoading ? <span className="location-spinner" /> : formData.flag}
                </span>
              )}

              {showLocationList && locationSuggestions.length > 0 && (
                <div className="location-suggestions" id="location-suggestions" role="listbox">
                  {locationSuggestions.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected="false"
                      className="location-suggestion"
                      onClick={() => elegirUbicacion(item)}
                    >
                      <span className="location-suggestion__flag" aria-hidden="true">{item.flag || '📍'}</span>
                      <span className="location-suggestion__text">
                        <strong>{item.city || item.label}</strong>
                        <small>{item.label}</small>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <small style={{ color: 'var(--text-3)', fontSize: 'var(--font-size-xs)' }}>
              Escribe al menos 3 letras y elige una sugerencia (o escribe libremente)
            </small>
          </label>
        </div>

        {/* Bandera - Selector con búsqueda */}
        <div data-field="flag" className={err('flag') ? 'has-error' : undefined}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontWeight: 500, color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-heading)' }}>Bandera 🌎 <span className="req-mark" aria-hidden="true">*</span></span>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                className="input"
                value={flagSearch}
                onChange={(e) => {
                  setFlagSearch(e.target.value)
                  // Buscar coincidencia exacta para actualizar flag
                  const match = flagOptions.find(f => f.country.toLowerCase() === e.target.value.toLowerCase() || f.flag === e.target.value)
                  if (match) updateField('flag', match.flag)
                }}
                placeholder="🔍 Buscar país... (ej: Argentina)"
                style={{ paddingRight: '40px' }}
              />
              <div style={{ 
                position: 'absolute', 
                right: '8px', 
                top: '50%', 
                transform: 'translateY(-50%)',
                fontSize: '1.5rem'
              }}>
                {formData.flag || '🏳️'}
              </div>
              {flagSearch && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  background: 'var(--surface-0)',
                  border: '2px solid var(--color-border-medium)',
                  borderRadius: 'var(--radius-md)',
                  marginTop: '4px',
                  maxHeight: '200px',
                  overflowY: 'auto',
                  zIndex: 10,
                  boxShadow: 'var(--shadow-md)'
                }}>
                  {filteredFlags.slice(0, 10).map((f) => (
                    <button
                      key={f.code}
                      type="button"
                      onClick={() => {
                        updateField('flag', f.flag)
                        setFlagSearch(f.country)
                      }}
                      style={{
                        width: '100%',
                        padding: 'var(--spacing-sm) var(--spacing-md)',
                        textAlign: 'left',
                        border: 'none',
                        background: 'transparent',
                        cursor: 'pointer',
                        fontSize: 'var(--font-size-sm)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--spacing-sm)'
                      }}
                    >
                      <span style={{ fontSize: '1.5rem' }}>{f.flag}</span>
                      <span>{f.country}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Bandera visible junto al país elegido */}
            <div className="flag-chip">
              <span className="flag-chip__emoji" aria-hidden="true">{formData.flag || '🏳️'}</span>
              <span className="flag-chip__text">
                {flagSearch
                  || flagOptions.find(f => f.flag === formData.flag)?.country
                  || 'Elige un país'}
              </span>
            </div>
          </label>
        </div>

        {/* Color de pelaje - lista desplegable contenida + tono exacto */}
        <div data-field="furColor" id="bloque-dni" className={err('furColor') ? 'has-error' : undefined}>
          <label htmlFor="fur-color-input" style={{ fontWeight: 500, color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-heading)' }}>
            Color de Pelaje 🎨 <span className="req-mark" aria-hidden="true">*</span>
          </label>

          {/* Muestras visuales de color (tonos frecuentes) */}
          <div className="pelaje-swatches" role="group" aria-label="Muestras rápidas de color de pelaje">
            {furColorOptions.slice(0, 12).map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`bg-swatch${String(formData.furColor || '').toLowerCase() === String(opt.value || '').toLowerCase() ? ' is-active' : ''}`}
                style={{ background: opt.value }}
                onClick={() => {
                  updateField('furColor', opt.value)
                  setColorSearch(opt.label || '')
                  setShowColorList(false)
                }}
                aria-pressed={String(formData.furColor || '').toLowerCase() === String(opt.value || '').toLowerCase()}
                aria-label={`Pelaje ${opt.label}`}
                title={opt.label}
              />
            ))}
          </div>

          <div className="color-field" ref={colorFieldRef} style={{ marginTop: '0.5rem' }}>
            <div className="color-field__control">
              <input
                id="fur-color-input"
                type="text"
                className="input"
                value={colorSearch}
                onChange={(e) => {
                  setColorSearch(e.target.value)
                  setShowColorList(true)
                  const match = furColorOptions.find(c => c.label.toLowerCase() === e.target.value.toLowerCase())
                  if (match) updateField('furColor', match.value)
                }}
                onFocus={() => setShowColorList(true)}
                onClick={() => setShowColorList(true)}
                placeholder="🔍 Buscar color… (ej: Marrón, Negro)"
                style={{ paddingRight: '72px' }}
                aria-required="true"
                aria-expanded={showColorList}
                aria-controls="fur-color-list"
                role="combobox"
                autoComplete="off"
              />

              {/* Selector de tono exacto: el círculo ES el <input type="color"> */}
              <label
                className="color-swatch"
                title="Elegir el tono exacto del pelaje"
                aria-label="Elegir el tono exacto del color de pelaje"
              >
                <input
                  type="color"
                  className="color-swatch__input"
                  value={esHexValido(formData.furColor) ? formData.furColor : '#8B4513'}
                  onChange={(e) => {
                    const hex = e.target.value.toUpperCase()
                    updateField('furColor', hex)
                    const match = furColorOptions.find(c => c.value.toUpperCase() === hex)
                    setColorSearch(match ? match.label : `Personalizado ${hex}`)
                  }}
                  aria-label="Elegir el tono exacto del color de pelaje"
                />
              </label>

              <button
                type="button"
                className="color-field__toggle"
                aria-label="Mostrar todos los colores"
                aria-expanded={showColorList}
                tabIndex={-1}
                onClick={() => setShowColorList(v => !v)}
              >
                ▾
              </button>
            </div>

            {showColorList && (
              <div className="color-dropdown" id="fur-color-list" role="listbox" aria-label="Colores de pelaje disponibles">
                {filteredColors.length === 0 ? (
                  <p className="color-dropdown__empty">Sin coincidencias. Podés agregar el tuyo abajo.</p>
                ) : (
                  filteredColors.map((color) => (
                    <button
                      key={color.value}
                      type="button"
                      role="option"
                      aria-selected={formData.furColor === color.value}
                      className={`color-dropdown__item${formData.furColor === color.value ? ' is-selected' : ''}`}
                      onClick={() => {
                        updateField('furColor', color.value)
                        setColorSearch(color.label)
                        setShowColorList(false)
                      }}
                    >
                      <span
                        className="color-dropdown__chip"
                        style={{ background: color.value }}
                        aria-hidden="true"
                      />
                      <span>{color.label}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Botón fuera del desplegable: siempre visible y clicable */}
          <button
            type="button"
            className="link-btn color-add-btn"
            onClick={() => {
              setShowCustomColor(v => !v)
              setShowColorList(false)
            }}
          >
            ➕ {showCustomColor ? 'Cancelar color personalizado' : 'Agregar color personalizado…'}
          </button>

          {showCustomColor && (
            <div className="color-custom">
              <input
                type="color"
                value={customColorValue || '#8B4513'}
                onChange={(e) => setCustomColorValue(e.target.value)}
                aria-label="Tono personalizado"
                className="color-custom__picker"
              />
              <input
                type="text"
                className="input color-custom__name"
                value={customColorLabel}
                onChange={(e) => setCustomColorLabel(e.target.value)}
                placeholder="Nombre del color (ej: Marrón Claro)"
              />
              <button
                type="button"
                onClick={addCustomColor}
                className="btn btn-primary color-custom__save"
              >
                Agregar
              </button>
            </div>
          )}
        </div>

        {/* Patrón de pelaje */}
        <div>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontWeight: 500, color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-heading)' }}>Patrón de Pelaje</span>
            <select
              className="select"
              value={formData.furPattern}
              onChange={e => updateField('furPattern', e.target.value)}
            >
              {furPatternOptions.map((pattern) => (
                <option key={pattern} value={pattern}>{pattern}</option>
              ))}
            </select>
          </label>
        </div>

        {/* Salario deseado - Formato USD con ícono 🐱 */}
        <div data-field="desiredSalary" className={err('desiredSalary') ? 'has-error' : undefined}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontWeight: 500, color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-heading)' }}>Salario Deseado (USD) 💰 <span className="req-mark" aria-hidden="true">*</span></span>
            <select
              className="select"
              value=""
              onChange={(e) => {
                if (e.target.value) aplicarSalarioSugerido(e.target.value)
              }}
              aria-label="Sugerencias divertidas de salario"
            >
              <option value="">💡 Sugerencia divertida…</option>
              {salaryPresets.map((preset) => (
                <option key={preset.value} value={preset.value}>
                  {preset.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              className="input"
              value={formData.desiredSalary}
              onChange={handleSalaryChange}
              onBlur={handleBlurSalary}
              placeholder={`${speciesData.emoji} $2.5K`}
              aria-required="true"
            />
            <small style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-xs)' }}>
              Elige una sugerencia o escribe libremente (ej: {speciesData.emoji} $2.5K o “3 latitas al día”)
            </small>
          </label>
        </div>

        {/* Horario - Opciones divertidas con emojis */}
        <div data-field="schedule" className={err('schedule') ? 'has-error' : undefined}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontWeight: 500, color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-heading)' }}>Horario de Trabajo ⏰ <span className="req-mark" aria-hidden="true">*</span></span>
            <SuggestionField
              id="horario"
              value={valorVisible(formData.schedule, schedules)}
              options={schedules.map((s) => s.label)}
              onChange={(v) => updateField('schedule', v)}
              placeholder="Elige una sugerencia o escribe tu horario"
              required
            />
            <small className="field-hint">
              Puedes elegir de la lista o escribir lo que quieras
            </small>
            <small style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-xs)' }}>
              Cuándo trabajas (distinto de las horas de sueño 😴)
            </small>
          </label>
        </div>

        {/* Horas de sueño */}
        <div>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontWeight: 500, color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-heading)' }}>Horas de Sueño: {formData.sleepHours}h 😴</span>
            <input
              type="range"
              className="slider"
              min="12"
              max="22"
              value={formData.sleepHours}
              onChange={e => updateField('sleepHours', parseInt(e.target.value))}
            />
            <small style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-xs)' }}>
              Cuántas horas duermes al día (diferente al horario de trabajo)
            </small>
          </label>
        </div>

        {/* Compatibilidad - Con ayuda contextual */}
        <div>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontWeight: 500, color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-heading)' }}>Compatibilidad con otros animales 🐾</span>
            <SuggestionField
              id="compatibilidad"
              value={valorVisible(formData.compatibility, compatibilityOptions)}
              options={compatibilityOptions.map((c) => `${c.emoji} ${c.label}`)}
              onChange={(v) => updateField('compatibility', v)}
              placeholder="Elige una sugerencia o escribe la tuya"
            />
            <small className="field-hint">
              Puedes elegir de la lista o escribir lo que quieras
            </small>
            <small style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-xs)' }}>
              Cómo te llevas con otros animales
            </small>
          </label>
        </div>

        {/* Fondo - Con ayuda contextual */}
        <div>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontWeight: 500, color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-heading)' }}>Fondo de la Tarjeta 🎨</span>
            <select
              className="select"
              value={formData.background}
              onChange={e => updateField('background', e.target.value)}
            >
              {backgrounds.map((bg) => (
                <option key={bg.value} value={bg.value}>
                  {bg.label}
                </option>
              ))}
            </select>
            <small style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-xs)' }}>
              Estilo visual de tu CV (se ve en la vista previa a la derecha)
            </small>
          </label>
        </div>

        {/* ── Raza ── */}
        <div data-field="breed" className={err('breed') ? 'has-error' : undefined}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontWeight: 500, color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-heading)' }}>Raza 🧬 <span className="req-mark" aria-hidden="true">*</span></span>
            <SuggestionField
              id="raza"
              value={formData.breed || ''}
              options={speciesData.breedOptions || []}
              onChange={(v) => updateField('breed', v)}
              placeholder={`Ej: ${speciesData.breedOptions[0] || speciesData.placeholders.breed}`}
              required
            />
            <small style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-xs)' }}>
              Elige una sugerencia o escribe la raza
            </small>
          </label>
        </div>

        {/* ── Alimento preferido ── */}
        <div data-field="favoriteFood" className={err('favoriteFood') ? 'has-error' : undefined}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontWeight: 500, color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-heading)' }}>Alimento preferido 🍽️ <span className="req-mark" aria-hidden="true">*</span></span>
            <SuggestionField
              id="alimento"
              value={formData.favoriteFood || ''}
              options={speciesData.foodOptions || []}
              onChange={(v) => updateField('favoriteFood', v)}
              placeholder={speciesData.placeholders.food}
              required
            />
          </label>
        </div>

        {/* ── Nivel de cazador ── */}
        <div data-field="hunterLevel" id="bloque-extras" className={err('hunterLevel') ? 'has-error' : undefined}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontWeight: 500, color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-heading)' }}>{speciesData.talentLabel} {speciesData.talentIcon} <span className="req-mark" aria-hidden="true">*</span></span>
            <SuggestionField
              id="nivel-talento"
              value={valorVisible(formData.hunterLevel, speciesData.talentOptions)}
              options={(speciesData.talentOptions || []).map((n) => n.label)}
              onChange={(v) => updateField('hunterLevel', v)}
              placeholder="Elige una sugerencia o escribe tu nivel"
              required
            />
            <small className="field-hint">
              Puedes elegir de la lista o escribir lo que quieras
            </small>
          </label>
        </div>

        {/* ── Regalos que trae a casa ── */}
        <div data-field="gifts" className={err('gifts') ? 'has-error' : undefined} style={{ gridColumn: 'span 2' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--spacing-xs)' }}>
              <span style={{ fontWeight: 600, color: 'var(--color-accent-primary)', fontFamily: 'var(--font-family-heading)', textTransform: 'uppercase', letterSpacing: '1px', fontSize: 'var(--font-size-xs)' }}>
                {speciesData.giftsLabel} <span className="req-mark" aria-hidden="true">*</span> ({formData.gifts?.length || 0})
              </span>
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>
                Haz clic para seleccionar/deseleccionar
              </span>
            </div>
            <div
              className="pill-group"
              role="group"
              aria-label={speciesData.giftsLabel}
            >
              {speciesData.giftOptions.map((gift) => {
                const activo = (formData.gifts || []).some(g => g.value === gift.value)
                return (
                  <button
                    key={gift.value}
                    type="button"
                    className={`pill-checkbox${activo ? ' active' : ''}`}
                    aria-pressed={activo}
                    onClick={() => toggleRegalo(gift)}
                  >
                    <span aria-hidden="true">{gift.emoji}</span> {gift.label}
                  </button>
                )
              })}
              {(formData.gifts || []).filter(g => g.value.startsWith('libre-')).map((gift) => (
                <button
                  key={gift.value}
                  type="button"
                  className="pill-checkbox active"
                  aria-pressed="true"
                  onClick={() => toggleRegalo(gift)}
                >
                  <span aria-hidden="true">{gift.emoji}</span> {gift.label}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 'var(--spacing-sm)', flexWrap: 'wrap' }}>
              <input
                type="text"
                className="input"
                value={customGift}
                onChange={e => setCustomGift(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); agregarRegaloLibre() } }}
                placeholder="Otro regalo (ej: piedra favorita)"
                style={{ flex: 1, minWidth: '160px' }}
              />
              <button type="button" className="btn btn-secondary" onClick={agregarRegaloLibre}>
                ➕ Agregar
              </button>
            </div>
          </div>
        </div>

        {/* ── DNI de mascota · datos del documento ── */}
        <div className="dni-fields" data-field="dniDoc" style={{ gridColumn: 'span 2' }}>
          <div className="dni-fields__head">
            <span className="dni-fields__title">🪪 DNI de Mascota</span>
            <span className="dni-fields__hint">
              Se usa en la vista Frente y Dorso. Todo opcional: si falta, el documento lo muestra como “—”.
            </span>
          </div>

          <div className="dni-fields__grid">
            {/* Fecha de nacimiento */}
            <label className="dni-field" htmlFor="dni-birthdate">
              <span>🎂 Fecha de nacimiento</span>
              <input
                id="dni-birthdate"
                type="date"
                className="input"
                value={formData.birthDate || ''}
                onChange={(e) => updateField('birthDate', e.target.value)}
              />
            </label>

            {/* Número de registro */}
            <label className="dni-field" htmlFor="dni-registry">
              <span>🔢 Nº de registro</span>
              <div className="dni-field__row">
                <input
                  id="dni-registry"
                  type="text"
                  className="input"
                  value={formData.registryId || ''}
                  onChange={(e) => updateField('registryId', e.target.value)}
                  placeholder="PT-2026-0000"
                />
                <button
                  type="button"
                  className="dni-field__regen"
                  title="Generar otro número"
                  aria-label="Generar otro número de registro"
                  onClick={() => updateField('registryId', `PT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`)}
                >
                  🎲
                </button>
              </div>
            </label>

            {/* Humano a cargo */}
            <label className="dni-field" htmlFor="dni-guardian">
              <span>👤 Humano a cargo <em>(opcional)</em></span>
              <input
                id="dni-guardian"
                type="text"
                className="input"
                value={formData.guardian || ''}
                onChange={(e) => updateField('guardian', e.target.value)}
                placeholder="Ej: Familia Pérez"
              />
            </label>

            {/* Contacto de emergencia (dorso) */}
            <label className="dni-field" htmlFor="dni-emergency">
              <span>🚨 Si me perdí, llamá a…</span>
              <input
                id="dni-emergency"
                type="text"
                className="input"
                value={formData.emergencyContact || ''}
                onChange={(e) => updateField('emergencyContact', e.target.value)}
                placeholder="Ej: +54 9 11 5555-5555"
              />
            </label>
          </div>
        </div>

        {/* ── Profesiones · selector visible ── */}
        <div data-field="professional" className={err('professional') ? 'has-error' : undefined} style={{ gridColumn: 'span 2' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--spacing-sm)', flexWrap: 'wrap', marginBottom: 'var(--spacing-xs)' }}>
              <span style={{ fontWeight: 600, color: 'var(--color-accent-primary)', fontFamily: 'var(--font-family-heading)', textTransform: 'uppercase', letterSpacing: '1px', fontSize: 'var(--font-size-xs)' }}>
                💼 Profesiones <span className="req-mark" aria-hidden="true">*</span> ({formData.professional?.length || 0})
              </span>
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>
                Haz clic para agregar o quitar
              </span>
            </div>

            <div className="pill-group prof-picker" role="group" aria-label="Profesiones disponibles">
              {speciesProfessions.map((prof) => {
                const seleccionada = (formData.professional || []).find(p => p.id === prof.id)
                return (
                  <label key={prof.id} className={`pill-checkbox ${seleccionada ? 'active' : ''}`}>
                    <input
                      type="checkbox"
                      checked={Boolean(seleccionada)}
                      onChange={(e) => {
                        const actuales = formData.professional || []
                        const nuevas = e.target.checked
                          ? [...actuales, {
                              id: prof.id,
                              name: prof.name,
                              level: prof.level || 1,
                              description: prof.description,
                              icon: prof.icon
                            }]
                          : actuales.filter(p => p.id !== prof.id)
                        updateField('professional', nuevas)
                      }}
                    />
                    <span aria-hidden="true">{prof.icon}</span>
                    <span>{prof.name}</span>
                  </label>
                )
              })}
            </div>

            {Array.isArray(formData.professional) && formData.professional.length > 0 && (
              <div className="prof-levels">
                <span className="prof-levels__title">Nivel de cada profesión</span>
                {formData.professional.map((p) => (
                  <div className="prof-levels__row" key={`nivel-${p.id}`}>
                    <span className="prof-levels__name">
                      <span aria-hidden="true">{p.icon}</span> {p.name}
                    </span>
                    <select
                      className="select prof-levels__select"
                      value={p.level || 1}
                      aria-label={`Nivel de ${p.name}`}
                      onChange={(e) => {
                        const nivel = parseInt(e.target.value, 10)
                        updateField('professional', (formData.professional || []).map(x =>
                          x.id === p.id ? { ...x, level: nivel } : x
                        ))
                      }}
                    >
                      {levels.map((l) => (
                        <option key={l.value} value={l.value}>{l.emoji} {l.label}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Medallas con pills - Mejor visibilidad */}
        <div data-field="medals" className={err('medals') ? 'has-error' : undefined} style={{ gridColumn: 'span 2' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--spacing-xs)' }}>
              <span style={{ fontWeight: 600, color: 'var(--color-accent-primary)', fontFamily: 'var(--font-family-heading)', textTransform: 'uppercase', letterSpacing: '1px', fontSize: 'var(--font-size-xs)' }}>Medallas ({formData.medals?.length || 0})</span>
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>
                Haz clic para seleccionar/deseleccionar
              </span>
            </div>
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 'var(--spacing-sm)',
              maxHeight: '160px',
              overflowY: 'auto',
              padding: 'var(--spacing-xs)',
              background: 'rgba(255,255,255,0.5)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--color-border-light)'
            }}>
              {speciesMedals.map((medal) => {
                const isSelected = formData.medals?.some(m => m.id === medal.id) || false
                return (
                  <label key={medal.id} className={`pill-checkbox ${isSelected ? 'active' : ''}`} style={{ padding: 'var(--spacing-xs) var(--spacing-md)' }}>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => {
                        const newMedals = e.target.checked
                          ? [...(formData.medals || []), medal]
                          : (formData.medals || []).filter(m => m.id !== medal.id)
                        updateField('medals', newMedals)
                      }}
                    />
                    <span style={{ fontSize: '1.4rem', marginRight: 'var(--spacing-xs)' }}>{medal.emoji}</span>
                    <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 500, fontFamily: 'var(--font-family-heading)' }}>{medal.name}</span>
                  </label>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ── Modo regalo: dedicatoria opcional ── */}
      <div className="gift-mode" style={{ gridColumn: 'span 2' }}>
        <div className="gift-mode__head">
          <label className="gift-mode__toggle" htmlFor="gift-mode-input">
            <input
              id="gift-mode-input"
              type="checkbox"
              checked={Boolean(formData.giftMode)}
              onChange={(e) => updateField('giftMode', e.target.checked)}
              disabled={readOnly}
            />
            <span className="gift-mode__switch" aria-hidden="true" />
            <span className="gift-mode__label">🎁 Es para regalo</span>
          </label>
          <span className="gift-mode__hint">
            Suma una dedicatoria a la credencial y a la tarjeta para compartir.
          </span>
        </div>

        {formData.giftMode && (
          <div className="gift-mode__fields">
            <label className="dni-field" htmlFor="gift-to">
              <span>Para</span>
              <input
                id="gift-to"
                type="text"
                className="input"
                value={formData.giftTo || ''}
                onChange={(e) => updateField('giftTo', e.target.value)}
                placeholder="Ej: Abuela Marta"
                maxLength={60}
              />
            </label>

            <label className="dni-field" htmlFor="gift-from">
              <span>De parte de / Dedicatoria</span>
              <input
                id="gift-from"
                type="text"
                className="input"
                value={formData.giftFrom || ''}
                onChange={(e) => updateField('giftFrom', e.target.value)}
                placeholder="Ej: con amor, Jacinto 🐾"
                maxLength={80}
              />
            </label>
          </div>
        )}
      </div>

      {/* ── Mañas y superpoderes ── */}
      <section className="quirks" data-bloque="extras" aria-label="Mañas y superpoderes">
        <header className="quirks__head">
          <strong className="quirks__title">🦸 Mañas y superpoderes</strong>
          <span className="quirks__hint">Tocá los que más la representen</span>
        </header>
        <div className="quirks__chips">
          {(QUIRKS_POR_ESPECIE[speciesData.id] || QUIRKS_POR_ESPECIE.otro).map(maña => {
            const activa = Array.isArray(formData.quirks) && formData.quirks.includes(maña)
            return (
              <button
                key={maña}
                type="button"
                className={`quirk-chip${activa ? ' is-active' : ''}`}
                aria-pressed={activa}
                onClick={() => toggleQuirk(maña)}
              >
                {maña}
              </button>
            )
          })}
        </div>
      </section>

      {/* ── Modo pareja / familia ── */}
      <section className="family-mode" data-bloque="extras" aria-label="Modo pareja o familia">
        <div className="family-mode__head">
          <label className="gift-mode__toggle" htmlFor="family-mode-input">
            <input
              id="family-mode-input"
              type="checkbox"
              checked={Boolean(formData.familyMode)}
              onChange={(e) => updateField('familyMode', e.target.checked)}
              disabled={readOnly}
            />
            <span className="gift-mode__switch" aria-hidden="true" />
            <span className="gift-mode__label">💞 Modo Pareja / Familia</span>
          </label>
          <span className="gift-mode__hint">
            Muestra la dupla en la credencial y en una tarjeta para compartir.
          </span>
        </div>

        {formData.familyMode && (
          <div className="family-mode__fields">
            <label className="dni-field" htmlFor="family-partner-name">
              <span>Nombre de la pareja / familia</span>
              <input
                id="family-partner-name"
                type="text"
                className="input"
                value={formData.familyPartnerName || ''}
                onChange={(e) => updateField('familyPartnerName', e.target.value)}
                placeholder="Ej: Bigotes, o “Familia Pérez”"
                maxLength={60}
              />
            </label>

            <label className="dni-field" htmlFor="family-partner-species">
              <span>Especie del compañero</span>
              <select
                id="family-partner-species"
                className="select"
                value={formData.familyPartnerSpecies || 'gato'}
                onChange={(e) => updateField('familyPartnerSpecies', e.target.value)}
              >
                {species.map(sp => (
                  <option key={sp.value} value={sp.value}>{sp.emoji} {sp.label}</option>
                ))}
              </select>
            </label>

            <label className="dni-field family-mode__note" htmlFor="family-note">
              <span>Dedicatoria de la dupla (opcional)</span>
              <input
                id="family-note"
                type="text"
                className="input"
                value={formData.familyNote || ''}
                onChange={(e) => updateField('familyNote', e.target.value)}
                placeholder="Ej: socios en siestas y travesuras"
                maxLength={90}
              />
            </label>
          </div>
        )}
      </section>
      </div>
      </div>
      {/* ── fin del bloque bloqueable en la vitrina ── */}

      {/* Botones mejorados con feedback visual */}
      {readOnly ? (
        <div className="vitrina-cta">
          <p className="vitrina-cta__text">
            🔒 Esta credencial es de ejemplo. Creá la tuya para editarla, descargarla y compartirla.
          </p>
          <button
            type="button"
            className="btn btn-primary vitrina-cta__btn"
            onClick={() => {
              if (typeof onLockedAction === 'function') onLockedAction('guardar')
            }}
          >
            <span>✨ Crear mi credencial</span>
          </button>
        </div>
      ) : (
      <div style={{
        display: 'flex',
        gap: 'var(--spacing-md)',
        marginTop: 'var(--spacing-xl)',
        flexWrap: 'wrap',
        justifyContent: 'center'
      }}>
        <button
          className="btn btn-secondary"
          onClick={onShare}
          style={{ minHeight: '48px' }}
        >
          <span>👥 Compartir</span>
        </button>
        <button
          className="btn btn-primary"
          onClick={onSave}
          style={{ minHeight: '48px', minWidth: '140px' }}
          id="save-cv-btn-form"
        >
          <span>💾 Guardar</span>
        </button>
        <button
          className="btn btn-primary"
          onClick={onDownload}
          style={{ minHeight: '48px' }}
        >
          <span>📥 Descargar</span>
        </button>
      </div>
      )}

      <div className="form-footer" style={{
        textAlign: 'center',
        padding: 'clamp(12px, 2.2vw, 28px)',
        color: 'var(--color-text-tertiary)',
        fontSize: 'var(--font-size-xs)',
        borderTop: '1px dashed var(--color-border-light)',
        marginTop: 'var(--spacing-xl)'
      }}>
        <p style={{ margin: '0.25rem 0', fontSize: 'var(--font-size-xs)' }}>🐾 PatitasCV - Credenciales para mascotas</p>
        <p style={{ fontSize: 'var(--font-size-xs)', marginTop: '0.25rem', color: 'var(--text-soft)' }}>Hecho con amor y muchas galletas 🐾</p>
        <p style={{ margin: '0.5rem 0', color: 'var(--accent)', fontWeight: 600, fontSize: 'var(--font-size-xs)' }}>
          creado por <strong style={{ fontWeight: 700 }}>@Jacinto.Cards</strong>
        </p>
        {/* Hashtags eliminados según requerimiento */}
      </div>
    </div>
  )
}

export default CVForm
