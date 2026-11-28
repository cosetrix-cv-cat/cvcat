import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  PARTNER_RUBROS,
  PARTNER_REQUIRED_FIELDS,
  PARTNER_STATUS,
  createPartnerRequest,
  savePartnerRequest,
  getRubroLabel
} from '../data/sponsors.js'
import { crearSolicitudAliado } from '../lib/supabaseClient.js'

// Portal: el modal debe vivir en <body> para que ningún contenedor
// con backdrop-filter o transform lo confine (position: fixed).
function Portal({ children }) {
  if (typeof document === 'undefined' || !document.body) return children
  return createPortal(children, document.body)
}

const CAMPOS_VACIOS = {
  nombre: '',
  rubro: '',
  ciudad: '',
  contacto: '',
  beneficio: ''
}

/**
 * Modal de postulación para profesionales y marcas del sector mascotas.
 * Cierra con Escape, con el botón ✕ y haciendo clic fuera.
 */
function PartnerRegisterModal({ open, onClose, onNotify }) {
  const [datos, setDatos] = useState(CAMPOS_VACIOS)
  const [enviada, setEnviada] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [envioNube, setEnvioNube] = useState(null) // 'guardando' | 'nube' | 'local'
  const dialogRef = useRef(null)
  const primerCampoRef = useRef(null)

  const notify = (msg, type = 'info') => {
    if (typeof onNotify === 'function') onNotify(msg, type)
  }

  const cerrar = () => {
    if (typeof onClose === 'function') onClose()
    // Se limpia al cerrar para que la próxima apertura arranque vacía
    setDatos(CAMPOS_VACIOS)
    setEnviada(null)
    setEnviando(false)
    setEnvioNube(null)
  }

  // Escape para cerrar + bloqueo del scroll de fondo
  useEffect(() => {
    if (!open) return

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        cerrar()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    const scrollPrevio = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    // Foco inicial en el primer campo (accesibilidad)
    const timer = setTimeout(() => {
      if (primerCampoRef.current) primerCampoRef.current.focus()
    }, 40)

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = scrollPrevio
      clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  if (!open) return null

  const actualizar = (campo, valor) => {
    setDatos(prev => ({ ...prev, [campo]: valor }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (enviando) return

    // Validación con toasts no bloqueantes (sin alert)
    const faltantes = PARTNER_REQUIRED_FIELDS
      .filter(({ key }) => String(datos[key] || '').trim() === '')
      .map(({ label }) => label)

    if (faltantes.length > 0) {
      notify(`Para postularte completa: ${faltantes.join(' · ')}`, 'warning', 6000)
      return
    }

    const solicitud = createPartnerRequest(datos)

    // 1) Respaldo local SIEMPRE (funciona sin red y sin tabla)
    savePartnerRequest(solicitud)

    setEnviada(solicitud)
    setEnvioNube('guardando')
    setEnviando(true)

    // 2) Intento en la nube (public.solicitudes_aliado)
    let resultado = { ok: false }
    try {
      resultado = await crearSolicitudAliado(solicitud)
    } catch {
      // El helper no lanza, pero por si acaso nunca rompemos el flujo
      resultado = { ok: false }
    }

    setEnviando(false)

    if (resultado && resultado.ok) {
      setEnvioNube('nube')
      notify('☁️ Postulación registrada. Queda pendiente de aprobación.', 'success', 5000)
    } else {
      setEnvioNube('local')
      notify('📱 Guardamos tu postulación en este dispositivo. La revisamos igual.', 'warning', 6000)
    }
  }

  return (
    <Portal>
      <div
        className="partner-modal-backdrop"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) cerrar()
        }}
      >
        <div
          className="partner-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="partner-modal-title"
          ref={dialogRef}
        >
          <button
            type="button"
            className="partner-modal__close"
            onClick={cerrar}
            aria-label="Cerrar registro de profesionales y marcas"
          >
            ✕
          </button>

          {enviada ? (
            /* ── Estado: postulación enviada ── */
            <div className="partner-success">
              <span className="partner-success__icon" aria-hidden="true">📬</span>
              <h2 id="partner-modal-title">¡Postulación recibida!</h2>
              <p className="partner-success__status">
                <span aria-hidden="true">⏳</span> {PARTNER_STATUS.PENDING}
              </p>

              <p
                className={`partner-success__sync partner-success__sync--${envioNube || 'guardando'}`}
                style={{
                  margin: '0 0 var(--spacing-md)',
                  padding: '8px 12px',
                  borderRadius: 'var(--radius-md)',
                  background: envioNube === 'nube' ? '#eef7ff' : envioNube === 'local' ? '#fff8e6' : 'var(--surface-3)',
                  border: `1px dashed ${envioNube === 'nube' ? '#5775d0' : envioNube === 'local' ? '#c08a2e' : 'var(--border-strong)'}`,
                  color: 'var(--text-2)',
                  fontSize: 'var(--font-size-xs)',
                  lineHeight: 1.45,
                  textAlign: 'center'
                }}
              >
                {envioNube === 'nube' && (
                  <><span aria-hidden="true">☁️</span> Registrada en la nube. Te escribimos a <strong>{enviada.contacto}</strong>.</>
                )}
                {envioNube === 'local' && (
                  <><span aria-hidden="true">📱</span> Guardada en este dispositivo. La revisamos igual.</>
                )}
                {(envioNube === 'guardando' || !envioNube) && (
                  <><span aria-hidden="true">⏳</span> Guardando la postulación…</>
                )}
              </p>

              <dl className="partner-success__summary">
                <div>
                  <dt>Nombre</dt>
                  <dd>{enviada.nombre}</dd>
                </div>
                <div>
                  <dt>Rubro</dt>
                  <dd>{getRubroLabel(enviada.rubro)}</dd>
                </div>
                <div>
                  <dt>Zona</dt>
                  <dd>{enviada.ciudad}</dd>
                </div>
                <div>
                  <dt>Contacto</dt>
                  <dd>{enviada.contacto}</dd>
                </div>
                {enviada.beneficio && (
                  <div>
                    <dt>Beneficio</dt>
                    <dd>{enviada.beneficio}</dd>
                  </div>
                )}
              </dl>

              <p className="partner-success__note">
                Revisamos cada postulación a mano. Cuando tu marca o consultorio sea aprobado,
                aparecerá en el espacio de aliados de PatitasCV (nunca antes: por ahora la
                publicidad está desactivada).
              </p>

              <button type="button" className="btn btn-primary" onClick={cerrar}>
                Cerrar
              </button>
            </div>
          ) : (
            /* ── Formulario ── */
            <>
              <header className="partner-modal__head">
                <h2 id="partner-modal-title">🤝 Sumá tu veterinaria o marca</h2>
                <p>
                  Si tenés una veterinaria, peluquería, pet shop, paseás o adiestrás mascotas,
                  o vendés alimento y snacks, podés postularte para aparecer en PatitasCV.
                </p>
              </header>

              <form className="partner-form" onSubmit={handleSubmit} noValidate>
                <div className="partner-field">
                  <label htmlFor="partner-nombre">
                    Nombre comercial o profesional <span className="req-mark" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="partner-nombre"
                    ref={primerCampoRef}
                    type="text"
                    className="input"
                    value={datos.nombre}
                    onChange={(e) => actualizar('nombre', e.target.value)}
                    placeholder="Ej: Veterinaria Patitas Felices"
                    aria-required="true"
                    autoComplete="organization"
                  />
                </div>

                <div className="partner-field">
                  <label htmlFor="partner-rubro">
                    Rubro <span className="req-mark" aria-hidden="true">*</span>
                  </label>
                  <select
                    id="partner-rubro"
                    className="select"
                    value={datos.rubro}
                    onChange={(e) => actualizar('rubro', e.target.value)}
                    aria-required="true"
                  >
                    <option value="">Elige un rubro…</option>
                    {PARTNER_RUBROS.map((rubro) => (
                      <option key={rubro.value} value={rubro.value}>
                        {rubro.emoji} {rubro.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="partner-field">
                  <label htmlFor="partner-ciudad">
                    Ciudad / zona <span className="req-mark" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="partner-ciudad"
                    type="text"
                    className="input"
                    value={datos.ciudad}
                    onChange={(e) => actualizar('ciudad', e.target.value)}
                    placeholder="Ej: CABA, Palermo"
                    aria-required="true"
                  />
                </div>

                <div className="partner-field">
                  <label htmlFor="partner-contacto">
                    Contacto o redes <span className="req-mark" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="partner-contacto"
                    type="text"
                    className="input"
                    value={datos.contacto}
                    onChange={(e) => actualizar('contacto', e.target.value)}
                    placeholder="Ej: @patitasfelices o hola@patitas.com"
                    aria-required="true"
                  />
                </div>

                <div className="partner-field partner-field--wide">
                  <label htmlFor="partner-beneficio">
                    Beneficio o promoción <span className="partner-optional">(opcional)</span>
                  </label>
                  <input
                    id="partner-beneficio"
                    type="text"
                    className="input"
                    value={datos.beneficio}
                    onChange={(e) => actualizar('beneficio', e.target.value)}
                    placeholder="Ej: 15% en el primer baño para usuarios de PatitasCV"
                  />
                </div>

                <p className="partner-form__legal">
                  Los campos con <span aria-hidden="true">*</span> son obligatorios. Tu postulación
                  queda <strong>pendiente de aprobación</strong>: no se publica nada hasta que la
                  revisemos.
                </p>

                <div className="partner-form__actions">
                  <button type="button" className="btn btn-secondary" onClick={cerrar}>
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={enviando}
                    aria-busy={enviando}
                  >
                    {enviando ? '⏳ Enviando…' : 'Enviar postulación'}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </Portal>
  )
}

export default PartnerRegisterModal
