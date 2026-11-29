import React, { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  fetchAdminOverview,
  deleteMascotaAdmin,
  resolverSolicitudAliado,
  toggleBeneficioAliado,
  crearBeneficioAliado
} from '../lib/supabaseClient.js'

// ============================================================
// PANEL SUPERADMIN · "Modo Dios"
// Solo se monta desde App cuando public.app_admins confirma el
// user_id (RLS). Nunca para anónimos ni para usuarios test-*.
// Modales en portal + Escape, toasts vía onNotify, cero alert().
// ============================================================

const ESPECIES = ['gato', 'perro', 'ave', 'conejo', 'otro']
const EMOJI_ESPECIE = { gato: '🐱', perro: '🐶', ave: '🦜', conejo: '🐰', otro: '🐾' }
const POR_PAGINA = 8

const valor = (obj, ...claves) => {
  for (const clave of claves) {
    const v = obj?.[clave]
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim()
  }
  return ''
}

const ciudadDe = (m) => valor(m?.datos || {}, 'ubicacion', 'ciudad', 'city') || 'Sin ciudad'
const esDniCompleto = (m) => {
  const d = m?.datos || {}
  const nace = valor(d, 'fechaNacimiento', 'fecha_nacimiento', 'nacimiento')
  const reg = valor(d, 'registro', 'nroRegistro', 'numeroRegistro')
  return Boolean(nace && reg)
}
const esGift = (m) => Boolean(m?.datos?.giftMode || m?.datos?.gift)
const esFamilia = (m) => Boolean(m?.datos?.familyMode || m?.datos?.family)

function Kpi({ icono, label, valor: numero, detalle }) {
  return (
    <article className="adm-kpi">
      <span className="adm-kpi__icon" aria-hidden="true">{icono}</span>
      <div>
        <p className="adm-kpi__label">{label}</p>
        <strong className="adm-kpi__value">{numero}</strong>
        {detalle ? <p className="adm-kpi__hint">{detalle}</p> : null}
      </div>
    </article>
  )
}

function Barra({ label, cantidad, total, emoji }) {
  const pct = total > 0 ? Math.round((cantidad / total) * 100) : 0
  return (
    <li className="adm-barra">
      <span className="adm-barra__label">{emoji ? `${emoji} ` : ''}{label}</span>
      <span className="adm-barra__track" aria-hidden="true">
        <span className="adm-barra__fill" style={{ width: `${pct}%` }} />
      </span>
      <span className="adm-barra__value">{cantidad} · {pct}%</span>
    </li>
  )
}

