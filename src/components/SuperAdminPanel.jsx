import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  fetchAdminOverview,
  deleteMascotaAdmin,
  resolverSolicitudAliado,
  toggleBeneficioAliado,
  crearBeneficioAliado,
  crearCobroPublicidad,
  marcarCobroPagado,
  actualizarEstadoCobro,
  PLANES_PAUTA,
  labelPlanPauta,
  registrarAuditAdmin,
  supabase,
  supabaseConfigurado
} from '../lib/supabaseClient.js'

// ============================================================
// CONSOLA SUPERADMIN · estética ejecutiva (SaaS)
// Independiente del Claymorphism de la web pública.
// Solo se monta si public.app_admins confirma el user_id (RLS).
// ============================================================

const PLANES = PLANES_PAUTA.map((p) => p.id)
const ESTADOS = [
  { id: 'todos', label: 'Todos' },
  { id: 'pendiente', label: 'Pendiente' },
  { id: 'pagado', label: 'Pagado' },
  { id: 'vencido', label: 'Vencido' },
  { id: 'bonificado', label: 'Bonificado' }
]
const EMOJI_ESPECIE = { gato: '🐱', perro: '🐶', ave: '🦜', huron: '🦦', lagarto: '🦎', otro: '🐾' }
const POR_PAGINA = 10

const txt = (o, ...claves) => {
  for (const k of claves) {
    const v = o?.[k]
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim()
  }
  return ''
}
const norm = (v) => String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
const ciudadDe = (m) => txt(m?.datos || {}, 'ubicacion', 'ciudad') || 'Sin ciudad'
const dniCompleto = (m) => Boolean(txt(m?.datos || {}, 'fechaNacimiento', 'fecha_nacimiento')) && Boolean(txt(m?.datos || {}, 'registro', 'nroRegistro'))
const esGift = (m) => Boolean(m?.datos?.giftMode || m?.datos?.gift)
const esFamilia = (m) => Boolean(m?.datos?.familyMode || m?.datos?.family)

const money = (n, moneda = 'ARS') => {
  const valor = Number(n) || 0
  const fmt = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(valor)
  return `${moneda === 'ARS' ? '$' : moneda + ' '}${fmt}`
}
const fecha = (iso) => {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: '2-digit' })
}
const mismoMes = (iso) => {
  if (!iso) return false
  const d = new Date(iso)
  const hoy = new Date()
  return d.getFullYear() === hoy.getFullYear() && d.getMonth() === hoy.getMonth()
}
const vencido = (c) => {
  if (!c?.fecha_vencimiento || c.estado_pago === 'pagado' || c.estado_pago === 'bonificado') return false
  return new Date(c.fecha_vencimiento) < new Date()
}

