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

function CVForm({ formData, updateField, onPhotoUpload, onDownload, onShare, onSave, onNotify, photoUploadError, setPhotoUploadError, readOnly = false, onLockedAction }) {
  // Candado de la vitrina: cualquier intento de edición avisa al usuario
  const bloquear = () => {
    if (typeof onLockedAction === 'function') onLockedAction('editar')
  }
  // Estados locales para selectores con búsqueda
  const [flagSearch, setFlagSearch] = useState('')
  const [colorSearch, setColorSearch] = useState('')
  const [showCustomColor, setShowCustomColor] = useState(false)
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
        <div>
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
        <div>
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
        <div>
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
        <div>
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
        <div>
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

        {/* Color de pelaje - Selector con búsqueda y opción personalizada */}
        <div>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontWeight: 500, color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-heading)' }}>Color de Pelaje 🎨 <span className="req-mark" aria-hidden="true">*</span></span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-xs)' }}>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  className="input"
                  value={colorSearch}
                  onChange={(e) => {
                    setColorSearch(e.target.value)
                    // Buscar coincidencia exacta
                    const match = furColorOptions.find(c => c.label.toLowerCase() === e.target.value.toLowerCase())
                    if (match) updateField('furColor', match.value)
                  }}
                  placeholder="🔍 Buscar color... (ej: Marrón, Negro)"
                  style={{ paddingRight: '46px' }}
                  aria-required="true"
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
              </div>
              {(colorSearch || showCustomColor) && (
                <div className="color-dropdown" role="listbox" aria-label="Colores de pelaje disponibles">
                  {filteredColors.map((color) => (
                    <button
                      key={color.value}
                      type="button"
                      onClick={() => {
                        updateField('furColor', color.value)
                        setColorSearch(color.label)
                      }}
                      style={{
                        width: '100%',
                        padding: 'var(--spacing-sm) var(--spacing-md)',
                        textAlign: 'left',
                        border: 'none',
                        background: formData.furColor === color.value ? 'var(--color-bg-accent)' : 'transparent',
                        cursor: 'pointer',
                        fontSize: 'var(--font-size-sm)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--spacing-sm)'
                      }}
                    >
                      <span style={{
                        width: '16px',
                        height: '16px',
                        borderRadius: '4px',
                        background: color.value,
                        border: '1px solid rgba(0,0,0,0.1)'
                      }} />
                      <span>{color.label}</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setShowCustomColor(!showCustomColor)}
                    style={{
                      width: '100%',
                      padding: 'var(--spacing-sm) var(--spacing-md)',
                      textAlign: 'left',
                      border: 'none',
                      background: showCustomColor ? 'var(--color-bg-accent)' : 'transparent',
                      cursor: 'pointer',
                      fontSize: 'var(--font-size-sm)',
                      color: 'var(--color-accent-primary)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--spacing-sm)'
                    }}
                  >
                    <span>➕</span> {showCustomColor ? 'Cancelar color personalizado' : 'Agregar color personalizado...'}
                  </button>
                  {showCustomColor && (
                    <div style={{ padding: 'var(--spacing-sm)', borderTop: '1px solid var(--color-border-light)' }}>
                      <input
                        type="color"
                        value={customColorValue || '#8B4513'}
                        onChange={(e) => setCustomColorValue(e.target.value)}
                        style={{ width: '50px', height: '32px', border: 'none', cursor: 'pointer', marginRight: 'var(--spacing-sm)' }}
                      />
                      <input
                        type="text"
                        className="input"
                        value={customColorLabel}
                        onChange={(e) => setCustomColorLabel(e.target.value)}
                        placeholder="Nombre del color (ej: Marrón Claro)"
                        style={{ flex: 1, minWidth: '120px' }}
                      />
                      <button
                        type="button"
                        onClick={addCustomColor}
                        className="btn btn-primary"
                        style={{ padding: 'var(--spacing-xs) var(--spacing-sm)', fontSize: 'var(--font-size-xs)' }}
                      >
                        Agregar
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </label>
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
        <div>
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
        <div>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontWeight: 500, color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-heading)' }}>Horario de Trabajo ⏰ <span className="req-mark" aria-hidden="true">*</span></span>
            <input
              type="text"
              className="input"
              list="horarios-sugeridos"
              value={valorVisible(formData.schedule, schedules)}
              onChange={e => updateField('schedule', e.target.value)}
              placeholder="Elige una sugerencia o escribe tu horario"
              aria-required="true"
              autoComplete="off"
            />
            <datalist id="horarios-sugeridos">
              {schedules.map((schedule) => (
                <option key={schedule.value} value={schedule.label} />
              ))}
            </datalist>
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
            <input
              type="text"
              className="input"
              list="compatibilidades-sugeridas"
              value={valorVisible(formData.compatibility, compatibilityOptions)}
              onChange={e => updateField('compatibility', e.target.value)}
              placeholder="Elige una sugerencia o escribe la tuya"
              autoComplete="off"
            />
            <datalist id="compatibilidades-sugeridas">
              {compatibilityOptions.map((comp) => (
                <option key={comp.value} value={`${comp.emoji} ${comp.label}`} />
              ))}
            </datalist>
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
        <div>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontWeight: 500, color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-heading)' }}>Raza 🧬 <span className="req-mark" aria-hidden="true">*</span></span>
            <input
              type="text"
              className="input"
              list="razas-disponibles"
              value={formData.breed || ''}
              onChange={e => updateField('breed', e.target.value)}
              placeholder={`Ej: ${speciesData.breedOptions[0] || speciesData.placeholders.breed}`}
              aria-required="true"
            />
            <datalist id="razas-disponibles">
              {speciesData.breedOptions.map((raza) => (
                <option key={raza} value={raza} />
              ))}
            </datalist>
            <small style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-xs)' }}>
              Elige una sugerencia o escribe la raza
            </small>
          </label>
        </div>

        {/* ── Alimento preferido ── */}
        <div>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontWeight: 500, color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-heading)' }}>Alimento preferido 🍽️ <span className="req-mark" aria-hidden="true">*</span></span>
            <input
              type="text"
              className="input"
              list="alimentos-disponibles"
              value={formData.favoriteFood || ''}
              onChange={e => updateField('favoriteFood', e.target.value)}
              placeholder={speciesData.placeholders.food}
              aria-required="true"
            />
            <datalist id="alimentos-disponibles">
              {speciesData.foodOptions.map((comida) => (
                <option key={comida} value={comida} />
              ))}
            </datalist>
          </label>
        </div>

        {/* ── Nivel de cazador ── */}
        <div>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontWeight: 500, color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-heading)' }}>{speciesData.talentLabel} {speciesData.talentIcon} <span className="req-mark" aria-hidden="true">*</span></span>
            <input
              type="text"
              className="input"
              list="niveles-talento"
              value={valorVisible(formData.hunterLevel, speciesData.talentOptions)}
              onChange={e => updateField('hunterLevel', e.target.value)}
              placeholder="Elige una sugerencia o escribe tu nivel"
              aria-required="true"
              autoComplete="off"
            />
            <datalist id="niveles-talento">
              {speciesData.talentOptions.map((nivel) => (
                <option key={nivel.value} value={nivel.label} />
              ))}
            </datalist>
            <small className="field-hint">
              Puedes elegir de la lista o escribir lo que quieras
            </small>
          </label>
        </div>

        {/* ── Regalos que trae a casa ── */}
        <div style={{ gridColumn: 'span 2' }}>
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

        {/* Medallas con pills - Mejor visibilidad */}
        <div style={{ gridColumn: 'span 2' }}>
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