function SuperAdminPanel({ open, onClose, onNotify, user }) {
  const notifySafe = (msg, type = 'info') => {
    if (typeof onNotify === 'function') onNotify(msg, type)
    else if (typeof console !== 'undefined') console.info(msg)
  }

  const [tab, setTab] = useState('metrics')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mascotas, setMascotas] = useState([])
  const [solicitudes, setSolicitudes] = useState([])
  const [beneficios, setBeneficios] = useState([])

  // Perfiles y mascotas
  const [busqueda, setBusqueda] = useState('')
  const [pagina, setPagina] = useState(1)
  const [confirmando, setConfirmando] = useState(null) // id de mascota a borrar
  const [borrando, setBorrando] = useState('')

  // Aliados
  const [procesando, setProcesando] = useState('')
  const [nuevoBeneficio, setNuevoBeneficio] = useState({
    nombre: '',
    rubro: 'veterinaria',
    ciudad: '',
    titulo_promo: '',
    codigo_cupon: ''
  })
  const [creando, setCreando] = useState(false)

  const cargar = async () => {
    setCargando(true)
    setError('')
    const datos = await fetchAdminOverview()
    setMascotas(datos.mascotas || [])
    setSolicitudes(datos.solicitudes || [])
    setBeneficios(datos.beneficios || [])
    if (datos.error) {
      setError(datos.error)
      notifySafe('No se pudieron cargar todos los datos del panel: ' + datos.error, 'warning')
    }
    setCargando(false)
  }

  useEffect(() => {
    if (!open) return
    cargar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // Escape cierra el panel (y la confirmación inline primero)
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event) => {
      if (event.key !== 'Escape' && event.key !== 'Esc') return
      event.stopPropagation()
      if (confirmando) { setConfirmando(null); return }
      onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    const scrollPrevio = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = scrollPrevio
    }
  }, [open, confirmando, onClose])

  // ── KPIs ────────────────────────────────────────────────────
  const kpis = useMemo(() => {
    const total = mascotas.length
    const usuarios = new Set(mascotas.map((m) => m.user_id).filter(Boolean))
    const porEspecie = {}
    const porCiudad = {}
    let dni = 0
    let gift = 0
    let familia = 0

    mascotas.forEach((m) => {
      const esp = valor(m, 'especie') || 'otro'
      porEspecie[esp] = (porEspecie[esp] || 0) + 1
      const ciudad = ciudadDe(m)
      porCiudad[ciudad] = (porCiudad[ciudad] || 0) + 1
      if (esDniCompleto(m)) dni += 1
      if (esGift(m)) gift += 1
      if (esFamilia(m)) familia += 1
    })

    const ordenCiudad = Object.entries(porCiudad).sort((a, b) => b[1] - a[1]).slice(0, 6)
    const activos = beneficios.filter((b) => b.activo).length
    const pendientes = solicitudes.filter((s) => (s.estado || 'pendiente') === 'pendiente').length

    return {
      total,
      usuarios: usuarios.size,
      promedio: usuarios.size > 0 ? (total / usuarios.size).toFixed(1) : '0',
      porEspecie: Object.entries(porEspecie).sort((a, b) => b[1] - a[1]),
      porCiudad: ordenCiudad,
      dni,
      dniPct: total > 0 ? Math.round((dni / total) * 100) : 0,
      gift,
      familia,
      activos,
      pendientes
    }
  }, [mascotas, beneficios, solicitudes])

  // ── Tabla filtrada + paginada ───────────────────────────────
  const filtradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    if (!q) return mascotas
    return mascotas.filter((m) => {
      const texto = [
        m.nombre,
        valor(m, 'especie'),
        ciudadDe(m),
        m.user_id,
        valor(m?.datos || {}, 'alias', 'nombre')
      ].filter(Boolean).join(' ').toLowerCase()
      return texto.includes(q)
    })
  }, [mascotas, busqueda])

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA))
  const paginaActual = Math.min(pagina, totalPaginas)
  const visibles = filtradas.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA)

  // ── Acciones ────────────────────────────────────────────────
  const eliminar = async (mascota) => {
    setBorrando(mascota.id)
    const res = await deleteMascotaAdmin(mascota.id)
    setBorrando('')
    setConfirmando(null)

    if (!res.ok) {
      notifySafe('No se pudo eliminar: ' + (res.error || 'error desconocido'), 'error')
      return
    }

    setMascotas((prev) => prev.filter((m) => m.id !== mascota.id))
    notifySafe(`🗑️ Eliminamos la mascota “${mascota.nombre || 'sin nombre'}”.`, 'success')
  }

  const resolver = async (solicitud, estado) => {
    setProcesando(solicitud.id)
    const res = await resolverSolicitudAliado(solicitud, estado, { creado_por: user?.id })
    setProcesando('')

    if (!res.ok) {
      notifySafe('No se pudo resolver la solicitud: ' + (res.error || 'error'), 'error')
      return
    }

    setSolicitudes((prev) => prev.map((s) => (s.id === solicitud.id ? { ...s, estado } : s)))
    if (estado === 'aprobado') {
      notifySafe('✅ Aliado aprobado y cupón publicado.', 'success')
      cargar()
    } else {
      notifySafe('🚫 Solicitud rechazada.', 'info')
    }
  }

  const alternarBeneficio = async (beneficio) => {
    setProcesando(beneficio.id)
    const res = await toggleBeneficioAliado(beneficio.id, !beneficio.activo)
    setProcesando('')

    if (!res.ok) {
      notifySafe('No se pudo cambiar el estado del cupón: ' + (res.error || 'error'), 'error')
      return
    }

    setBeneficios((prev) => prev.map((b) => (b.id === beneficio.id ? { ...b, activo: !beneficio.activo } : b)))
    notifySafe(beneficio.activo ? '⏸️ Cupón pausado.' : '▶️ Cupón activo.', 'success')
  }

  const crear = async (evento) => {
    evento.preventDefault()
    const data = {
      nombre: nuevoBeneficio.nombre,
      rubro: nuevoBeneficio.rubro,
      ciudad: nuevoBeneficio.ciudad,
      titulo_promo: nuevoBeneficio.titulo_promo,
      codigo_cupon: nuevoBeneficio.codigo_cupon
    }

    if (!data.nombre.trim() || !data.codigo_cupon.trim()) {
      notifySafe('Completá al menos el nombre del aliado y el código de cupón.', 'warning')
      return
    }

    setCreando(true)
    const res = await crearBeneficioAliado(data)
    setCreando(false)

    if (!res.ok) {
      notifySafe('No se pudo crear el cupón: ' + (res.error || 'error'), 'error')
      return
    }

    setBeneficios((prev) => [res.data, ...prev])
    setNuevoBeneficio({ nombre: '', rubro: 'veterinaria', ciudad: '', titulo_promo: '', codigo_cupon: '' })
    notifySafe('🎟️ Cupón creado y publicado.', 'success')
  }

  if (!open) return null

  return createPortal(
    <div
      className="adm-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Panel superadmin Modo Dios"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="adm-panel">
        <header className="adm-head">
          <div>
            <p className="adm-kicker">Panel interno · acceso restringido</p>
            <h2 className="adm-title">🛡️ Modo Dios</h2>
            <p className="adm-sub">Sesión: {user?.email || user?.id || 'desconocida'}</p>
          </div>
          <div className="adm-head__actions">
            <button type="button" className="btn btn-secondary adm-refresh" onClick={cargar} disabled={cargando}>
              {cargando ? '⏳ Cargando…' : '🔄 Actualizar'}
            </button>
            <button
              type="button"
              className="adm-close"
              onClick={onClose}
              aria-label="Cerrar el panel Modo Dios"
            >
              ✕
            </button>
          </div>
        </header>

        <nav className="adm-tabs" aria-label="Secciones del panel">
          <button type="button" className={tab === 'metrics' ? 'is-active' : ''} onClick={() => setTab('metrics')}>
            📊 Métricas
          </button>
          <button type="button" className={tab === 'pets' ? 'is-active' : ''} onClick={() => setTab('pets')}>
            🐾 Perfiles y mascotas
          </button>
          <button type="button" className={tab === 'aliados' ? 'is-active' : ''} onClick={() => setTab('aliados')}>
            🤝 Aliados y cupones
          </button>
        </nav>

        <div className="adm-body">
          {error ? <p className="adm-alert">⚠️ {error}</p> : null}

          {tab === 'metrics' && (
            <section aria-label="Métricas ejecutivas">
              <div className="adm-kpis">
                <Kpi icono="🐾" label="Mascotas registradas" valor={kpis.total} detalle={`${kpis.usuarios} dueños distintos`} />
                <Kpi icono="📈" label="Promedio por usuario" valor={kpis.promedio} detalle="mascotas / usuario" />
                <Kpi icono="🪪" label="DNI completo" valor={`${kpis.dniPct}%`} detalle={`${kpis.dni} de ${kpis.total}`} />
                <Kpi icono="🤝" label="Cupones activos" valor={kpis.activos} detalle={`${kpis.pendientes} solicitudes pendientes`} />
                <Kpi icono="🎁" label="Modo Regalo" valor={kpis.gift} detalle="credenciales regaladas" />
                <Kpi icono="💞" label="Modo Familia" valor={kpis.familia} detalle="duplas publicadas" />
              </div>

              <div className="adm-cols">
                <article className="adm-card">
                  <h3 className="adm-card__title">Distribución por especie</h3>
                  {kpis.porEspecie.length === 0 ? (
                    <p className="adm-empty">Sin datos todavía.</p>
                  ) : (
                    <ul className="adm-barras">
                      {kpis.porEspecie.map(([esp, n]) => (
                        <Barra key={esp} label={esp} emoji={EMOJI_ESPECIE[esp] || '🐾'} cantidad={n} total={kpis.total} />
                      ))}
                    </ul>
                  )}
                </article>

                <article className="adm-card">
                  <h3 className="adm-card__title">Top ciudades</h3>
                  {kpis.porCiudad.length === 0 ? (
                    <p className="adm-empty">Sin datos todavía.</p>
                  ) : (
                    <ul className="adm-barras">
                      {kpis.porCiudad.map(([ciudad, n]) => (
                        <Barra key={ciudad} label={ciudad} cantidad={n} total={kpis.total} />
                      ))}
                    </ul>
                  )}
                </article>
              </div>
            </section>
          )}

          {tab === 'pets' && (
            <section aria-label="Perfiles y mascotas">
              <div className="adm-toolbar">
                <input
                  type="search"
                  className="input adm-search"
                  placeholder="Buscar por nombre, especie, ciudad o dueño…"
                  value={busqueda}
                  onChange={(e) => { setBusqueda(e.target.value); setPagina(1) }}
                  aria-label="Buscar mascotas"
                />
                <span className="adm-count">{filtradas.length} resultados</span>
              </div>

              <div className="adm-tablewrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th scope="col">Mascota</th>
                      <th scope="col">Especie</th>
                      <th scope="col">Ciudad</th>
                      <th scope="col">Dueño</th>
                      <th scope="col">DNI</th>
                      <th scope="col">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibles.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="adm-empty">No hay mascotas que coincidan.</td>
                      </tr>
                    ) : visibles.map((m) => (
                      <tr key={m.id}>
                        <td>
                          <strong>{valor(m, 'nombre') || 'Sin nombre'}</strong>
                          <span className="adm-muted">{valor(m?.datos || {}, 'alias')}</span>
                        </td>
                        <td>{EMOJI_ESPECIE[valor(m, 'especie')] || '🐾'} {valor(m, 'especie') || '—'}</td>
                        <td>{ciudadDe(m)}</td>
                        <td className="adm-mono">{String(m.user_id || '').slice(0, 8) || '—'}</td>
                        <td>{esDniCompleto(m) ? '✅' : '—'}</td>
                        <td>
                          {confirmando === m.id ? (
                            <span className="adm-confirm">
                              <span>¿Eliminar?</span>
                              <button type="button" className="btn btn-secondary adm-btn-danger" onClick={() => eliminar(m)} disabled={borrando === m.id}>
                                {borrando === m.id ? '…' : 'Sí, borrar'}
                              </button>
                              <button type="button" className="btn btn-secondary" onClick={() => setConfirmando(null)}>
                                No
                              </button>
                            </span>
                          ) : (
                            <button type="button" className="btn btn-secondary adm-btn-danger" onClick={() => setConfirmando(m.id)}>
                              🗑️ Eliminar
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="adm-pager">
                <button type="button" className="btn btn-secondary" onClick={() => setPagina((p) => Math.max(1, p - 1))} disabled={paginaActual <= 1}>
                  ← Anterior
                </button>
                <span>Página {paginaActual} de {totalPaginas}</span>
                <button type="button" className="btn btn-secondary" onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))} disabled={paginaActual >= totalPaginas}>
                  Siguiente →
                </button>
              </div>
            </section>
          )}

          {tab === 'aliados' && (
            <section aria-label="Aliados y cupones">
              <article className="adm-card">
                <h3 className="adm-card__title">Solicitudes ({kpis.pendientes} pendientes)</h3>
                {solicitudes.length === 0 ? (
                  <p className="adm-empty">No hay solicitudes todavía.</p>
                ) : (
                  <ul className="adm-list">
                    {solicitudes.map((s) => {
                      const estado = s.estado || 'pendiente'
                      return (
                        <li key={s.id} className={`adm-item adm-item--${estado}`}>
                          <div className="adm-item__main">
                            <strong>{s.nombre}</strong>
                            <span className="adm-muted">{s.rubro} · {s.ciudad} · {s.contacto}</span>
                            {s.beneficio ? <span className="adm-muted">🎁 {s.beneficio}</span> : null}
                          </div>
                          <span className={`adm-badge adm-badge--${estado}`}>{estado}</span>
                          {estado === 'pendiente' ? (
                            <div className="adm-item__actions">
                              <button
                                type="button"
                                className="btn btn-primary"
                                onClick={() => resolver(s, 'aprobado')}
                                disabled={procesando === s.id}
                              >
                                {procesando === s.id ? '…' : '✅ Aprobar y publicar cupón'}
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary adm-btn-danger"
                                onClick={() => resolver(s, 'rechazado')}
                                disabled={procesando === s.id}
                              >
                                🚫 Rechazar
                              </button>
                            </div>
                          ) : null}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </article>

              <article className="adm-card">
                <h3 className="adm-card__title">Cupones publicados ({beneficios.length})</h3>
                {beneficios.length === 0 ? (
                  <p className="adm-empty">Todavía no hay cupones.</p>
                ) : (
                  <ul className="adm-list">
                    {beneficios.map((b) => (
                      <li key={b.id} className="adm-item">
                        <div className="adm-item__main">
                          <strong>{b.nombre}</strong>
                          <span className="adm-muted">{b.rubro}{b.ciudad ? ` · ${b.ciudad}` : ''}</span>
                          <span className="adm-muted">{b.titulo_promo} · <code>{b.codigo_cupon}</code></span>
                        </div>
                        <span className={`adm-badge ${b.activo ? 'adm-badge--aprobado' : 'adm-badge--rechazado'}`}>
                          {b.activo ? 'activo' : 'pausado'}
                        </span>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => alternarBeneficio(b)}
                          disabled={procesando === b.id}
                        >
                          {b.activo ? '⏸️ Pausar' : '▶️ Activar'}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </article>

              <article className="adm-card">
                <h3 className="adm-card__title">Crear cupón manualmente</h3>
                <form className="adm-form" onSubmit={crear}>
                  <label>
                    <span>Aliado</span>
                    <input
                      className="input"
                      value={nuevoBeneficio.nombre}
                      onChange={(e) => setNuevoBeneficio((p) => ({ ...p, nombre: e.target.value }))}
                      placeholder="Ej: Veterinaria Patitas Felices"
                    />
                  </label>
                  <label>
                    <span>Rubro</span>
                    <select
                      className="select"
                      value={nuevoBeneficio.rubro}
                      onChange={(e) => setNuevoBeneficio((p) => ({ ...p, rubro: e.target.value }))}
                    >
                      {['veterinaria', 'peluqueria', 'paseador', 'pet shop', 'alimento', 'otro'].map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>Ciudad</span>
                    <input
                      className="input"
                      value={nuevoBeneficio.ciudad}
                      onChange={(e) => setNuevoBeneficio((p) => ({ ...p, ciudad: e.target.value }))}
                      placeholder="Ej: Alta Gracia"
                    />
                  </label>
                  <label>
                    <span>Promo</span>
                    <input
                      className="input"
                      value={nuevoBeneficio.titulo_promo}
                      onChange={(e) => setNuevoBeneficio((p) => ({ ...p, titulo_promo: e.target.value }))}
                      placeholder="Ej: 20% en el primer control"
                    />
                  </label>
                  <label>
                    <span>Código</span>
                    <input
                      className="input"
                      value={nuevoBeneficio.codigo_cupon}
                      onChange={(e) => setNuevoBeneficio((p) => ({ ...p, codigo_cupon: e.target.value }))}
                      placeholder="Ej: PATITAS20"
                    />
                  </label>
                  <button type="submit" className="btn btn-primary" disabled={creando}>
                    {creando ? '⏳ Publicando…' : '🎟️ Crear y publicar'}
                  </button>
                </form>
              </article>
            </section>
          )}

          {cargando ? <p className="adm-loading" role="status">Cargando datos del panel…</p> : null}
        </div>

        <footer className="adm-foot">
          <span>creado por <strong>@Jacinto.Cards</strong></span>
        </footer>
      </div>
    </div>,
    document.body
  )
}

export default SuperAdminPanel