// Exporta una matriz a CSV y dispara la descarga (sin librerías)
function exportarCSV(nombre, filas) {
  try {
    const contenido = filas.map((f) => f.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n')
    const blob = new Blob(['\uFEFF' + contenido], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = nombre
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
    return true
  } catch {
    return false
  }
}

function Kpi({ label, valor, detalle, tono }) {
  return (
    <div className={`adm-kpi${tono ? ` adm-kpi--${tono}` : ''}`}>
      <p className="adm-kpi__label">{label}</p>
      <strong className="adm-kpi__value">{valor}</strong>
      {detalle ? <p className="adm-kpi__hint">{detalle}</p> : null}
    </div>
  )
}

function SuperAdminPanel({ open, onClose, onNotify, user, modo = 'modal' }) {
  const esPagina = modo === 'pagina'
  const notifySafe = (msg, type = 'info') => {
    if (typeof onNotify === 'function') onNotify(msg, type)
    else console.info(msg)
  }

  const [tab, setTab] = useState('resumen')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mascotas, setMascotas] = useState([])
  const [solicitudes, setSolicitudes] = useState([])
  const [beneficios, setBeneficios] = useState([])
  const [cobros, setCobros] = useState([])
  const [auditLogs, setAuditLogs] = useState([])
  const [filtroAudit, setFiltroAudit] = useState('')
  // Moderación con motivo inline: { tipo: 'mascota'|'solicitud', id, valor }
  const [motivoForm, setMotivoForm] = useState(null)

  // Tema de la consola (persistido): 'dark' | 'light'
  const [admTheme, setAdmTheme] = useState(() => {
    try {
      const guardado = typeof localStorage !== 'undefined' ? localStorage.getItem('patitascv_admin_theme') : null
      return guardado === 'light' ? 'light' : 'dark'
    } catch {
      return 'dark'
    }
  })

  // Soporte técnico
  const [salud, setSalud] = useState(null)
  const [verificandoSalud, setVerificandoSalud] = useState(false)
  const [incidencia, setIncidencia] = useState({ detalle: '', motivo: '' })
  const [grabandoIncidencia, setGrabandoIncidencia] = useState(false)

  // Cobros
  const [filtroCobro, setFiltroCobro] = useState('todos')
  const [procesando, setProcesando] = useState('')
  const [nuevoCobro, setNuevoCobro] = useState({
    comercio_nombre: '', ciudad: '', plan_pauta: PLANES_PAUTA[0].id, monto: '', moneda: 'ARS', fecha_vencimiento: '', metodo_pago: '', periodo_label: ''
  })
  const [creandoCobro, setCreandoCobro] = useState(false)

  // Mascotas
  const [busqueda, setBusqueda] = useState('')
  const [fEspecie, setFEspecie] = useState('todas')
  const [fCiudad, setFCiudad] = useState('todas')
  const [pagina, setPagina] = useState(1)
  const [confirmando, setConfirmando] = useState(null)
  const [borrando, setBorrando] = useState('')

  // Beneficios
  const [nuevoBeneficio, setNuevoBeneficio] = useState({
    nombre: '', rubro: 'veterinaria', ciudad: '', titulo_promo: '', codigo_cupon: ''
  })
  const [creandoBeneficio, setCreandoBeneficio] = useState(false)

  const cargar = async () => {
    setCargando(true)
    setError('')
    const datos = await fetchAdminOverview()
    setMascotas(datos.mascotas || [])
    setSolicitudes(datos.solicitudes || [])
    setBeneficios(datos.beneficios || [])
    setCobros(datos.cobros || [])
    setAuditLogs(datos.auditLogs || [])
    if (datos.error) {
      setError(datos.error)
      notifySafe('No se pudieron cargar todos los datos: ' + datos.error, 'warning')
    }
    setCargando(false)
  }

  useEffect(() => { if (open) cargar() /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [open])

  // Persistimos el tema elegido para la consola
  useEffect(() => {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem('patitascv_admin_theme', admTheme)
    } catch { /* modo privado: seguimos igual */ }
  }, [admTheme])

  // Escape cierra (primero cancela confirmación inline) y bloquea scroll de fondo
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key !== 'Escape' && e.key !== 'Esc') return
      e.stopPropagation()
      if (motivoForm) { setMotivoForm(null); return }
      if (confirmando) { setConfirmando(null); return }
      onClose()
    }
    document.addEventListener('keydown', onKey)
    const previo = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previo
    }
  }, [open, confirmando, onClose])

  // ── Métricas ───────────────────────────────────────────────
  const kpis = useMemo(() => {
    const total = mascotas.length
    const usuarios = new Set(mascotas.map((m) => m.user_id).filter(Boolean))
    const ahora = Date.now()
    const dia = 86400000
    let dni = 0, gift = 0, familia = 0, ult24 = 0, ult7 = 0
    const porEspecie = {}
    const porCiudad = {}

    mascotas.forEach((m) => {
      const esp = txt(m, 'especie') || 'otro'
      porEspecie[esp] = (porEspecie[esp] || 0) + 1
      const c = ciudadDe(m)
      porCiudad[c] = (porCiudad[c] || 0) + 1
      if (dniCompleto(m)) dni += 1
      if (esGift(m)) gift += 1
      if (esFamilia(m)) familia += 1
      const ts = new Date(m.actualizado_en || m.creado_en || 0).getTime()
      if (ts) {
        if (ahora - ts < dia) ult24 += 1
        if (ahora - ts < 7 * dia) ult7 += 1
      }
    })

    // Caja SEPARADA por moneda: nunca se suma ARS con USD
    const cajaVacia = () => ({ cobradoMes: 0, pendiente: 0, vencido: 0, mrr: 0, ticket: 0, cantidad: 0, pagados: [] })
    const caja = { ARS: cajaVacia(), USD: cajaVacia() }
    const porVencer7 = []

    cobros.forEach((c) => {
      const monto = Number(c.monto) || 0
      const moneda = String(c.moneda || 'ARS').toUpperCase() === 'USD' ? 'USD' : 'ARS'
      const bolsa = caja[moneda]
      const estado = c.estado_pago || 'pendiente'
      bolsa.cantidad += 1

      if (estado === 'pagado') {
        if (mismoMes(c.fecha_pago || c.fecha_vencimiento || c.creado_en)) {
          bolsa.cobradoMes += monto
          bolsa.pagados.push(monto)
        }
        bolsa.mrr += monto
      } else if (estado === 'pendiente') {
        if (vencido(c)) bolsa.vencido += monto
        else bolsa.pendiente += monto
      } else if (estado === 'vencido') {
        bolsa.vencido += monto
      }

      // Por vencer en los próximos 7 días (para Prioridades de hoy)
      if (estado === 'pendiente' && c.fecha_vencimiento) {
        const dias = Math.ceil((new Date(c.fecha_vencimiento).getTime() - ahora) / dia)
        if (dias >= 0 && dias <= 7) {
          porVencer7.push({ ...c, dias })
        }
      }
    })

    Object.keys(caja).forEach((m) => {
      const b = caja[m]
      b.ticket = b.pagados.length ? b.pagados.reduce((x, y) => x + y, 0) / b.pagados.length : 0
      delete b.pagados
    })

    const conFoto = mascotas.filter((m) => Boolean(txt(m?.datos || {}, 'photo') || txt(m?.datos || {}, 'photoPreview'))).length
    const conExtra = mascotas.filter((m) => esGift(m) || esFamilia(m)).length

    return {
      total, usuarios: usuarios.size,
      promedio: usuarios.size ? (total / usuarios.size).toFixed(1) : '0',
      dni, dniPct: total ? Math.round((dni / total) * 100) : 0,
      gift, familia, ult24, ult7,
      porEspecie: Object.entries(porEspecie).sort((a, b) => b[1] - a[1]),
      porCiudad: Object.entries(porCiudad).sort((a, b) => b[1] - a[1]).slice(0, 6),
      caja,
      porVencer7: porVencer7.sort((a, b) => a.dias - b.dias),
      embudo: [
        { id: 'mascotas', label: 'Mascotas creadas', valor: total, emoji: '🐾' },
        { id: 'foto', label: 'Con foto', valor: conFoto, emoji: '📸' },
        { id: 'dni', label: 'Con DNI completo', valor: dni, emoji: '🪪' },
        { id: 'extra', label: 'Con regalo o familia', valor: conExtra, emoji: '🎁' }
      ],
      activos: beneficios.filter((b) => b.activo).length,
      pendientesSolicitud: solicitudes.filter((s) => (s.estado || 'pendiente') === 'pendiente').length
    }
  }, [mascotas, beneficios, solicitudes, cobros])

  const cobrosFiltrados = useMemo(() => {
    if (filtroCobro === 'todos') return cobros
    return cobros.filter((c) => {
      const estado = vencido(c) ? 'vencido' : (c.estado_pago || 'pendiente')
      return estado === filtroCobro
    })
  }, [cobros, filtroCobro])

  const ciudades = useMemo(() => {
    const set = new Map()
    mascotas.forEach((m) => {
      const c = ciudadDe(m)
      if (c && c !== 'Sin ciudad') set.set(norm(c), c)
    })
    return Array.from(set.values()).sort((a, b) => a.localeCompare(b, 'es'))
  }, [mascotas])

  const filtradas = useMemo(() => {
    const q = norm(busqueda)
    return mascotas.filter((m) => {
      if (fEspecie !== 'todas' && (txt(m, 'especie') || 'otro') !== fEspecie) return false
      if (fCiudad !== 'todas' && norm(ciudadDe(m)) !== norm(fCiudad)) return false
      if (!q) return true
      const texto = [m.nombre, txt(m, 'especie'), ciudadDe(m), m.user_id].filter(Boolean).join(' ')
      return norm(texto).includes(q)
    })
  }, [mascotas, busqueda, fEspecie, fCiudad])

  const auditFiltrados = useMemo(() => {
    const q = norm(filtroAudit)
    if (!q) return auditLogs
    return auditLogs.filter((a) => norm([a.accion, a.entidad, a.detalle, a.motivo, a.admin_id].filter(Boolean).join(' ')).includes(q))
  }, [auditLogs, filtroAudit])

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA))
  const paginaActual = Math.min(pagina, totalPaginas)
  const visibles = filtradas.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA)

  // ── Acciones ───────────────────────────────────────────────
  const exportarResumen = () => {
    const filas = [
      ['Métrica', 'Valor'],
      ['Mascotas totales', kpis.total],
      ['Dueños únicos', kpis.usuarios],
      ['Promedio mascotas/usuario', kpis.promedio],
      ['% DNI completo', `${kpis.dniPct}%`],
      ['Modo Regalo', kpis.gift],
      ['Modo Familia', kpis.familia],
      ['Nuevas últimas 24h', kpis.ult24],
      ['Nuevas últimos 7d', kpis.ult7],
      [],
      ['Caja ARS', ''],
      ['Cobrado del mes (ARS)', kpis.caja.ARS.cobradoMes],
      ['Pendiente (ARS)', kpis.caja.ARS.pendiente],
      ['Vencido (ARS)', kpis.caja.ARS.vencido],
      ['Ticket promedio (ARS)', Math.round(kpis.caja.ARS.ticket)],
      ['MRR estimado (ARS)', kpis.caja.ARS.mrr],
      [],
      ['Caja USD', ''],
      ['Cobrado del mes (USD)', kpis.caja.USD.cobradoMes],
      ['Pendiente (USD)', kpis.caja.USD.pendiente],
      ['Vencido (USD)', kpis.caja.USD.vencido],
      ['Ticket promedio (USD)', Math.round(kpis.caja.USD.ticket)],
      ['MRR estimado (USD)', kpis.caja.USD.mrr],
      [],
      ['Embudo', 'Mascotas'],
      ...kpis.embudo.map((p) => [p.label, p.valor]),
      [],
      ['Especie', 'Mascotas'],
      ...kpis.porEspecie,
      [],
      ['Ciudad', 'Mascotas'],
      ...kpis.porCiudad
    ]
    const ok = exportarCSV(`patitascv_resumen_${new Date().toISOString().slice(0, 10)}.csv`, filas)
    notifySafe(ok ? '📥 Resumen exportado.' : '⚠️ No se pudo exportar.', ok ? 'success' : 'warning')
  }

  const exportarCaja = () => {
    const filas = [
      ['Comercio', 'Ciudad', 'Plan', 'Monto', 'Moneda', 'Estado', 'Método', 'Período', 'Vence', 'Pagado en', 'Referencia'],
      ...cobrosFiltrados.map((c) => [
        c.comercio_nombre, c.ciudad || '', labelPlanPauta(c.plan_pauta), c.monto, c.moneda,
        vencido(c) ? 'vencido' : (c.estado_pago || 'pendiente'),
        c.metodo_pago || '', c.periodo_label || '', c.fecha_vencimiento || '', c.fecha_pago || '', c.referencia_pago || ''
      ])
    ]
    const ok = exportarCSV(`patitascv_caja_${new Date().toISOString().slice(0, 10)}.csv`, filas)
    notifySafe(ok ? '📥 Caja exportada.' : '⚠️ No se pudo exportar.', ok ? 'success' : 'warning')
  }

  // ── Soporte técnico ─────────────────────────────────────────────
  const TABLAS_SALUD = ['app_admins', 'mascotas', 'cobros_publicidad', 'solicitudes_aliado', 'beneficios_aliado', 'admin_audit_log']

  const verificarSalud = async () => {
    setVerificandoSalud(true)
    const inicio = Date.now()
    const tablas = {}

    for (const tabla of TABLAS_SALUD) {
      try {
        const { count, error } = await supabase.from(tabla).select('id', { count: 'exact', head: true })
        tablas[tabla] = error
          ? { ok: false, detalle: error.message || 'sin lectura' }
          : { ok: true, detalle: `${count ?? 0} filas` }
      } catch (err) {
        tablas[tabla] = { ok: false, detalle: err?.message || 'error de red' }
      }
    }

    let sw = { soportado: false, registrado: false, activo: false, alcance: '' }
    try {
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        sw.soportado = true
        const reg = await navigator.serviceWorker.getRegistration()
        sw.registrado = Boolean(reg)
        sw.activo = Boolean(reg?.active)
        sw.alcance = reg?.scope || ''
      }
    } catch { /* sin SW: seguimos */ }

    setSalud({
      ts: new Date().toISOString(),
      online: typeof navigator !== 'undefined' ? navigator.onLine : true,
      supabase: Boolean(supabaseConfigurado),
      latenciaMs: Date.now() - inicio,
      tablas,
      sw,
      ua: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      idioma: typeof navigator !== 'undefined' ? navigator.language : '',
      pantalla: typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : '',
      cacheNames: (typeof caches !== 'undefined' && caches.keys) ? await caches.keys().catch(() => []) : []
    })
    setVerificandoSalud(false)
  }

  useEffect(() => {
    if (tab === 'soporte' && !salud && !verificandoSalud) verificarSalud()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab])

  const limpiarCacheSW = async () => {
    try {
      if (typeof caches !== 'undefined' && caches.keys) {
        const nombres = await caches.keys()
        await Promise.all(nombres.map((n) => caches.delete(n)))
      }
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration()
        if (reg) await reg.update()
      }
      notifySafe('🧹 Caché limpiada y Service Worker actualizado.', 'success')
      await verificarSalud()
      await cargar()
    } catch (err) {
      notifySafe('No se pudo limpiar la caché: ' + (err?.message || 'error'), 'error')
    }
  }

  const reporteTecnico = () => {
    const lineas = [
      'PatitasCV · reporte técnico de la consola admin',
      `fecha: ${salud?.ts || new Date().toISOString()}`,
      `conexión: ${salud?.online ? 'online' : 'offline'}`,
      `supabase configurado: ${salud?.supabase ? 'sí' : 'no'}`,
      `latencia de verificación: ${salud?.latenciaMs ?? '—'} ms`,
      `service worker: ${salud?.sw?.soportado ? (salud.sw.registrado ? 'registrado' : 'soportado sin registro') : 'no soportado'}`,
      `cachés: ${(salud?.cacheNames || []).join(', ') || 'ninguna'}`,
      `pantalla: ${salud?.pantalla || '—'} · idioma: ${salud?.idioma || '—'}`,
      `user-agent: ${salud?.ua || '—'}`,
      '',
      'Tablas:',
      ...Object.entries(salud?.tablas || {}).map(([t, v]) => `- ${t}: ${v.ok ? 'OK' : 'ERROR'} (${v.detalle})`)
    ]
    return lineas.join('\n')
  }

  const copiarReporte = async () => {
    const texto = reporteTecnico()
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(texto)
        notifySafe('📋 Reporte técnico copiado (sin credenciales).', 'success')
        return
      }
      throw new Error('sin portapapeles')
    } catch {
      notifySafe('No se pudo copiar el reporte. Probá desde un navegador con portapapeles.', 'warning')
    }
  }

  const registrarIncidencia = async (evento) => {
    evento.preventDefault()
    if (!incidencia.detalle.trim()) {
      notifySafe('Describí brevemente la incidencia.', 'warning')
      return
    }
    setGrabandoIncidencia(true)
    const res = await registrarAuditAdmin({
      accion: 'soporte.incidencia',
      entidad: 'sistema',
      entidadId: null,
      detalle: incidencia.detalle.trim(),
      motivo: incidencia.motivo.trim()
    })
    setGrabandoIncidencia(false)
    if (!res.ok) {
      notifySafe('No se pudo registrar la incidencia: ' + (res.error || 'error'), 'error')
      return
    }
    setIncidencia({ detalle: '', motivo: '' })
    notifySafe('🛠️ Incidencia registrada en la auditoría.', 'success')
    cargar()
  }

  const exportarAuditoria = () => {
    const filas = [
      ['Fecha', 'Acción', 'Entidad', 'Entidad ID', 'Detalle', 'Motivo', 'Admin ID'],
      ...auditFiltrados.map((a) => [
        a.creado_en || '', a.accion || '', a.entidad || '', a.entidad_id || '',
        a.detalle || '', a.motivo || '', (a.admin_id || '').slice(0, 8)
      ])
    ]
    const ok = exportarCSV(`patitascv_auditoria_${new Date().toISOString().slice(0, 10)}.csv`, filas)
    notifySafe(ok ? '📥 Auditoría exportada.' : '⚠️ No se pudo exportar.', ok ? 'success' : 'warning')
  }

  const exportarMascotas = () => {
    const filas = [
      ['Nombre', 'Especie', 'Ciudad', 'Dueño (user_id)', 'DNI completo', 'Actualizado'],
      ...filtradas.map((m) => [m.nombre, txt(m, 'especie') || 'otro', ciudadDe(m), m.user_id || '', dniCompleto(m) ? 'sí' : 'no', m.actualizado_en || ''])
    ]
    const ok = exportarCSV(`patitascv_mascotas_${new Date().toISOString().slice(0, 10)}.csv`, filas)
    notifySafe(ok ? '📥 Mascotas exportadas.' : '⚠️ No se pudo exportar.', ok ? 'success' : 'warning')
  }

  const crearCobro = async (evento) => {
    evento.preventDefault()
    if (!nuevoCobro.comercio_nombre.trim()) {
      notifySafe('Indicá el comercio o aliado del cobro.', 'warning')
      return
    }
    setCreandoCobro(true)
    const res = await crearCobroPublicidad(nuevoCobro)
    setCreandoCobro(false)
    if (!res.ok) {
      notifySafe('No se pudo registrar el cobro: ' + (res.error || 'error'), 'error')
      return
    }
    setCobros((prev) => [res.data, ...prev])
    setNuevoCobro({ comercio_nombre: '', ciudad: '', plan_pauta: PLANES_PAUTA[0].id, monto: '', moneda: 'ARS', fecha_vencimiento: '', metodo_pago: '', periodo_label: '' })
    notifySafe('💳 Pauta registrada como pendiente.', 'success')
  }

  const pagarCobro = async (cobro) => {
    setProcesando(cobro.id)
    const res = await marcarCobroPagado(cobro.id, cobro.metodo_pago || 'transferencia', '')
    setProcesando('')
    if (!res.ok) {
      notifySafe('No se pudo marcar como pagado: ' + (res.error || 'error'), 'error')
      return
    }
    const ahora = new Date().toISOString()
    setCobros((prev) => prev.map((c) => (c.id === cobro.id ? { ...c, estado_pago: 'pagado', fecha_pago: ahora } : c)))
    notifySafe('✅ Cobro marcado como pagado.', 'success')
  }

  const marcarVencido = async (cobro) => {
    setProcesando(cobro.id)
    const res = await actualizarEstadoCobro(cobro.id, 'vencido')
    setProcesando('')
    if (!res.ok) {
      notifySafe('No se pudo marcar como vencido: ' + (res.error || 'error'), 'error')
      return
    }
    setCobros((prev) => prev.map((c) => (c.id === cobro.id ? { ...c, estado_pago: 'vencido' } : c)))
    notifySafe('⏰ Cobro marcado como vencido.', 'info')
  }

  const renovarMes = async (cobro) => {
    const base = cobro.fecha_vencimiento ? new Date(cobro.fecha_vencimiento) : new Date()
    base.setMonth(base.getMonth() + 1)
    const periodo = `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}`
    const res = await crearCobroPublicidad({
      aliado_id: cobro.aliado_id,
      comercio_nombre: cobro.comercio_nombre,
      ciudad: cobro.ciudad,
      plan_pauta: cobro.plan_pauta,
      monto: cobro.monto,
      moneda: cobro.moneda,
      metodo_pago: cobro.metodo_pago,
      periodo_label: periodo,
      fecha_vencimiento: base.toISOString().slice(0, 10)
    })
    if (!res.ok) {
      notifySafe('No se pudo renovar: ' + (res.error || 'error'), 'error')
      return
    }
    setCobros((prev) => [res.data, ...prev])
    notifySafe('🔄 Mes renovado: nueva pauta pendiente creada.', 'success')
  }

  const eliminarMascota = async (mascota, motivo = '') => {
    setBorrando(mascota.id)
    const res = await deleteMascotaAdmin(mascota.id, motivo)
    setBorrando('')
    setConfirmando(null)
    setMotivoForm(null)
    if (!res.ok) {
      notifySafe('No se pudo eliminar: ' + (res.error || 'error'), 'error')
      return
    }
    setMascotas((prev) => prev.filter((m) => m.id !== mascota.id))
    notifySafe(`🗑️ Eliminamos “${mascota.nombre || 'sin nombre'}”.`, 'success')
  }

  const resolverSolicitud = async (solicitud, estado, motivo = '') => {
    setProcesando(solicitud.id)
    const res = await resolverSolicitudAliado(solicitud, estado, { creado_por: user?.id, motivo })
    setProcesando('')
    setMotivoForm(null)
    if (!res.ok) {
      notifySafe('No se pudo resolver la solicitud: ' + (res.error || 'error'), 'error')
      return
    }
    setSolicitudes((prev) => prev.map((s) => (s.id === solicitud.id ? { ...s, estado } : s)))
    notifySafe(estado === 'aprobado' ? '✅ Aliado aprobado y cupón publicado.' : '🚫 Solicitud rechazada.', estado === 'aprobado' ? 'success' : 'info')
    if (estado === 'aprobado') cargar()
  }

  const alternarBeneficio = async (beneficio) => {
    setProcesando(beneficio.id)
    const res = await toggleBeneficioAliado(beneficio.id, !beneficio.activo)
    setProcesando('')
    if (!res.ok) {
      notifySafe('No se pudo cambiar el cupón: ' + (res.error || 'error'), 'error')
      return
    }
    setBeneficios((prev) => prev.map((b) => (b.id === beneficio.id ? { ...b, activo: !beneficio.activo } : b)))
    notifySafe(beneficio.activo ? '⏸️ Cupón pausado.' : '▶️ Cupón activo.', 'success')
  }

  const crearBeneficio = async (evento) => {
    evento.preventDefault()
    if (!nuevoBeneficio.nombre.trim() || !nuevoBeneficio.codigo_cupon.trim()) {
      notifySafe('Completá el aliado y el código de cupón.', 'warning')
      return
    }
    setCreandoBeneficio(true)
    const res = await crearBeneficioAliado(nuevoBeneficio)
    setCreandoBeneficio(false)
    if (!res.ok) {
      notifySafe('No se pudo crear el cupón: ' + (res.error || 'error'), 'error')
      return
    }
    setBeneficios((prev) => [res.data, ...prev])
    setNuevoBeneficio({ nombre: '', rubro: 'veterinaria', ciudad: '', titulo_promo: '', codigo_cupon: '' })
    notifySafe('🎟️ Cupón creado y publicado.', 'success')
  }

  if (!open && modo !== 'pagina') return null

  return createPortal(
    <div
      className={esPagina ? 'adm-page' : 'adm-overlay'}
      data-adm-theme={admTheme}
      role="dialog"
      aria-modal="true"
      aria-label="Consola superadmin"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="adm-panel">
        <header className="adm-head">
          <div>
            <p className="adm-kicker">Consola interna · acceso restringido</p>
            <h2 className="adm-title">Superadmin</h2>
            <p className="adm-sub">{user?.email || user?.id || 'sesión desconocida'}</p>
          </div>
          <div className="adm-head__actions">
            {esPagina ? (
              <button type="button" className="adm-btn adm-btn--primary" onClick={onClose}>← Volver a la app</button>
            ) : null}
            <button
              type="button"
              className="adm-btn adm-btn--ghost"
              onClick={() => setAdmTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-pressed={admTheme === 'light'}
              title={admTheme === 'dark' ? 'Cambiar a modo día' : 'Cambiar a modo noche'}
            >
              {admTheme === 'dark' ? '☀️ Modo Día' : '🌙 Modo Noche'}
            </button>
            <button type="button" className="adm-btn adm-btn--ghost" onClick={exportarResumen}>⬇ CSV resumen</button>
            <button type="button" className="adm-btn adm-btn--ghost" onClick={cargar} disabled={cargando}>
              {cargando ? 'Cargando…' : '↻ Actualizar'}
            </button>
            <button type="button" className="adm-close" onClick={onClose} aria-label="Cerrar consola">✕</button>
          </div>
        </header>

        <nav className="adm-tabs" aria-label="Secciones">
          {[
            ['resumen', 'Resumen ejecutivo'],
            ['cobros', 'Cobros y publicidades'],
            ['aliados', 'Aliados y cupones'],
            ['mascotas', 'Perfiles y mascotas'],
            ['auditoria', 'Auditoría'],
            ['soporte', '🛠️ Soporte técnico']
          ].map(([id, label]) => (
            <button key={id} type="button" className={tab === id ? 'is-active' : ''} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </nav>

        <div className="adm-body">
          {error ? <p className="adm-alert">⚠️ {error}</p> : null}

          {/* ══ RESUMEN ══ */}
          {tab === 'resumen' && (
            <section aria-label="Resumen ejecutivo">
              <h3 className="adm-sect">Caja · pesos (ARS)</h3>
              <div className="adm-kpis adm-kpis--moneda">
                <Kpi label="Cobrado del mes · ARS" valor={money(kpis.caja.ARS.cobradoMes, 'ARS')} tono="ok" detalle={`${kpis.caja.ARS.cantidad} pautas · pagadas`} />
                <Kpi label="Pendiente · ARS" valor={money(kpis.caja.ARS.pendiente, 'ARS')} detalle="aún en plazo" />
                <Kpi label="Vencido · ARS" valor={money(kpis.caja.ARS.vencido, 'ARS')} tono="bad" detalle="requiere gestión" />
                <Kpi label="Ticket promedio · ARS" valor={money(Math.round(kpis.caja.ARS.ticket), 'ARS')} detalle="por pauta pagada" />
                <Kpi label="MRR estimado · ARS" valor={money(kpis.caja.ARS.mrr, 'ARS')} detalle="mensual recurrente" />
              </div>

              <h3 className="adm-sect">Caja · dólares (USD)</h3>
              <div className="adm-kpis adm-kpis--moneda">
                <Kpi label="Cobrado del mes · USD" valor={money(kpis.caja.USD.cobradoMes, 'USD')} tono="ok" detalle={`${kpis.caja.USD.cantidad} pautas · pagadas`} />
                <Kpi label="Pendiente · USD" valor={money(kpis.caja.USD.pendiente, 'USD')} detalle="aún en plazo" />
                <Kpi label="Vencido · USD" valor={money(kpis.caja.USD.vencido, 'USD')} tono="bad" detalle="requiere gestión" />
                <Kpi label="Ticket promedio · USD" valor={money(Math.round(kpis.caja.USD.ticket), 'USD')} detalle="por pauta pagada" />
                <Kpi label="MRR estimado · USD" valor={money(kpis.caja.USD.mrr, 'USD')} detalle="mensual recurrente" />
              </div>

              <h3 className="adm-sect">Prioridades de hoy</h3>
              <div className="adm-prio">
                <div className="adm-prio__item">
                  <span className="adm-prio__n">{kpis.pendientesSolicitud}</span>
                  <span className="adm-prio__label">solicitudes de aliado pendientes</span>
                  <button type="button" className="adm-btn adm-btn--mini" onClick={() => setTab('aliados')}>Ver bandeja</button>
                </div>
                <div className={`adm-prio__item${kpis.caja.ARS.vencido + kpis.caja.USD.vencido > 0 ? ' adm-prio__item--bad' : ''}`}>
                  <span className="adm-prio__n">{cobros.filter((c) => vencido(c) || c.estado_pago === 'vencido').length}</span>
                  <span className="adm-prio__label">cobros vencidos ({money(kpis.caja.ARS.vencido, 'ARS')} + {money(kpis.caja.USD.vencido, 'USD')})</span>
                  <button type="button" className="adm-btn adm-btn--mini" onClick={() => { setTab('cobros'); setFiltroCobro('vencido') }}>Gestionar</button>
                </div>
                <div className="adm-prio__item">
                  <span className="adm-prio__n">{kpis.porVencer7.length}</span>
                  <span className="adm-prio__label">cobros que vencen en 7 días</span>
                  <button type="button" className="adm-btn adm-btn--mini" onClick={() => { setTab('cobros'); setFiltroCobro('pendiente') }}>Ver pendientes</button>
                </div>
                <div className="adm-prio__item">
                  <span className="adm-prio__n">{kpis.ult24}</span>
                  <span className="adm-prio__label">mascotas nuevas en 24 h</span>
                  <button type="button" className="adm-btn adm-btn--mini" onClick={() => setTab('mascotas')}>Revisar</button>
                </div>
              </div>

              {kpis.porVencer7.length > 0 ? (
                <ul className="adm-list adm-list--tight">
                  {kpis.porVencer7.slice(0, 5).map((c) => (
                    <li key={c.id} className="adm-item">
                      <div className="adm-item__main">
                        <strong>{c.comercio_nombre}</strong>
                        <span className="adm-muted">{labelPlanPauta(c.plan_pauta)} · {money(c.monto, c.moneda)}</span>
                      </div>
                      <span className={`adm-badge adm-badge--${c.dias <= 2 ? 'vencido' : 'pendiente'}`}>
                        {c.dias === 0 ? 'vence hoy' : `en ${c.dias} d`}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}

              <h3 className="adm-sect">Embudo de producto</h3>
              <div className="adm-card">
                <ul className="adm-bars">
                  {kpis.embudo.map((paso) => (
                    <li key={paso.id}>
                      <span className="adm-bars__label">{paso.emoji} {paso.label}</span>
                      <span className="adm-bars__track">
                        <span className="adm-bars__fill" style={{ width: `${kpis.total ? Math.round((paso.valor / kpis.total) * 100) : 0}%` }} />
                      </span>
                      <span className="adm-bars__value">{paso.valor} · {kpis.total ? Math.round((paso.valor / kpis.total) * 100) : 0}%</span>
                    </li>
                  ))}
                </ul>
              </div>

              <h3 className="adm-sect">Producto</h3>
              <div className="adm-kpis">
                <Kpi label="Mascotas" valor={kpis.total} detalle={`${kpis.ult24} en 24 h · ${kpis.ult7} en 7 d`} />
                <Kpi label="Dueños únicos" valor={kpis.usuarios} detalle={`${kpis.promedio} mascotas/usuario`} />
                <Kpi label="DNI completo" valor={`${kpis.dniPct}%`} detalle={`${kpis.dni} credenciales`} />
                <Kpi label="Modo Regalo" valor={kpis.gift} detalle="credenciales regaladas" />
                <Kpi label="Modo Familia" valor={kpis.familia} detalle="duplas publicadas" />
                <Kpi label="Cupones activos" valor={kpis.activos} detalle={`${kpis.pendientesSolicitud} solicitudes pendientes`} />
              </div>

              <div className="adm-cols">
                <div className="adm-card">
                  <h4 className="adm-card__title">Distribución por especie</h4>
                  {kpis.porEspecie.length === 0 ? <p className="adm-empty">Sin datos.</p> : (
                    <ul className="adm-bars">
                      {kpis.porEspecie.map(([esp, n]) => (
                        <li key={esp}>
                          <span className="adm-bars__label">{EMOJI_ESPECIE[esp] || '🐾'} {esp}</span>
                          <span className="adm-bars__track"><span className="adm-bars__fill" style={{ width: `${kpis.total ? Math.round((n / kpis.total) * 100) : 0}%` }} /></span>
                          <span className="adm-bars__value">{n}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="adm-card">
                  <h4 className="adm-card__title">Top ciudades</h4>
                  {kpis.porCiudad.length === 0 ? <p className="adm-empty">Sin datos.</p> : (
                    <ul className="adm-bars">
                      {kpis.porCiudad.map(([c, n]) => (
                        <li key={c}>
                          <span className="adm-bars__label">{c}</span>
                          <span className="adm-bars__track"><span className="adm-bars__fill" style={{ width: `${kpis.total ? Math.round((n / kpis.total) * 100) : 0}%` }} /></span>
                          <span className="adm-bars__value">{n}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* ══ COBROS ══ */}
          {tab === 'cobros' && (
            <section aria-label="Cobros y publicidades">
              <form className="adm-form" onSubmit={crearCobro}>
                <input className="adm-input" placeholder="Comercio o aliado" value={nuevoCobro.comercio_nombre}
                  list="adm-aliados" onChange={(e) => setNuevoCobro((p) => ({ ...p, comercio_nombre: e.target.value }))} aria-label="Comercio o aliado" />
                <datalist id="adm-aliados">
                  {beneficios.map((b) => <option key={b.id} value={b.nombre} />)}
                </datalist>
                <input className="adm-input" placeholder="Ciudad (Alta Gracia)" value={nuevoCobro.ciudad}
                  onChange={(e) => setNuevoCobro((p) => ({ ...p, ciudad: e.target.value }))} aria-label="Ciudad" />
                <select className="adm-input" value={nuevoCobro.plan_pauta} aria-label="Plan de pauta"
                  onChange={(e) => setNuevoCobro((p) => ({ ...p, plan_pauta: e.target.value }))}>
                  {PLANES_PAUTA.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                </select>
                <input className="adm-input" placeholder="Monto" inputMode="decimal" value={nuevoCobro.monto}
                  onChange={(e) => setNuevoCobro((p) => ({ ...p, monto: e.target.value }))} aria-label="Monto" />
                <select className="adm-input" value={nuevoCobro.moneda} aria-label="Moneda"
                  onChange={(e) => setNuevoCobro((p) => ({ ...p, moneda: e.target.value }))}>
                  <option value="ARS">ARS</option>
                  <option value="USD">USD</option>
                </select>
                <input className="adm-input" type="month" value={nuevoCobro.periodo_label} aria-label="Período facturado"
                  onChange={(e) => setNuevoCobro((p) => ({ ...p, periodo_label: e.target.value }))} />
                <input className="adm-input" type="date" value={nuevoCobro.fecha_vencimiento} aria-label="Fecha de vencimiento"
                  onChange={(e) => setNuevoCobro((p) => ({ ...p, fecha_vencimiento: e.target.value }))} />
                <input className="adm-input" placeholder="Método de pago" value={nuevoCobro.metodo_pago}
                  onChange={(e) => setNuevoCobro((p) => ({ ...p, metodo_pago: e.target.value }))} aria-label="Método de pago" />
                <button type="submit" className="adm-btn adm-btn--primary" disabled={creandoCobro}>
                  {creandoCobro ? 'Guardando…' : 'Registrar pauta'}
                </button>
              </form>

              <div className="adm-toolbar">
                <div className="adm-filters" role="group" aria-label="Filtrar cobros por estado">
                  {ESTADOS.map((e) => (
                    <button key={e.id} type="button" className={`adm-chip${filtroCobro === e.id ? ' is-active' : ''}`}
                      aria-pressed={filtroCobro === e.id} onClick={() => setFiltroCobro(e.id)}>
                      {e.label}
                    </button>
                  ))}
                </div>
                <button type="button" className="adm-btn adm-btn--ghost" onClick={exportarCaja}>⬇ CSV caja</button>
              </div>

              <div className="adm-tablewrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Comercio</th><th>Ciudad</th><th>Plan</th><th className="adm-num">Monto</th><th>Estado</th>
                      <th>Período</th><th>Vence</th><th>Pagado</th><th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cobrosFiltrados.length === 0 ? (
                      <tr><td colSpan={9} className="adm-empty">Sin cobros para este filtro.</td></tr>
                    ) : cobrosFiltrados.map((c) => {
                      const estado = vencido(c) ? 'vencido' : (c.estado_pago || 'pendiente')
                      return (
                        <tr key={c.id}>
                          <td><strong>{c.comercio_nombre}</strong></td>
                          <td>{c.ciudad || '—'}</td>
                          <td>{labelPlanPauta(c.plan_pauta)}</td>
                          <td className="adm-num">{money(c.monto, c.moneda)}</td>
                          <td><span className={`adm-badge adm-badge--${estado}`}>{estado}</span></td>
                          <td>{c.periodo_label || '—'}</td>
                          <td>{fecha(c.fecha_vencimiento)}</td>
                          <td>{fecha(c.fecha_pago)}</td>
                          <td>
                            <span className="adm-actions">
                              <button type="button" className="adm-btn adm-btn--mini" onClick={() => pagarCobro(c)} disabled={procesando === c.id || estado === 'pagado'}>
                                Marcar pagado
                              </button>
                              <button type="button" className="adm-btn adm-btn--mini adm-btn--danger" onClick={() => marcarVencido(c)} disabled={procesando === c.id || estado === 'vencido'}>
                                Marcar vencido
                              </button>
                              <button type="button" className="adm-btn adm-btn--mini" onClick={() => renovarMes(c)}>
                                Renovar mes
                              </button>
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ══ ALIADOS ══ */}
          {tab === 'aliados' && (
            <section aria-label="Aliados y cupones">
              <div className="adm-card">
                <h4 className="adm-card__title">Solicitudes ({kpis.pendientesSolicitud} pendientes)</h4>
                {solicitudes.length === 0 ? <p className="adm-empty">Sin solicitudes.</p> : (
                  <ul className="adm-list">
                    {solicitudes.map((s) => {
                      const estado = s.estado || 'pendiente'
                      return (
                        <li key={s.id} className="adm-item">
                          <div className="adm-item__main">
                            <strong>{s.nombre}</strong>
                            <span className="adm-muted">{s.rubro} · {s.ciudad} · {s.contacto}</span>
                            {s.beneficio ? <span className="adm-muted">🎁 {s.beneficio}</span> : null}
                          </div>
                          <span className={`adm-badge adm-badge--${estado}`}>{estado}</span>
                          {estado === 'pendiente' ? (
                            <span className="adm-actions">
                              <button type="button" className="adm-btn adm-btn--primary adm-btn--mini" onClick={() => resolverSolicitud(s, 'aprobado')} disabled={procesando === s.id}>
                                Aprobar y publicar
                              </button>
                              {motivoForm?.tipo === 'solicitud' && motivoForm.id === s.id ? (
                                <span className="adm-confirm adm-confirm--motivo">
                                  <input
                                    className="adm-input adm-input--mini"
                                    placeholder="Motivo del rechazo"
                                    value={motivoForm.valor}
                                    autoFocus
                                    aria-label="Motivo del rechazo"
                                    onChange={(e) => setMotivoForm((prev) => ({ ...prev, valor: e.target.value }))}
                                  />
                                  <button
                                    type="button"
                                    className="adm-btn adm-btn--mini adm-btn--danger"
                                    disabled={procesando === s.id}
                                    onClick={() => {
                                      if (!motivoForm.valor.trim()) { notifySafe('Indicá el motivo del rechazo.', 'warning'); return }
                                      resolverSolicitud(s, 'rechazado', motivoForm.valor.trim())
                                    }}
                                  >
                                    Confirmar rechazo
                                  </button>
                                  <button type="button" className="adm-btn adm-btn--mini" onClick={() => setMotivoForm(null)}>Cancelar</button>
                                </span>
                              ) : (
                                <button type="button" className="adm-btn adm-btn--mini adm-btn--danger" onClick={() => setMotivoForm({ tipo: 'solicitud', id: s.id, valor: '' })} disabled={procesando === s.id}>
                                  Rechazar
                                </button>
                              )}
                            </span>
                          ) : null}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>

              <div className="adm-card">
                <h4 className="adm-card__title">Cupones ({beneficios.length})</h4>
                {beneficios.length === 0 ? <p className="adm-empty">Sin cupones.</p> : (
                  <ul className="adm-list">
                    {beneficios.map((b) => (
                      <li key={b.id} className="adm-item">
                        <div className="adm-item__main">
                          <strong>{b.nombre}</strong>
                          <span className="adm-muted">{b.rubro}{b.ciudad ? ` · ${b.ciudad}` : ''}</span>
                          <span className="adm-muted">{b.titulo_promo} · <code>{b.codigo_cupon}</code></span>
                        </div>
                        <span className={`adm-badge adm-badge--${b.activo ? 'pagado' : 'vencido'}`}>{b.activo ? 'activo' : 'pausado'}</span>
                        <button type="button" className="adm-btn adm-btn--mini" onClick={() => alternarBeneficio(b)} disabled={procesando === b.id}>
                          {b.activo ? 'Pausar' : 'Activar'}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <form className="adm-card adm-form" onSubmit={crearBeneficio}>
                <h4 className="adm-card__title">Alta rápida de cupón</h4>
                <input className="adm-input" placeholder="Aliado" value={nuevoBeneficio.nombre}
                  onChange={(e) => setNuevoBeneficio((p) => ({ ...p, nombre: e.target.value }))} aria-label="Aliado del cupón" />
                <select className="adm-input" value={nuevoBeneficio.rubro} aria-label="Rubro"
                  onChange={(e) => setNuevoBeneficio((p) => ({ ...p, rubro: e.target.value }))}>
                  {['veterinaria', 'peluqueria', 'paseador', 'pet shop', 'alimento', 'otro'].map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
                <input className="adm-input" placeholder="Ciudad" value={nuevoBeneficio.ciudad}
                  onChange={(e) => setNuevoBeneficio((p) => ({ ...p, ciudad: e.target.value }))} aria-label="Ciudad" />
                <input className="adm-input" placeholder="Promo" value={nuevoBeneficio.titulo_promo}
                  onChange={(e) => setNuevoBeneficio((p) => ({ ...p, titulo_promo: e.target.value }))} aria-label="Promoción" />
                <input className="adm-input" placeholder="Código" value={nuevoBeneficio.codigo_cupon}
                  onChange={(e) => setNuevoBeneficio((p) => ({ ...p, codigo_cupon: e.target.value }))} aria-label="Código de cupón" />
                <button type="submit" className="adm-btn adm-btn--primary" disabled={creandoBeneficio}>
                  {creandoBeneficio ? 'Publicando…' : 'Crear cupón'}
                </button>
              </form>
            </section>
          )}

          {/* ══ MASCOTAS ══ */}
          {tab === 'mascotas' && (
            <section aria-label="Perfiles y mascotas">
              <div className="adm-toolbar">
                <input className="adm-input adm-input--grow" type="search" placeholder="Buscar nombre, ciudad o dueño…"
                  value={busqueda} onChange={(e) => { setBusqueda(e.target.value); setPagina(1) }} aria-label="Buscar mascotas" />
                <select className="adm-input" value={fEspecie} aria-label="Filtrar por especie"
                  onChange={(e) => { setFEspecie(e.target.value); setPagina(1) }}>
                  <option value="todas">Todas las especies</option>
                  {['gato', 'perro', 'ave', 'huron', 'lagarto', 'otro'].map((e) => <option key={e} value={e}>{EMOJI_ESPECIE[e]} {e}</option>)}
                </select>
                <select className="adm-input" value={fCiudad} aria-label="Filtrar por ciudad"
                  onChange={(e) => { setFCiudad(e.target.value); setPagina(1) }}>
                  <option value="todas">Todas las ciudades</option>
                  {ciudades.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <button type="button" className="adm-btn adm-btn--ghost" onClick={exportarMascotas}>⬇ CSV</button>
                <span className="adm-count">{filtradas.length} resultados</span>
              </div>

              <div className="adm-tablewrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Mascota</th><th>Especie</th><th>Ciudad</th><th>Dueño</th>
                      <th>DNI</th><th>Extras</th><th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibles.length === 0 ? (
                      <tr><td colSpan={7} className="adm-empty">Sin mascotas que coincidan.</td></tr>
                    ) : visibles.map((m) => (
                      <tr key={m.id}>
                        <td><strong>{txt(m, 'nombre') || 'Sin nombre'}</strong><span className="adm-muted">{txt(m?.datos || {}, 'alias')}</span></td>
                        <td>{EMOJI_ESPECIE[txt(m, 'especie')] || '🐾'} {txt(m, 'especie') || '—'}</td>
                        <td>{ciudadDe(m)}</td>
                        <td className="adm-mono">{String(m.user_id || '').slice(0, 8) || '—'}</td>
                        <td>{dniCompleto(m) ? '✅' : '—'}</td>
                        <td>{esGift(m) ? '🎁' : ''}{esFamilia(m) ? '💞' : ''}</td>
                        <td>
                          {motivoForm?.tipo === 'mascota' && motivoForm.id === m.id ? (
                            <span className="adm-confirm adm-confirm--motivo">
                              <input
                                className="adm-input adm-input--mini"
                                placeholder="Motivo (obligatorio)"
                                value={motivoForm.valor}
                                autoFocus
                                aria-label="Motivo de la eliminación"
                                onChange={(e) => setMotivoForm((prev) => ({ ...prev, valor: e.target.value }))}
                                onKeyDown={(e) => {
                                  if (e.key !== 'Enter') return
                                  e.preventDefault()
                                  if (!motivoForm.valor.trim()) { notifySafe('Escribí un motivo breve para eliminar.', 'warning'); return }
                                  eliminarMascota(m, motivoForm.valor.trim())
                                }}
                              />
                              <button
                                type="button"
                                className="adm-btn adm-btn--mini adm-btn--danger"
                                disabled={borrando === m.id}
                                onClick={() => {
                                  if (!motivoForm.valor.trim()) { notifySafe('Escribí un motivo breve para eliminar.', 'warning'); return }
                                  eliminarMascota(m, motivoForm.valor.trim())
                                }}
                              >
                                {borrando === m.id ? '…' : 'Eliminar'}
                              </button>
                              <button type="button" className="adm-btn adm-btn--mini" onClick={() => setMotivoForm(null)}>Cancelar</button>
                            </span>
                          ) : (
                            <button type="button" className="adm-btn adm-btn--mini adm-btn--danger" onClick={() => { setConfirmando(null); setMotivoForm({ tipo: 'mascota', id: m.id, valor: '' }) }}>
                              Eliminar
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="adm-pager">
                <button type="button" className="adm-btn adm-btn--ghost" onClick={() => setPagina((p) => Math.max(1, p - 1))} disabled={paginaActual <= 1}>← Anterior</button>
                <span>{paginaActual} / {totalPaginas}</span>
                <button type="button" className="adm-btn adm-btn--ghost" onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))} disabled={paginaActual >= totalPaginas}>Siguiente →</button>
              </div>
            </section>
          )}

          {/* ══ AUDITORÍA ══ */}
          {tab === 'auditoria' && (
            <section aria-label="Auditoría de acciones admin">
              <div className="adm-toolbar">
                <input
                  className="adm-input adm-input--grow"
                  type="search"
                  placeholder="Buscar acción, entidad, detalle o admin…"
                  value={filtroAudit}
                  onChange={(e) => setFiltroAudit(e.target.value)}
                  aria-label="Buscar en la auditoría"
                />
                <button type="button" className="adm-btn adm-btn--ghost" onClick={exportarAuditoria}>↓ CSV auditoría</button>
                <span className="adm-count">{auditFiltrados.length} registros</span>
              </div>

              <div className="adm-tablewrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Fecha</th><th>Acción</th><th>Entidad</th><th>Detalle / motivo</th><th>Admin</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditFiltrados.length === 0 ? (
                      <tr><td colSpan={5} className="adm-empty">
                        {auditLogs.length === 0
                          ? 'Sin registros. Si la tabla admin_audit_log todavía no existe en Supabase, creala con el SQL del informe.'
                          : 'Sin resultados para esa búsqueda.'}
                      </td></tr>
                    ) : auditFiltrados.map((a) => (
                      <tr key={a.id || `${a.accion}-${a.creado_en}-${a.entidad_id}`}>
                        <td className="adm-mono">{fecha(a.creado_en)}</td>
                        <td><span className="adm-badge adm-badge--audit">{a.accion || '—'}</span></td>
                        <td>{a.entidad || '—'}</td>
                        <td>
                          {a.detalle || '—'}
                          {a.motivo ? <span className="adm-muted">Motivo: {a.motivo}</span> : null}
                        </td>
                        <td className="adm-mono">{String(a.admin_id || '').slice(0, 8) || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ══ SOPORTE TÉCNICO ══ */}
          {tab === 'soporte' && (
            <section aria-label="Soporte técnico">
              <div className="adm-toolbar">
                <button type="button" className="adm-btn adm-btn--primary" onClick={verificarSalud} disabled={verificandoSalud}>
                  {verificandoSalud ? 'Verificando…' : '↻ Revisar salud técnica'}
                </button>
                <button type="button" className="adm-btn adm-btn--ghost" onClick={cargar} disabled={cargando}>
                  ⟳ Recargar datos del panel
                </button>
                <button type="button" className="adm-btn adm-btn--ghost" onClick={limpiarCacheSW}>
                  🧹 Limpiar caché y actualizar SW
                </button>
                <button type="button" className="adm-btn adm-btn--ghost" onClick={copiarReporte}>
                  📋 Copiar reporte técnico
                </button>
                <span className="adm-count">
                  {salud ? `última verificación ${new Date(salud.ts).toLocaleTimeString('es-AR')}` : 'sin verificar'}
                </span>
              </div>

              {!salud ? (
                <p className="adm-empty">Verificando el estado del sistema…</p>
              ) : (
                <>
                  <div className="adm-salud">
                    <div className={`adm-salud__item${salud.supabase ? ' is-ok' : ' is-bad'}`}>
                      <span className="adm-salud__dot" aria-hidden="true" />
                      <span className="adm-salud__label">Supabase</span>
                      <span className="adm-salud__value">{salud.supabase ? 'configurado' : 'sin configurar'}</span>
                    </div>
                    <div className={`adm-salud__item${salud.online ? ' is-ok' : ' is-bad'}`}>
                      <span className="adm-salud__dot" aria-hidden="true" />
                      <span className="adm-salud__label">Conexión</span>
                      <span className="adm-salud__value">{salud.online ? 'online' : 'offline'}</span>
                    </div>
                    <div className={`adm-salud__item${salud.sw.registrado ? ' is-ok' : ' is-warn'}`}>
                      <span className="adm-salud__dot" aria-hidden="true" />
                      <span className="adm-salud__label">Service Worker</span>
                      <span className="adm-salud__value">
                        {salud.sw.soportado ? (salud.sw.registrado ? (salud.sw.activo ? 'activo' : 'registrado') : 'sin registro') : 'no soportado'}
                      </span>
                    </div>
                    <div className="adm-salud__item is-neutral">
                      <span className="adm-salud__dot" aria-hidden="true" />
                      <span className="adm-salud__label">Verificación</span>
                      <span className="adm-salud__value">{salud.latenciaMs} ms</span>
                    </div>
                  </div>

                  <div className="adm-tablewrap">
                    <table className="adm-table">
                      <thead>
                        <tr><th>Tabla</th><th>Estado</th><th>Detalle</th></tr>
                      </thead>
                      <tbody>
                        {Object.entries(salud.tablas).map(([tabla, info]) => (
                          <tr key={tabla}>
                            <td className="adm-mono">{tabla}</td>
                            <td>
                              <span className={`adm-badge adm-badge--${info.ok ? 'pagado' : 'vencido'}`}>
                                {info.ok ? 'ok' : 'error'}
                              </span>
                            </td>
                            <td className="adm-muted">{info.detalle}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <p className="adm-muted">
                    Entorno: {salud.pantalla} · idioma {salud.idioma} · cachés: {(salud.cacheNames || []).length || 'ninguna'}
                  </p>
                </>
              )}

              <form className="adm-card adm-form" onSubmit={registrarIncidencia}>
                <h4 className="adm-card__title">Registrar incidencia o nota de soporte</h4>
                <input
                  className="adm-input"
                  placeholder="Detalle (qué pasó, dónde, cuándo)"
                  value={incidencia.detalle}
                  onChange={(e) => setIncidencia((p) => ({ ...p, detalle: e.target.value }))}
                  aria-label="Detalle de la incidencia"
                />
                <input
                  className="adm-input"
                  placeholder="Motivo / hipótesis (opcional)"
                  value={incidencia.motivo}
                  onChange={(e) => setIncidencia((p) => ({ ...p, motivo: e.target.value }))}
                  aria-label="Motivo de la incidencia"
                />
                <button type="submit" className="adm-btn adm-btn--primary" disabled={grabandoIncidencia}>
                  {grabandoIncidencia ? 'Guardando…' : 'Registrar en auditoría'}
                </button>
              </form>
            </section>
          )}

          {cargando ? <p className="adm-loading" role="status">Cargando datos…</p> : null}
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
