import React, { useState, useEffect } from 'react'
import { supabase, uploadCatPhoto, isTestUserId } from '../lib/supabaseClient.js'
import { locationOptions, furPatternOptions, furColorOptions, getSpeciesData } from '../data/catOptions.js'

function CatProfile({ user, onClose, especie = 'gato' }) {
  const speciesData = getSpeciesData(especie)
  const tituloPerfil = 'Perfil ' + (speciesData.id === 'gato' ? 'del gato' : speciesData.id === 'perro' ? 'del perro' : speciesData.id === 'ave' ? 'del ave' : speciesData.id === 'huron' ? 'del hurón' : speciesData.id === 'lagarto' ? 'del reptil' : 'de la mascota')
  const [profile, setProfile] = useState({
    nombre: '',
    alias: '',
    edad: '',
    ubicacion: '',
    bandera: '🇺🇸',
    color_pelaje: '',
    patron: 'Regular',
    foto_url: '',
    fotoPreview: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [photoFile, setPhotoFile] = useState(null)

  // Cargar perfil existente
  useEffect(() => {
    if (!user) return

    let cancelado = false

    const loadProfile = async () => {
      try {
        // maybeSingle(): devuelve null si el usuario aún no tiene fila de perfil,
        // en lugar de lanzar un error PGRST116 como hacía .single()
        const { data, error } = await supabase
          .from('usuarios_gato')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle()

        if (cancelado) return

        if (error) {
          console.warn('No se pudo cargar el perfil felino:', error)
          return
        }

        if (data) {
          setProfile({
            nombre: data.nombre || '',
            alias: data.alias || '',
            edad: data.edad ? String(data.edad) : '',
            ubicacion: data.ubicacion || '',
            bandera: data.bandera || '🇺🇸',
            color_pelaje: data.color_pelaje || '',
            patron: data.patron || 'Regular',
            foto_url: data.foto_url || '',
            fotoPreview: data.foto_url || ''
          })
        }
        // Si data es null: perfil nuevo → se mantienen los valores por defecto
      } catch (err) {
        console.warn('Error inesperado cargando el perfil felino:', err)
      }
    }

    loadProfile()

    return () => {
      cancelado = true
    }
  }, [user])

  const updateField = (field, value) => {
    setProfile(prev => ({ ...prev, [field]: value }))
  }

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      setPhotoFile(file)
      updateField('fotoPreview', URL.createObjectURL(file))
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!user) return

    // Vitrina de muestra: el usuario de prueba no existe en auth.users,
    // así que no se intenta escribir en Supabase (queda en solo lectura).
    if (isTestUserId(user.id)) {
      setSuccess(false)
      setError('🧪 Estás en la vitrina de muestra: el perfil de ejemplo no se modifica. Creá tu cuenta para guardar el tuyo.')
      return
    }

    setLoading(true)
    setError('')
    setSuccess(false)

    let fotoUrl = profile.fotoPreview

    // Subir foto si hay una nueva
    if (photoFile && photoFile.size > 0) {
      const fileExt = photoFile.name.split('.').pop() || 'jpg'
      const fileName = `${user.id}/${Date.now()}_profile.${fileExt}`
      
      const { error: uploadError } = await supabase.storage
        .from('cat-photos')
        .upload(fileName, photoFile, {
          cacheControl: '3600',
          upsert: false
        })
      
      if (uploadError) {
        setError('Error al subir la foto: ' + uploadError.message)
        setLoading(false)
        return
      }

      const { data: { publicUrl } } = supabase.storage
        .from('cat-photos')
        .getPublicUrl(fileName)
      
      fotoUrl = publicUrl
    }

    const profileData = {
      user_id: user.id,
      nombre: profile.nombre,
      alias: profile.alias,
      edad: profile.edad ? parseInt(profile.edad) : null,
      ubicacion: profile.ubicacion,
      bandera: profile.bandera,
      color_pelaje: profile.color_pelaje,
      patron: profile.patron,
      foto_url: fotoUrl
    }

    // Upsert perfil
    const { error } = await supabase
      .from('usuarios_gato')
      .upsert(profileData, { onConflict: 'user_id' })

    if (error) {
      setError('Error al guardar: ' + error.message)
    } else {
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    }
    
    setLoading(false)
  }

  if (!user) {
    return (
      <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>
        <h3 style={{ margin: '0 0 1rem', fontSize: '1.5rem', fontWeight: 700 }}>
          {speciesData.emoji} {tituloPerfil}
        </h3>
        <p style={{ color: 'var(--text-soft)', marginBottom: '1rem' }}>
          Inicia sesión para crear el perfil de tu mascota.
        </p>
        <button
          onClick={onClose}
          className="btn btn-secondary"
        >
          ← Volver
        </button>
      </div>
    )
  }

  return (
    <div className="glass-card" style={{ padding: '2rem', maxWidth: '600px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 800 }}>
          {speciesData.emoji} {tituloPerfil}
        </h2>
        <button 
          onClick={onClose}
          className="btn btn-secondary"
          style={{ padding: '0.5rem 1rem' }}
        >
          ← Volver
        </button>
      </div>

      {error && (
        <div style={{ 
          background: 'var(--danger-bg)', 
          color: 'var(--danger-fg)', 
          padding: '1rem', 
          borderRadius: 'var(--radius-md)', 
          marginBottom: '1rem' 
        }}>
          {error}
        </div>
      )}

      {success && (
        <div style={{ 
          background: 'var(--success-bg)', 
          color: 'var(--success-fg)', 
          padding: '1rem', 
          borderRadius: 'var(--radius-md)', 
          marginBottom: '1rem' 
        }}>
          ✅ Perfil guardado correctamente
        </div>
      )}

      <form onSubmit={handleSave}>
        {/* Foto de perfil */}
        <div className="section-card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
          <h3 style={{ margin: '0 0 1rem', fontSize: '1.1rem', fontWeight: 700 }}>
            📸 Foto de Perfil
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
            <div style={{ position: 'relative', width: '120px', height: '120px' }}>
              {profile.fotoPreview ? (
                <img 
                  src={profile.fotoPreview} 
                  alt="Perfil" 
                  decoding="async"
                  onError={() => {
                    // Foto ilegible (HEIC sin soporte, archivo dañado, EXIF raro):
                    // volvemos al placeholder en vez de mostrar el icono roto
                    setError('No pudimos mostrar esa foto. Probá con un JPG o PNG.')
                    updateField('fotoPreview', '')
                    updateField('foto_url', '')
                  }}
                  style={{ 
                    width: '100%', 
                    height: '100%', 
                    borderRadius: '50%', 
                    objectFit: 'cover',
                    objectPosition: 'center top',
                    border: '4px solid var(--surface-0)',
                    boxShadow: 'var(--shadow-lg)'
                  }}
                />
              ) : (
                <div style={{ 
                  width: '100%', 
                  height: '100%', 
                  borderRadius: '50%', 
                  background: 'linear-gradient(135deg, var(--border-strong) 0%, var(--border-soft) 100%)',
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  fontSize: '3rem'
                }}>
                  🐱
                </div>
              )}
              <label style={{ 
                position: 'absolute', 
                bottom: 0, 
                right: 0,
                background: 'var(--gradient-pink)',
                borderRadius: '50%',
                width: '36px',
                height: '36px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: 'var(--shadow-md)',
                border: '3px solid var(--surface-0)'
              }}>
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={handlePhotoUpload}
                  style={{ display: 'none' }}
                />
                <span style={{ color: 'var(--on-accent)', fontSize: '1rem' }}>📷</span>
              </label>
            </div>
            <input 
              type="file" 
              accept="image/*" 
              onChange={handlePhotoUpload}
              style={{ display: 'none' }}
              ref={e => e && e.click && (window.profilePhotoInput = e)}
            />
            <button 
              type="button"
              onClick={() => window.profilePhotoInput?.click()}
              className="btn btn-secondary"
              style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
            >
              Cambiar foto
            </button>
          </div>
        </div>

        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', 
          gap: '1.5rem' 
        }}>
          {/* Nombre */}
          <div className="section-card" style={{ padding: '1.5rem' }}>
            <label className="field-label">Nombre</label>
            <input 
              type="text" 
              className="input" 
              value={profile.nombre}
              onChange={e => updateField('nombre', e.target.value)}
              placeholder={speciesData.placeholders.name}
            />
          </div>

          {/* Alias */}
          <div className="section-card" style={{ padding: '1.5rem' }}>
            <label className="field-label">Alias / Apodo</label>
            <input 
              type="text" 
              className="input" 
              value={profile.alias}
              onChange={e => updateField('alias', e.target.value)}
              placeholder="Ej: Pelusa, Toby, Kiwi"
            />
          </div>

          {/* Edad */}
          <div className="section-card" style={{ padding: '1.5rem' }}>
            <label className="field-label">Edad</label>
            <input 
              type="number" 
              className="input" 
              value={profile.edad}
              onChange={e => updateField('edad', e.target.value)}
              placeholder="Edad en años"
              min="1"
              max="30"
            />
          </div>

          {/* Ubicación */}
          <div className="section-card" style={{ padding: '1.5rem' }}>
            <label className="field-label">Ubicación</label>
            <input 
              type="text" 
              className="input" 
              value={profile.ubicacion}
              onChange={e => updateField('ubicacion', e.target.value)}
              placeholder="Ciudad"
            />
          </div>

          {/* Bandera */}
          <div className="section-card" style={{ padding: '1.5rem' }}>
            <label className="field-label">Bandera</label>
            <input 
              type="text" 
              className="input" 
              value={profile.bandera}
              onChange={e => updateField('bandera', e.target.value)}
              placeholder="🌐"
            />
          </div>

          {/* Color de pelaje */}
          <div className="section-card" style={{ padding: '1.5rem' }}>
            <label className="field-label">Color de Pelaje</label>
            <select 
              className="select"
              value={profile.color_pelaje}
              onChange={e => updateField('color_pelaje', e.target.value)}
            >
              <option value="">Selecciona un color</option>
              {furColorOptions.map((color) => (
                <option key={color.value} value={color.value}>
                  {color.label}
                </option>
              ))}
            </select>
          </div>

          {/* Patrón de pelaje */}
          <div className="section-card" style={{ padding: '1.5rem' }}>
            <label className="field-label">Patrón de Pelaje</label>
            <select 
              className="select"
              value={profile.patron}
              onChange={e => updateField('patron', e.target.value)}
            >
              {furPatternOptions.map((pattern) => (
                <option key={pattern} value={pattern}>{pattern}</option>
              ))}
            </select>
          </div>

          {/* Ubicación (select con opciones) */}
          <div className="section-card" style={{ padding: '1.5rem' }}>
            <label className="field-label">Ciudad (opcional)</label>
            <select 
              className="select"
              value={profile.ubicacion}
              onChange={e => updateField('ubicacion', e.target.value)}
            >
              <option value="">Selecciona una ciudad</option>
              {locationOptions.map((loc) => (
                <option key={loc.city} value={loc.city}>
                  {loc.city} {loc.flag}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Botones */}
        <div style={{ 
          display: 'flex', 
          gap: '1rem', 
          marginTop: '2rem',
          flexWrap: 'wrap',
          justifyContent: 'center'
        }}>
          <button 
            type="button"
            onClick={onClose}
            className="btn btn-secondary"
          >
            ← Volver
          </button>
          <button 
            type="submit"
            className="btn btn-primary"
            disabled={loading}
          >
            {loading ? '💾 Guardando...' : '💾 Guardar Perfil'}
          </button>
        </div>
      </form>

      <div style={{
        textAlign: 'center',
        padding: '1.5rem',
        color: 'var(--text-soft)',
        fontSize: '0.85rem',
        borderTop: '1px dashed var(--color-border-medium)',
        marginTop: '2rem'
      }}>
        <p style={{ margin: '0.25rem 0' }}>🐱 Perfil Felino - MiauCV</p>
        <p style={{ margin: '0.25rem 0', color: 'var(--accent-pink)', fontWeight: 700 }}>
          creado por{' '}
          <a
            href="https://www.instagram.com/jacinto.cards"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-ig-link"
          >
            <strong style={{ fontWeight: 800 }}>@Jacinto.Cards</strong>
          </a>
        </p>
      </div>
    </div>
  )
}

export default CatProfile