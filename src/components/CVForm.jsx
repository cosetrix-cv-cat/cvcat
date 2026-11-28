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
  salaryPresets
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

function CVForm({ formData, updateField, onPhotoUpload, onDownload, onShare, onSave, onNotify, photoUploadError, setPhotoUploadError, readOnly = false, onLockedAction, errors = [], validationTick = 0 }) {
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

    updateField('species', next.id)
    updateField('professional', [])
    updateField('medals', [])

    const mensaje = `${next.emoji} Modo ${next.label}: cargadas ${next.professions.length} profesiones y ${next.medals.length} medallas de ${next.credentialLabel.toLowerCase()}.`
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

  return (
    <div
      className="cv-form-root"
      style={{
        background: 'var(--gradient-cats-cafe)',
        padding: 'var(--spacing-xl)',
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

        {/* ── Selector de especie (multi-mascota) ── */}
        <div className="species-picker">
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

      <div className="form-grid" aria-describedby="campos-obligatorios">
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
                    objectPosition: 'center top',
                    display: 'block'
                  }}
                />
              </div>
            )}
          </label>
        </div>

        {/* Nombre */}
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
        <div data-field="furColor" className={err('furColor') ? 'has-error' : undefined}>
          <label htmlFor="fur-color-input" style={{ fontWeight: 500, color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-heading)' }}>
            Color de Pelaje 🎨 <span className="req-mark" aria-hidden="true">*</span>
          </label>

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
        <div data-field="hunterLevel" className={err('hunterLevel') ? 'has-error' : undefined}>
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
        <div className="dni-fields" style={{ gridColumn: 'span 2' }}>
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
        padding: 'var(--spacing-xl)',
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
