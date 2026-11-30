import { createClient } from '@supabase/supabase-js'

// Valores por defecto para permitir renderizado sin variables de entorno
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-key'

// Crear cliente Supabase (tolerante a variables faltantes)
export const supabase = createClient(
  supabaseUrl, 
  supabaseAnonKey,
  {
    // Configuración tolerante para desarrollo
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  }
)

// Flag para saber si estamos en modo demo/local
export const supabaseConfigurado = !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)

// ============================================================
// MODO PRUEBA: los IDs de prueba empiezan con "test-"
// Estos usuarios NO existen en auth.users, por lo que las operaciones
// que requieren RLS real (storage, insert en publicaciones) fallarían.
// Devolvemos mensajes claros en lugar de errores crípticos de Supabase.
// ============================================================
export const isTestUserId = (userId) => typeof userId === 'string' && userId.startsWith('test-')

// Helper para subir imagen con compresión básica
export async function uploadCatPhoto(file, userId) {
  if (!file || !userId) return { url: null, error: 'Archivo o usuario no válido' }

  if (isTestUserId(userId)) {
    return {
      url: null,
      error: 'Modo PRUEBA: la subida de fotos a la nube requiere una cuenta real. La vista previa local sigue funcionando.'
    }
  }
  
  // Compresión básica - reducir tamaño si es muy grande
  const maxSize = 5 * 1024 * 1024 // 5MB máximo
  let compressedFile = file
  
  if (file.size > maxSize) {
    try {
      // Crear versión comprimida usando canvas
      const img = new Image()
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Timeout al comprimir imagen'))
        }, 10000)
        
        img.onload = () => {
          clearTimeout(timeout)
          const ratio = maxSize / file.size
          const scale = Math.sqrt(ratio) * 0.8 // 80% del original
          canvas.width = Math.max(1, img.width * scale)
          canvas.height = Math.max(1, img.height * scale)
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
          
          canvas.toBlob((blob) => {
            if (blob) {
              compressedFile = new File([blob], file.name, { 
                type: 'image/jpeg', 
                lastModified: Date.now() 
              })
              resolve()
            } else {
              reject(new Error('Error al comprimir imagen: blob nulo'))
            }
          }, 'image/jpeg', 0.8)
        }
        img.onerror = () => {
          clearTimeout(timeout)
          reject(new Error('Error al cargar imagen para compresión'))
        }
        img.src = URL.createObjectURL(file)
      })
      
      // Limpiar URL del objeto
      URL.revokeObjectURL(img.src)
    } catch (compressionError) {
      console.warn('Compresión falló, usando archivo original:', compressionError.message)
      // Si falla la compresión, usar el archivo original
      compressedFile = file
    }
  }
  
  // Generar nombre único con nombre de archivo limpio (sin extensión duplicada)
  const fileExt = (compressedFile.name.split('.').pop() || 'jpg').toLowerCase()
  const nameWithoutExt = compressedFile.name.replace(/\.[^.]+$/, '') || 'photo'
  const cleanName = nameWithoutExt.replace(/[^a-zA-Z0-9._-]/g, '_').substring(0, 50)
  const fileName = `${userId}/${Date.now()}_${cleanName}.${fileExt}`
  
  const { data, error } = await supabase.storage
    .from('cat-photos')
    .upload(fileName, compressedFile, {
      cacheControl: '3600',
      upsert: false
    })
  
  if (error) {
    console.error('Error al subir foto a cat-photos:', error)
    // Mensaje de error más descriptivo
    let errorMsg = error.message
    if (error.statusCode === '403') {
      errorMsg = 'Sin permisos para subir. Verifica las políticas RLS del bucket cat-photos.'
    } else if (error.statusCode === '413') {
      errorMsg = 'El archivo es demasiado grande. Máximo 5MB.'
    } else if (error.message?.includes('duplicate')) {
      errorMsg = 'El archivo ya existe. Intenta con otro nombre.'
    }
    return { url: null, error: errorMsg }
  }
  
  // Obtener URL pública
  const { data: { publicUrl } } = supabase.storage
    .from('cat-photos')
    .getPublicUrl(fileName)
  
  return { url: publicUrl, error: null }
}

// Guardar CV en Supabase
export async function saveCV(userId, cvData, photoUrl = null) {
  if (!userId) {
    console.error('saveCV: userId no válido')
    return null
  }

  // Modo prueba: este usuario no existe en auth.users; el guardado real lo maneja App.jsx en localStorage
  if (isTestUserId(userId)) {
    console.warn('saveCV: usuario de PRUEBA detectado. El guardado real se hace en localStorage desde App.jsx.')
    return null
  }
  
  // Normalizar tipos de datos de forma segura
  const safeAge = cvData.age ? parseInt(cvData.age) : null
  const safeSleepHours = cvData.sleepHours ? parseInt(cvData.sleepHours) : 12
  
  // Normalizar arrays/objetos para evitar undefined
  const safeProfessional = Array.isArray(cvData.professional) ? cvData.professional : []
  const safeSkills = (cvData.skills && typeof cvData.skills === 'object') ? cvData.skills : {}
  const safeMedals = Array.isArray(cvData.medals) ? cvData.medals : []
  
  const cv = {
    user_id: userId,
    nombre: cvData.name || '',
    alias: cvData.alias || '',
    edad: (safeAge && !isNaN(safeAge) && safeAge >= 1 && safeAge <= 30) ? safeAge : null,
    ubicacion: cvData.location || '',
    bandera: cvData.flag || '🇺🇸',
    color_pelaje: cvData.furColor || '',
    patron: cvData.furPattern || 'Regular',
    foto_url: photoUrl || cvData.photoPreview || '',
    horas_sueño: (safeSleepHours && !isNaN(safeSleepHours) && safeSleepHours >= 12 && safeSleepHours <= 22) ? safeSleepHours : 12,
    salario_deseado: cvData.desiredSalary || '',
    compatibilidad: cvData.compatibility || 'Muy compatible',
    fondo: cvData.background || 'pastel-blue',
    profesiones: safeProfessional,
    habilidades: safeSkills,
    medallas: safeMedals
  }
  
  // Primero verificar si existe
  const { data: existing, error: selectError } = await supabase
    .from('currículums')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle()
  
  if (selectError) {
    console.error('Error al buscar CV existente:', selectError)
    return null
  }
  
  let result
  try {
    if (existing) {
      // Actualizar
      result = await supabase
        .from('currículums')
        .update(cv)
        .eq('user_id', userId)
        .select()
    } else {
      // Insertar
      result = await supabase
        .from('currículums')
        .insert([cv])
        .select()
    }
  } catch (err) {
    console.error('Error en operación de guardado:', err)
    return null
  }
  
  const { data, error } = result || { data: null, error: null }
  
  if (error) {
    console.error('Error al guardar CV en currículums:', error)
    console.error('Datos que se intentaron guardar:', JSON.stringify(cv, null, 2))
    return null
  }
  
  if (!data || !data[0]) {
    console.error('No se obtuvo respuesta al guardar CV')
    return null
  }
  
  return data[0]
}

// Cargar CV del usuario
export async function loadCV(userId) {
  if (!userId) return null

  // Modo prueba: no consultar Supabase; App.jsx carga desde localStorage
  if (isTestUserId(userId)) return null
  
  const { data, error } = await supabase
    .from('currículums')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()
  
  if (error) {
    console.error('Error al cargar CV:', error)
    return null
  }
  
  return data
}

// Eliminar CV
export async function deleteCV(userId) {
  const { error } = await supabase
    .from('currículums')
    .delete()
    .eq('user_id', userId)
  
  if (error) {
    console.error('Error al eliminar CV:', error)
    return false
  }
  
  return true
}

// ============================================================
// MASCOTAS · múltiples mascotas por usuario (tabla public.mascotas)
// Columnas: id uuid, user_id uuid, nombre text, especie text,
//           datos jsonb, creado_en timestamptz, actualizado_en timestamptz
// RLS: auth.uid() = user_id (cada usuario ve solo lo suyo)
// ============================================================

const ESPECIES_VALIDAS = ['gato', 'perro', 'ave', 'huron', 'lagarto', 'otro']

// Normaliza la especie a los valores permitidos por el CHECK de la tabla
export function normalizarEspecie(especie) {
  const valor = String(especie || '').toLowerCase().trim()
  if (ESPECIES_VALIDAS.includes(valor)) return valor
  if (valor === 'hurón' || valor === 'huron' || valor === 'hurones') return 'huron'
  if (valor === 'lagarto' || valor === 'reptil' || valor === 'reptiles' || valor === 'gecko' || valor === 'tortuga') return 'lagarto'
  if (valor === 'conejo' || valor === 'otra' || valor === 'otra mascota') return 'otro'
  return 'gato'
}

// Los ids locales antiguos (pet-1699...) no son UUID: la tabla necesita un uuid real
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const esUuid = (valor) => typeof valor === 'string' && UUID_REGEX.test(valor)

// Listar las mascotas del usuario (orden cronológico)
export async function fetchMascotas(userId) {
  if (!userId || isTestUserId(userId)) return []
  if (!supabaseConfigurado) return []

  try {
    const { data, error } = await supabase
      .from('mascotas')
      .select('*')
      .eq('user_id', userId)
      .order('creado_en', { ascending: true })

    if (error) {
      // Tabla ausente o RLS bloqueando: no romper la app, seguir con localStorage
      console.error('Error al cargar mascotas:', error.message || error)
      return []
    }

    return Array.isArray(data) ? data : []
  } catch (err) {
    console.error('Error de red al cargar mascotas:', err)
    return []
  }
}

// Crear o actualizar una mascota.
// - Si `pet.id` es un uuid existente → UPDATE (con guarda user_id)
// - Si no → INSERT y devuelve la fila creada (con su uuid real)
export async function upsertMascota(userId, pet) {
  if (!userId || isTestUserId(userId) || !pet) return null
  if (!supabaseConfigurado) return null

  const fila = {
    user_id: userId,
    nombre: String(pet.nombre || pet.name || '').slice(0, 120),
    especie: normalizarEspecie(pet.especie || pet.data?.species),
    datos: (pet.datos && typeof pet.datos === 'object') ? pet.datos : (pet.data || {}),
    actualizado_en: new Date().toISOString()
  }

  const idRemoto = pet.remoteId && esUuid(pet.remoteId)
    ? pet.remoteId
    : (esUuid(pet.id) ? pet.id : null)

  try {
    if (idRemoto) {
      const { data, error } = await supabase
        .from('mascotas')
        .update(fila)
        .eq('id', idRemoto)
        .eq('user_id', userId)
        .select()

      if (error) {
        console.error('Error al actualizar mascota:', error.message || error)
        return null
      }

      if (Array.isArray(data) && data[0]) return data[0]

      // La fila ya no existe (borrada en otro dispositivo): recrearla
      const { data: recreada, error: errorRecrear } = await supabase
        .from('mascotas')
        .insert([fila])
        .select()

      if (errorRecrear) {
        console.error('Error al recrear mascota:', errorRecrear.message || errorRecrear)
        return null
      }
      return Array.isArray(recreada) && recreada[0] ? recreada[0] : null
    }

    const { data, error } = await supabase
      .from('mascotas')
      .insert([fila])
      .select()

    if (error) {
      console.error('Error al crear mascota:', error.message || error)
      return null
    }
    return Array.isArray(data) && data[0] ? data[0] : null
  } catch (err) {
    console.error('Error de red al guardar mascota:', err)
    return null
  }
}

// Eliminar una mascota (solo si pertenece al usuario)
export async function deleteMascota(userId, petId) {
  if (!userId || isTestUserId(userId) || !esUuid(petId)) return false
  if (!supabaseConfigurado) return false

  try {
    const { error } = await supabase
      .from('mascotas')
      .delete()
      .eq('id', petId)
      .eq('user_id', userId)

    if (error) {
      console.error('Error al eliminar mascota:', error.message || error)
      return false
    }
    return true
  } catch (err) {
    console.error('Error de red al eliminar mascota:', err)
    return false
  }
}

// ============================================================
// ALIADOS · postulaciones de profesionales y marcas
// Tabla: public.solicitudes_aliado
// Columnas: id, nombre, rubro, ciudad, contacto, beneficio, estado, creado_en
// El rol `anon` tiene INSERT habilitado (postulación sin registro);
// la lectura queda restringida por RLS.
// ============================================================
export async function crearSolicitudAliado(solicitud = {}) {
  const recorte = (valor) => (typeof valor === 'string' ? valor.trim() : '')

  const fila = {
    nombre: recorte(solicitud.nombre),
    rubro: recorte(solicitud.rubro),
    ciudad: recorte(solicitud.ciudad),
    contacto: recorte(solicitud.contacto),
    beneficio: recorte(solicitud.beneficio),
    estado: 'pendiente'
  }

  if (!fila.nombre || !fila.rubro || !fila.ciudad || !fila.contacto) {
    return { ok: false, error: 'Faltan campos obligatorios de la postulación', data: null }
  }

  if (!supabaseConfigurado) {
    return { ok: false, error: 'Supabase no está configurado', data: null }
  }

  try {
    // Sin `.select()`: la tabla permite INSERT para `anon` pero no lectura,
    // así que pedir la fila de vuelta (RETURNING) fallaba aunque el alta se guardara.
    const { error } = await supabase
      .from('solicitudes_aliado')
      .insert([fila])

    if (error) {
      // Tabla ausente, RLS o red: no se propaga la excepción
      console.error('Error al enviar la postulación de aliado:', error.message || error)
      return { ok: false, error: error.message || 'No se pudo registrar la postulación', data: null }
    }

    return { ok: true, error: null, data: fila }
  } catch (err) {
    console.error('Error de red al enviar la postulación de aliado:', err)
    return { ok: false, error: err?.message || 'Error de conexión', data: null }
  }
}

// ============================================================
// BENEFICIOS DE ALIADOS · vitrina de cupones
// Tabla: public.beneficios_aliado
// Columnas: id, nombre, rubro, ciudad, titulo_promo, codigo_cupon, activo
// Lectura pública (rol `anon`). Si la tabla no existe o falla la red,
// devuelve [] y la interfaz sigue con los datos locales de sponsors.js.
// ============================================================
export async function fetchBeneficiosActivos() {
  if (!supabaseConfigurado) return []

  try {
    const { data, error } = await supabase
      .from('beneficios_aliado')
      .select('id,nombre,rubro,ciudad,titulo_promo,codigo_cupon,activo')
      .eq('activo', true)
      .order('nombre', { ascending: true })

    if (error) {
      console.error('Error al cargar beneficios de aliados:', error.message || error)
      return []
    }

    return Array.isArray(data) ? data : []
  } catch (err) {
    console.error('Error de red al cargar beneficios de aliados:', err)
    return []
  }
}

// ============================================================
// PANEL SUPERADMIN · "Modo Dios"
// El acceso real lo decide public.app_admins (RLS): un anónimo o un
// usuario test-* siempre obtiene false. Nunca se usa service role.
// ============================================================
export async function checkIsSuperAdmin(userId) {
  if (!userId || isTestUserId(userId)) return false
  if (!supabaseConfigurado) return false

  try {
    const { data, error } = await supabase
      .from('app_admins')
      .select('user_id')
      .eq('user_id', userId)
      .limit(1)

    if (error) {
      console.error('Error al verificar superadmin:', error.message || error)
      return false
    }

    return Array.isArray(data) && data.length > 0
  } catch (err) {
    console.error('Error de red al verificar superadmin:', err)
    return false
  }
}

// Lectura agregada para el dashboard. Devuelve siempre la misma forma.
// ============================================================
// AUDITORÍA ADMIN · public.admin_audit_log
// actor + acción + entidad + detalle/motivo. Nunca lanza: si la
// tabla no existe todavía, la acción principal sigue igual.
// ============================================================
export async function registrarAuditAdmin({ accion, entidad, entidadId = null, detalle = '', motivo = '' } = {}) {
  if (!supabaseConfigurado) return { ok: false, error: 'Supabase no está configurado' }

  const accionLimpia = String(accion || '').trim().slice(0, 80)
  const entidadLimpia = String(entidad || '').trim().slice(0, 40)
  if (!accionLimpia || !entidadLimpia) return { ok: false, error: 'Acción/entidad inválidas' }

  let adminId = null
  try {
    const { data } = await supabase.auth.getUser()
    adminId = data?.user?.id || null
  } catch {
    adminId = null
  }

  const fila = {
    admin_id: adminId,
    accion: accionLimpia,
    entidad: entidadLimpia,
    entidad_id: entidadId ? String(entidadId).slice(0, 64) : null,
    detalle: String(detalle || '').slice(0, 500) || null,
    motivo: String(motivo || '').slice(0, 300) || null
  }

  try {
    // Sin .select(): el RETURNING depende de RLS
    const { error } = await supabase.from('admin_audit_log').insert([fila])
    if (error) {
      console.warn('No se pudo registrar la auditoría admin:', error.message || error)
      return { ok: false, error: error.message || 'No se pudo registrar' }
    }
    return { ok: true, error: null, data: fila }
  } catch (err) {
    console.warn('Error de red al registrar la auditoría admin:', err?.message || err)
    return { ok: false, error: err?.message || 'Error de conexión' }
  }
}

export async function fetchAdminOverview() {
  const vacio = { mascotas: [], solicitudes: [], beneficios: [], cobros: [], error: null }

  if (!supabaseConfigurado) {
    return { ...vacio, error: 'Supabase no está configurado' }
  }

  try {
    const [mascotas, solicitudes, beneficios, cobros, auditLogs] = await Promise.all([
      supabase.from('mascotas').select('*').order('actualizado_en', { ascending: false }).limit(1000),
      supabase.from('solicitudes_aliado').select('*').order('creado_en', { ascending: false }).limit(200),
      supabase.from('beneficios_aliado').select('*').order('nombre', { ascending: true }).limit(300),
      // Si la tabla no existe todavía o RLS la bloquea, no rompemos el panel
      supabase.from('cobros_publicidad').select('*').order('creado_en', { ascending: false }).limit(500),
      // Auditoría: degradación limpia si la tabla aún no fue creada
      supabase.from('admin_audit_log').select('*').order('creado_en', { ascending: false }).limit(200)
    ])

    const errores = [mascotas.error, solicitudes.error, beneficios.error]
      .filter(Boolean)
      .map((e) => e.message || String(e))

    if (cobros.error) {
      console.warn('Cobros de publicidad no disponibles:', cobros.error.message || cobros.error)
    }

    if (auditLogs.error) {
      console.warn('Auditoría admin no disponible:', auditLogs.error.message || auditLogs.error)
    }

    return {
      mascotas: Array.isArray(mascotas.data) ? mascotas.data : [],
      solicitudes: Array.isArray(solicitudes.data) ? solicitudes.data : [],
      beneficios: Array.isArray(beneficios.data) ? beneficios.data : [],
      cobros: Array.isArray(cobros.data) ? cobros.data : [],
      auditLogs: Array.isArray(auditLogs.data) ? auditLogs.data : [],
      error: errores.length > 0 ? errores.join(' · ') : null
    }
  } catch (err) {
    console.error('Error de red al cargar el panel admin:', err)
    return { ...vacio, error: err?.message || 'Error de conexión' }
  }
}

// Borrado administrativo (la RLS decide si el usuario puede hacerlo)
// Borrado administrativo: solo acepta un UUID v1–v5 bien formado
const UUID_ADMIN_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function deleteMascotaAdmin(id, motivo = '') {
  if (!id) return { ok: false, error: 'ID de mascota inválido' }
  if (!UUID_ADMIN_REGEX.test(String(id))) return { ok: false, error: 'ID de mascota inválido' }
  if (!supabaseConfigurado) return { ok: false, error: 'Supabase no está configurado' }

  try {
    const { error } = await supabase.from('mascotas').delete().eq('id', id)

    if (error) {
      console.error('Error al eliminar mascota (admin):', error.message || error)
      return { ok: false, error: error.message || 'No se pudo eliminar' }
    }

    registrarAuditAdmin({
      accion: 'mascota.eliminar',
      entidad: 'mascotas',
      entidadId: id,
      detalle: 'Eliminación administrativa de mascota',
      motivo
    })
    return { ok: true, error: null }
  } catch (err) {
    console.error('Error de red al eliminar mascota (admin):', err)
    return { ok: false, error: err?.message || 'Error de conexión' }
  }
}

// Aprueba/rechaza una postulación. Si se aprueba, publica el cupón
// en public.beneficios_aliado con estado activo.
export async function resolverSolicitudAliado(solicitud, nuevoEstado, promoData = {}) {
  if (!solicitud?.id) return { ok: false, error: 'Solicitud inválida' }
  if (!supabaseConfigurado) return { ok: false, error: 'Supabase no está configurado' }

  const estado = nuevoEstado === 'aprobado' ? 'aprobado' : 'rechazado'

  try {
    const { error } = await supabase
      .from('solicitudes_aliado')
      .update({ estado })
      .eq('id', solicitud.id)

    if (error) {
      console.error('Error al resolver la solicitud:', error.message || error)
      return { ok: false, error: error.message || 'No se pudo actualizar la solicitud' }
    }

    if (estado !== 'aprobado') {
      registrarAuditAdmin({
        accion: 'solicitud.rechazar',
        entidad: 'solicitudes_aliado',
        entidadId: solicitud.id,
        detalle: `Rechazo de ${solicitud.nombre || 'aliado'} (${solicitud.rubro || 'sin rubro'} · ${solicitud.ciudad || 'sin ciudad'})`,
        motivo: promoData.motivo || ''
      })
      return { ok: true, error: null, estado }
    }

    const codigo = String(promoData.codigo_cupon || solicitud.codigo_cupon || '').trim()
      || `PATITAS${String(solicitud.nombre || 'ALIADO').replace(/[^A-Za-z0-9]/g, '').slice(0, 6).toUpperCase()}`

    const fila = {
      nombre: String(solicitud.nombre || '').trim(),
      rubro: String(solicitud.rubro || '').trim(),
      ciudad: String(solicitud.ciudad || '').trim(),
      titulo_promo: String(promoData.titulo_promo || solicitud.beneficio || 'Beneficio para la comunidad PatitasCV').trim(),
      codigo_cupon: codigo,
      activo: true
    }

    const { error: errorCupon } = await supabase.from('beneficios_aliado').insert([fila])

    if (errorCupon) {
      console.error('Error al publicar el cupón:', errorCupon.message || errorCupon)
      return { ok: false, error: 'Aprobada, pero no se pudo publicar el cupón: ' + (errorCupon.message || 'error') }
    }

    registrarAuditAdmin({
      accion: 'solicitud.aprobar',
      entidad: 'solicitudes_aliado',
      entidadId: solicitud.id,
      detalle: `Alta de ${fila.nombre} · cupón ${fila.codigo_cupon}`,
      motivo: promoData.motivo || ''
    })
    return { ok: true, error: null, estado, cupon: fila }
  } catch (err) {
    console.error('Error de red al resolver la solicitud:', err)
    return { ok: false, error: err?.message || 'Error de conexión' }
  }
}

export async function toggleBeneficioAliado(id, activo) {
  if (!id) return { ok: false, error: 'ID inválido' }
  if (!supabaseConfigurado) return { ok: false, error: 'Supabase no está configurado' }

  try {
    const { error } = await supabase.from('beneficios_aliado').update({ activo: Boolean(activo) }).eq('id', id)

    if (error) {
      console.error('Error al cambiar el cupón:', error.message || error)
      return { ok: false, error: error.message || 'No se pudo cambiar el estado' }
    }

    registrarAuditAdmin({
      accion: activo ? 'cupon.activar' : 'cupon.pausar',
      entidad: 'beneficios_aliado',
      entidadId: id,
      detalle: activo ? 'Cupón activado' : 'Cupón pausado'
    })
    return { ok: true, error: null }
  } catch (err) {
    console.error('Error de red al cambiar el cupón:', err)
    return { ok: false, error: err?.message || 'Error de conexión' }
  }
}

export async function crearBeneficioAliado(data = {}) {
  if (!supabaseConfigurado) return { ok: false, error: 'Supabase no está configurado' }

  const fila = {
    nombre: String(data.nombre || '').trim(),
    rubro: String(data.rubro || '').trim(),
    ciudad: String(data.ciudad || '').trim(),
    titulo_promo: String(data.titulo_promo || '').trim(),
    codigo_cupon: String(data.codigo_cupon || '').trim().toUpperCase(),
    activo: true
  }

  if (!fila.nombre || !fila.codigo_cupon) {
    return { ok: false, error: 'Faltan el nombre del aliado o el código de cupón', data: null }
  }

  try {
    const { data: creada, error } = await supabase
      .from('beneficios_aliado')
      .insert([fila])
      .select()

    if (error) {
      console.error('Error al crear el cupón:', error.message || error)
      return { ok: false, error: error.message || 'No se pudo crear el cupón', data: null }
    }

    const publicada = Array.isArray(creada) && creada[0] ? creada[0] : fila
    registrarAuditAdmin({
      accion: 'cupon.crear',
      entidad: 'beneficios_aliado',
      entidadId: publicada?.id || null,
      detalle: `Cupón ${fila.codigo_cupon} de ${fila.nombre} (${fila.rubro || 'sin rubro'})`
    })
    return { ok: true, error: null, data: publicada }
  } catch (err) {
    console.error('Error de red al crear el cupón:', err)
    return { ok: false, error: err?.message || 'Error de conexión', data: null }
  }
}

// ============================================================
// Funciones del Muro Social Felino
// ============================================================

// Obtener todas las publicaciones con info de usuario y reacciones
export async function fetchPublicaciones(limit = 20, offset = 0) {
  // Si no hay Supabase configurado (modo demo local / placeholder), evitar peticiones colgadas
  if (!supabaseConfigurado) {
    return { data: [], error: null }
  }

  // Timeout de seguridad para no dejar la UI en "Cargando..." indefinidamente
  const withTimeout = (promise, ms = 10000) => Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Tiempo de espera agotado')), ms))
  ])

  // Intentar primero la función RPC que evita problemas de schema cache
  try {
    const { data: rpcData, error: rpcError } = await withTimeout(
      supabase.rpc('obtener_publicaciones_con_usuarios', {
        p_limit: limit,
        p_offset: offset
      })
    )
    
    if (!rpcError && rpcData) {
      // Mapear los datos del RPC al formato esperado por el frontend
      const mappedData = rpcData.map(pub => ({
        id: pub.id,
        usuario_id: pub.usuario_id,
        foto_url: pub.foto_url,
        texto: pub.texto,
        etiqueta_profesion: pub.etiqueta_profesion,
        es_duelo: pub.es_duelo,
        usuarios_duelo: pub.usuarios_duelo,
        veces_visto: pub.veces_visto,
        creado_en: pub.creado_en,
        actualizado_en: pub.actualizado_en,
        usuarios_gato: {
          nombre: pub.usuario_nombre || 'Gatito',
          alias: pub.usuario_alias || '🐱 Gatito',
          foto_url: pub.usuario_foto_url || '',
          edad: pub.usuario_edad || 2,
          ubicacion: pub.usuario_ubicacion || '',
          bandera: pub.usuario_bandera || '🇺🇸',
          compatibilidad: pub.usuario_compatibilidad || 'Compatible'
        },
        reacciones: [],
        reacciones_count: { me_gusta: Number(pub.reacciones_count) || 0 },
        comentarios: [],
        comentarios_count: Number(pub.comentarios_count) || 0
      }))
      return { data: mappedData, error: null }
    }
  } catch (rpcErr) {
    console.warn('RPC no disponible, usando query directa:', rpcErr)
  }

  // Fallback: query directa con join (con timeout de seguridad)
  let data = null
  let error = null
  try {
    const res = await withTimeout(
      supabase
        .from('publicaciones_gato')
        .select(`
          *,
          usuarios_gato!left (
            nombre,
            alias,
            foto_url
          ),
          reacciones (
            tipo,
            usuario_id
          ),
          comentarios (
            id,
            texto,
            creado_en,
            usuarios_gato (
              nombre,
              alias
            )
          )
        `)
        .order('creado_en', { ascending: false })
        .range(offset, offset + limit - 1)
    )
    data = res.data
    error = res.error
  } catch (timeoutErr) {
    console.warn('fetchPublicaciones: consulta con join agotó el tiempo.', timeoutErr)
    return { data: [], error: null }
  }
  
  if (error) {
    // Último fallback: query sin joins
    console.warn('Error con join, intentando sin relaciones:', error)
    try {
      const { data: fallbackData, error: fallbackError } = await withTimeout(
        supabase
          .from('publicaciones_gato')
          .select('*')
          .order('creado_en', { ascending: false })
          .range(offset, offset + limit - 1)
      )
      
      if (fallbackError) {
        console.error('Error al cargar publicaciones:', fallbackError)
        return { data: [], error: fallbackError.message }
      }
      return { data: fallbackData || [], error: null }
    } catch (timeoutErr2) {
      console.warn('fetchPublicaciones: fallback sin joins agotó el tiempo.', timeoutErr2)
      return { data: [], error: null }
    }
  }
  
  return { data, error: null }
}

// Crear nueva publicación
export async function crearPublicacion(userId, { foto_url, texto, etiqueta_profesion, es_duelo = false }) {
  if (!userId) return { data: null, error: 'Debes iniciar sesión' }

  // Modo prueba: no se puede publicar en el Muro real sin cuenta autenticada
  if (isTestUserId(userId)) {
    return {
      data: null,
      error: 'Modo PRUEBA: publicar en el Muro Social requiere una cuenta real (Google o email). Puedes probar el CV, la descarga y el Match con datos locales.'
    }
  }
  
  // Primero obtener el CV del usuario
  const cv = await loadCV(userId)
  if (!cv) {
    return { data: null, error: 'No tienes CV creado' }
  }
  
  const publicacion = {
    usuario_id: userId,
    foto_url: foto_url || cv.foto_url || '',
    texto: texto || `🐱 Publicación de ${cv.alias || cv.nombre}`,
    etiqueta_profesion: etiqueta_profesion,
    es_duelo: es_duelo,
    creado_en: new Date().toISOString()
  }
  
  const { data, error } = await supabase
    .from('publicaciones_gato')
    .insert([publicacion])
    .select()
  
  if (error) {
    console.error('Error al crear publicación:', error)
    return { data: null, error: error.message }
  }
  
  return { data: data[0], error: null }
}

// Alternar reacción (like/vote)
export async function alternarReaccion(userId, publicacionId, tipo = 'me_gusta') {
  if (!userId) return { error: 'Debes iniciar sesión' }
  
  // Verificar si ya existe reacción
  const { data: existing, error: checkError } = await supabase
    .from('reacciones')
    .select('id')
    .eq('usuario_id', userId)
    .eq('publicacion_id', publicacionId)
    .eq('tipo', tipo)
    .maybeSingle()
  
  if (checkError && checkError.code !== 'PGRST116') {
    console.error('Error al verificar reacción:', checkError)
    return { error: 'Error al verificar reacción' }
  }
  
  let result
  if (existing) {
    // Eliminar reacción
    result = await supabase
      .from('reacciones')
      .delete()
      .eq('usuario_id', userId)
      .eq('publicacion_id', publicacionId)
      .eq('tipo', tipo)
  } else {
    // Agregar reacción
    result = await supabase
      .from('reacciones')
      .insert([{
        usuario_id: userId,
        publicacion_id: publicacionId,
        tipo: tipo,
        creado_en: new Date().toISOString()
      }])
  }
  
  const { error } = result
  
  if (error) {
    console.error('Error al alternar reacción:', error)
    return { error: error.message }
  }
  
  // Contar reacciones actualizadas
  const { data: counts, error: countError } = await supabase.rpc('contar_reacciones_por_publicacion', {
    p_publicacion_id: publicacionId
  }).catch(() => null)
  
  return { error: null, reacciones_actualizadas: counts || {} }
}

// Agregar comentario
export async function agregarComentario(userId, publicacionId, texto) {
  if (!userId) return { error: 'Debes iniciar sesión' }
  if (!texto || texto.trim().length === 0) return { error: 'El comentario no puede estar vacío' }
  
  // Verificar que la publicación existe
  const { data: pub, error: pubError } = await supabase
    .from('publicaciones_gato')
    .select('id')
    .eq('id', publicacionId)
    .maybeSingle()
  
  if (pubError) {
    return { error: 'Publicación no encontrada' }
  }
  
  const { data, error } = await supabase
    .from('comentarios')
    .insert([{
      publicacion_id: publicacionId,
      usuario_id: userId,
      texto: texto.trim(),
      creado_en: new Date().toISOString()
    }])
    .select(`
      id,
      texto,
      creado_en,
      usuarios_gato!inner (
        nombre,
        alias
      )
    `)
  
  if (error) {
    console.error('Error al agregar comentario:', error)
    return { error: error.message }
  }
  
  return { data: data[0], error: null }
}

// Eliminar comentario
export async function eliminarComentario(userId, comentarioId) {
  if (!userId) return { error: 'Debes iniciar sesión' }
  
  const { error } = await supabase
    .from('comentarios')
    .delete()
    .eq('id', comentarioId)
    .eq('usuario_id', userId)
  
  if (error) {
    console.error('Error al eliminar comentario:', error)
    return { error: error.message }
  }
  
  return { error: null }
}

// Unirse a un reto/duelo
export async function unirseADuelo(userId, publicacionId) {
  if (!userId) return { error: 'Debes iniciar sesión' }
  if (!publicacionId) return { error: 'ID de duelo requerido' }
  
  // Verificar que la publicación es un duelo
  const { data: duel, error: duelError } = await supabase
    .from('publicaciones_gato')
    .select('es_duelo, usuarios_duelo')
    .eq('id', publicacionId)
    .maybeSingle()
  
  if (duelError) {
    return { error: 'Duelo no encontrado' }
  }
  
  if (!duel.es_duelo) {
    return { error: 'No es un duelo válido' }
  }
  
  // Verificar si ya está unido
  if (duel.usuarios_duelo && duel.usuarios_duelo.includes(userId)) {
    // Salir del duelo
    const nuevoLista = duel.usuarios_duelo.filter(id => id !== userId)
    const { error } = await supabase
      .from('publicaciones_gato')
      .update({ usuarios_duelo: nuevoLista })
      .eq('id', publicacionId)
    
    if (error) {
      return { error: error.message }
    }
    return { error: null, salio: true }
  }
  
  // Unirse al duelo
  const nuevoLista = [...(duel.usuarios_duelo || []), userId]
  const { error } = await supabase
    .from('publicaciones_gato')
    .update({ usuarios_duelo: nuevoLista })
    .eq('id', publicacionId)
  
  if (error) {
    return { error: error.message }
  }
  
  return { error: null, unido: true }
}

// Contar reacciones por publicación (función helper)
export async function contarReacciones(publicacionId) {
  const { data, error } = await supabase.rpc('contar_reacciones_por_publicacion', {
    p_publicacion_id: publicacionId
  }).catch(async () => {
    // Si la función no existe, hacer consulta directa
    const { data: r, error: e } = await supabase
      .from('reacciones')
      .select('tipo', { count: 'exact' })
      .eq('publicacion_id', publicacionId)
    
    return { count: r?.length || 0, error: e }
  })
  
  return { data: data || {}, error }
}

// ============================================================
// Funciones del Módulo de Match Felino
// ============================================================

// Obtener gatos potenciales para match
export async function obtenerGatosParaMatch(userId, filtros = {}) {
  // Modo prueba: no consultar Supabase con IDs que no son UUID reales
  if (isTestUserId(userId)) {
    return { data: [], error: null, testMode: true }
  }

  const { data, error } = await supabase
    .from('currículums')
    .select(`
      user_id,
      nombre,
      alias,
      edad,
      ubicacion,
      color_pelaje,
      bandera,
      foto_url,
      horas_sueño,
      compatibilidad,
      profesiones,
      medallas
    `)
    .neq('user_id', userId) // Excluir al propio usuario
    .order('created_at', { ascending: false })
    .limit(20)
  
  if (error) {
    console.error('Error al obtener gatos:', error)
    return { data: [], error: error.message }
  }
  
  // Añadir información de zodiaco (calculada localmente)
  const gatosConZodiaco = data.map(gato => ({
    ...gato,
    zodiac: getWesternZodiac(gato.edad || 3),
    chineseZodiac: getChineseZodiac(gato.user_id) // Placeholder, se calcula por birthdate si está disponible
  }))
  
  return { data: gatosConZodiaco, error: null }
}

// Registrar interés/match
export async function registrarInteres(userId, gatoId) {
  if (!userId || !gatoId) return { error: 'Datos insuficientes' }

  // Modo prueba: no se persiste el match en Supabase
  if (isTestUserId(userId)) {
    return { error: 'Modo PRUEBA: registrar un interés requiere una cuenta real.', testMode: true }
  }
  
  // Verificar si ya existe
  const { data: existing, error: checkError } = await supabase
    .from('matches')
    .select('id')
    .eq('user_id', userId)
    .eq('gato_id', gatoId)
    .maybeSingle()
  
  if (checkError && checkError.code !== 'PGRST116') {
    return { error: checkError.message }
  }
  
  if (existing) {
    // Eliminar interés
    const { error } = await supabase
      .from('matches')
      .delete()
      .eq('user_id', userId)
      .eq('gato_id', gatoId)
    
    if (error) return { error: error.message }
    return { error: null, action: 'removed' }
  }
  
  // Agregar interés
  const { error } = await supabase
    .from('matches')
    .insert([{
      user_id: userId,
      gato_id: gatoId,
      estado: 'interesado',
      creado_en: new Date().toISOString()
    }])
  
  if (error) return { error: error.message }
  return { error: null, action: 'added' }
}

// Verificar match mutuo
export async function verificarMatch(userId, gatoId) {
  if (!userId || !gatoId) return { isMatch: false }

  // Modo prueba: no hay matches reales
  if (isTestUserId(userId)) {
    return { isMatch: false, userInteresado: false, gatoInteresado: false, testMode: true }
  }
  
  const { data, error } = await supabase
    .from('matches')
    .select('id')
    .eq('user_id', userId)
    .eq('gato_id', gatoId)
    .eq('estado', 'interesado')
    .maybeSingle()

  if (error) return { isMatch: false }

  // Verificar si el otro usuario también está interesado
  const { data: reverse, error: reverseError } = await supabase
    .from('matches')
    .select('id')
    .eq('user_id', gatoId)
    .eq('gato_id', userId)
    .eq('estado', 'interesado')
    .maybeSingle()
  
  return { 
    isMatch: !!data && !!reverse,
    userInteresado: !!data,
    gatoInteresado: !!reverse
  }
}

// Obtener matches aceptados
export async function obtenerMatches(userId) {
  if (!userId) return { data: [], error: 'Debes iniciar sesión' }

  // Modo prueba: sin matches reales
  if (isTestUserId(userId)) {
    return { data: [], error: null, testMode: true }
  }

  // 1) Identidad del match: id + gato_id (sin depender de joins inexistentes
  //    entre `matches` y `usuarios_gato` / `currículums`, que hacen fallar
  //    la consulta con "Could not find a relationship ... in the schema cache").
  const { data: filas, error } = await supabase
    .from('matches')
    .select('id, user_id, gato_id, estado, creado_en')
    .eq('user_id', userId)
    .eq('estado', 'aceptado')
    .order('creado_en', { ascending: false })

  if (error) {
    console.error('Error al obtener matches:', error)
    return { data: [], error: error.message }
  }

  const matchesFilas = Array.isArray(filas) ? filas : []
  if (matchesFilas.length === 0) return { data: [], error: null }

  // 2) Perfiles públicos de los gatos (usuarios_gato tiene lectura pública).
  //    Se consulta en bloque para evitar N+1.
  const gatoIds = [...new Set(matchesFilas.map(m => m.gato_id).filter(Boolean))]
  const perfilesPorGato = {}

  if (gatoIds.length > 0) {
    const { data: perfiles, error: perfilesError } = await supabase
      .from('usuarios_gato')
      .select('user_id, nombre, alias, foto_url, edad, ubicacion, bandera, color_pelaje, patron, compatibilidad')
      .in('user_id', gatoIds)

    if (perfilesError) {
      // No es fatal: devolvemos los matches aunque falte el perfil
      console.warn('No se pudieron cargar los perfiles de los matches:', perfilesError)
    } else {
      ;(perfiles || []).forEach(p => {
        if (p?.user_id) perfilesPorGato[p.user_id] = p
      })
    }
  }

  // 3) Mantener el shape previo para no romper a los consumidores:
  //    { id, gato_id, estado, creado_en, usuarios_gato, currículums }
  const data = matchesFilas.map(m => ({
    id: m.id,
    user_id: m.user_id,
    gato_id: m.gato_id,
    estado: m.estado,
    creado_en: m.creado_en,
    usuarios_gato: perfilesPorGato[m.gato_id] ? { ...perfilesPorGato[m.gato_id] } : null,
    // Se conserva la clave por compatibilidad; el perfil público vive en usuarios_gato
    currículums: null
  }))

  return { data, error: null }
}

// Funciones de zodiaco (importar desde utils o definir inline)
function getWesternZodiac(age) {
  const adjustedAge = age || 3
  const westernZodiac = [
    { sign: 'capricorn', name: 'Capricornio', emoji: '🐐', element: 'tierra' },
    { sign: 'aquarius', name: 'Aquarius', emoji: '🐟', element: 'aire' },
    { sign: 'pisces', name: 'Pisces', emoji: '🐠', element: 'agua' },
    { sign: 'aries', name: 'Aries', emoji: '♈', element: 'fuego' },
    { sign: 'taurus', name: 'Taurus', emoji: '🐂', element: 'tierra' },
    { sign: 'gemini', name: 'Gemini', emoji: '⚛️', element: 'aire' },
    { sign: 'cancer', name: 'Cancer', emoji: '🦀', element: 'agua' },
    { sign: 'leo', name: 'Leo', emoji: '🦁', element: 'fuego' },
    { sign: 'virgo', name: 'Virgo', emoji: '🐿️', element: 'tierra' },
    { sign: 'libra', name: 'Libra', emoji: '⚖️', element: 'aire' },
    { sign: 'scorpio', name: 'Scorpio', emoji: '🦂', element: 'agua' },
    { sign: 'sagittarius', name: 'Sagittarius', emoji: '🐎', element: 'fuego' }
  ]
  const signIndex = Math.floor((adjustedAge - 1) % 12)
  return westernZodiac[signIndex]
}

function getChineseZodiac(birthYear) {
  const year = birthYear || 2020
  const chineseZodiac = [
    { sign: 'rat', name: 'Rata', emoji: '🐭', element: 'madera' },
    { sign: 'ox', name: 'Buey', emoji: '🐂', element: 'madera' },
    { sign: 'tiger', name: 'Tigre', emoji: '🐅', element: 'fuego' },
    { sign: 'rabbit', name: 'Conejo', emoji: '🐇', element: 'fuego' },
    { sign: 'dragon', name: 'Dragón', emoji: '🐉', element: 'tierra' },
    { sign: 'snake', name: 'Serpiente', emoji: '🐍', element: 'tierra' },
    { sign: 'horse', name: 'Caballo', emoji: '🐴', element: 'metal' },
    { sign: 'goat', name: 'Cabra', emoji: '🐐', element: 'metal' },
    { sign: 'monkey', name: 'Mono', emoji: '🐒', element: 'agua' },
    { sign: 'rooster', name: 'Gallo', emoji: '🐔', element: 'agua' },
    { sign: 'dog', name: 'Perro', emoji: '🐕', element: 'fuego' },
    { sign: 'pig', name: 'Cerdo', emoji: '🐷', element: 'fuego' }
  ]
  const signIndex = (year + 4) % 12
  return chineseZodiac[signIndex]
}

// Calcular compatibilidad entre gatos
export function calculateCompatibility(cat1, cat2) {
  if (!cat1 || !cat2) {
    return { percentage: 0, explanation: 'Datos insuficientes' }
  }

  const zodiac1 = getWesternZodiac(cat1.edad)
  const zodiac2 = getWesternZodiac(cat2.edad)

  const elementCompatibility = {
    tierra: { fuego: 'amasada', aire: 'complementaria', tierra: 'respetuosa', agua: 'equilibrada', metal: 'estable', madera: 'creciente' },
    aire: { fuego: 'vibrante', aire: 'chisposa', tierra: 'complenta', agua: 'reflexiva', metal: 'poderosa', madera: 'expansiva' },
    agua: { fuego: 'explosiva', aire: 'suave', tierra: 'calmada', agua: 'profunda', metal: 'misteriosa', madera: 'fluida' },
    fuego: { fuego: 'apasionada', aire: 'encendida', tierra: 'ardiente', agua: 'apacible', metal: 'intensa', madera: 'ardiente' },
    metal: { fuego: 'fina', aire: 'brillante', tierra: 'sólida', agua: 'poderosa', metal: 'precisa', madura: 'completa' },
    madera: { fuego: 'viva', aire: 'creciente', tierra: 'fertil', agua: 'vibrante', metal: 'flexible', madera: 'estable' }
  }

  const factors = []
  
  if (zodiac1.sign === zodiac2.sign) {
    factors.push({ weight: 30, text: 'Misma energía zodiacal' })
  }
  
  const elementMatch1 = elementCompatibility[zodiac1.element]?.[zodiac2.element]
  const elementMatch2 = elementCompatibility[zodiac2.element]?.[zodiac1.element]
  
  if (elementMatch1) {
    factors.push({ weight: 20, text: `Elementos ${elementMatch1}` })
  }
  
  if (cat1.ubicacion === cat2.ubicacion) {
    factors.push({ weight: 10, text: 'Mismo vecindario' })
  }

  let totalPoints = factors.reduce((sum, f) => sum + f.weight, 0)
  const percentage = Math.min(100, Math.round(totalPoints / 1.5))

  const explanations = {
    amistad: `Perfectos para compartir ronroneos y siestas en la misma alfombra. ${factors.find(f => f.text.includes('Misma')) ? '¡Son como dos galletas del mismo paquete!' : ''}`,
    siestas: 'Ideal para el río de siestas: pueden tomarse turns y cubrir todas las superficies.',
    juego: `Sus energías ${zodiac1.name.toLowerCase()} y ${zodiac2.name.toLowerCase()} se complementan en corridas de pelota y caza de sombras.`,
    rivalidad: `Un poco como dos gatos viendo una rata: competencia amistosa y espectáculo garantizado.`
  }

  let explanationText
  if (percentage >= 80) {
    explanationText = `🌟 ¡Alta compatibilidad! ${explanations.amistad} ${cat1.alias || cat1.nombre} y ${cat2.alias || cat2.nombre} serían compañeros ideales.`
  } else if (percentage >= 50) {
    explanationText = `😸 Buena onda. ${explanations.juego}. Podrían ser vecinos felices.`
  } else if (percentage >= 30) {
    explanationText = `🤔 Entre amigos. ${explanations.rivalidad} Un reto interesante.`
  } else {
    explanationText = `❌ Matrimonio arreglado por humanos. Tal vez deben esperar más tiempo para conocerse.`
  }

  return {
    percentage,
    explanation: explanationText,
    zodiac1: zodiac1.name,
    zodiac2: zodiac2.name,
    zodiac1emoji: zodiac1.emoji,
    zodiac2emoji: zodiac2.emoji
  }
}

// ============================================================
// COBROS / PAUTAS PUBLICITARIAS · public.cobros_publicidad
// Esquema real: id, aliado_id, comercio_nombre, ciudad, plan_pauta,
// monto, moneda, estado_pago, metodo_pago, periodo_label,
// fecha_vencimiento, fecha_pago, referencia_pago, notas, creado_en
// ============================================================
export const PLANES_PAUTA = [
  { id: 'vitrina_cupon', label: 'Vitrina Cupón' },
  { id: 'destacado_ciudad', label: 'Destacado Ciudad' },
  { id: 'pie_pdf_a4', label: 'Pie PDF A4' },
  { id: 'sponsor_reto', label: 'Sponsor Reto' },
  { id: 'pack_completo', label: 'Pack Completo' }
]

export const PLAN_PAUTA_IDS = PLANES_PAUTA.map((p) => p.id)

// Etiqueta legible para la UI (acepta el id real o el label viejo)
export const labelPlanPauta = (valor) => {
  const v = String(valor || '').trim()
  const porId = PLANES_PAUTA.find((p) => p.id === v)
  if (porId) return porId.label
  const porLabel = PLANES_PAUTA.find((p) => p.label.toLowerCase() === v.toLowerCase())
  return porLabel ? porLabel.label : (v || '—')
}

// Normaliza al id válido del CHECK de la tabla
export function normalizarPlanPauta(valor) {
  const v = String(valor || '').trim()
  if (PLAN_PAUTA_IDS.includes(v)) return v
  const porLabel = PLANES_PAUTA.find((p) => p.label.toLowerCase() === v.toLowerCase())
  return porLabel ? porLabel.id : 'vitrina_cupon'
}

const UUID_COBRO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function crearCobroPublicidad(data = {}) {
  if (!supabaseConfigurado) return { ok: false, error: 'Supabase no está configurado', data: null }

  const monto = Number(String(data.monto ?? '').toString().replace(',', '.'))
  if (!Number.isFinite(monto) || monto < 0) {
    return { ok: false, error: 'Monto inválido', data: null }
  }

  const comercio = String(data.comercio_nombre || data.aliado || '').trim()
  if (!comercio) return { ok: false, error: 'Indicá el comercio o aliado', data: null }

  const aliadoCrudo = typeof data.aliado_id === 'string' ? data.aliado_id.trim() : ''

  const fila = {
    aliado_id: UUID_COBRO.test(aliadoCrudo) ? aliadoCrudo : null,
    comercio_nombre: comercio,
    ciudad: String(data.ciudad || 'Alta Gracia').trim() || 'Alta Gracia',
    plan_pauta: normalizarPlanPauta(data.plan_pauta),
    monto,
    moneda: String(data.moneda || 'ARS').toUpperCase() === 'USD' ? 'USD' : 'ARS',
    estado_pago: 'pendiente',
    metodo_pago: String(data.metodo_pago || '').trim() || null,
    periodo_label: String(data.periodo_label || '').trim() || null,
    fecha_vencimiento: data.fecha_vencimiento || data.vence_en || null,
    referencia_pago: String(data.referencia_pago || data.referencia || '').trim() || null,
    notas: String(data.notas || '').trim() || null
  }

  try {
    // Sin `.select()`: el RETURNING depende de RLS y puede fallar aunque el alta entre
    const { error } = await supabase.from('cobros_publicidad').insert([fila])
    if (error) {
      console.error('Error al crear el cobro:', error.message || error)
      return { ok: false, error: error.message || 'No se pudo crear el cobro', data: null }
    }
    const creada = { ...fila, id: `local-${Date.now()}`, creado_en: new Date().toISOString() }
    registrarAuditAdmin({
      accion: 'cobro.crear',
      entidad: 'cobros_publicidad',
      entidadId: creada.id,
      detalle: `${fila.comercio_nombre} · ${fila.plan_pauta} · ${fila.moneda} ${fila.monto}`,
      motivo: fila.notas || ''
    })
    return { ok: true, error: null, data: creada }
  } catch (err) {
    console.error('Error de red al crear el cobro:', err)
    return { ok: false, error: err?.message || 'Error de conexión', data: null }
  }
}

export async function marcarCobroPagado(id, metodoPago = '', referencia = '') {
  if (!id) return { ok: false, error: 'ID inválido' }
  if (!supabaseConfigurado) return { ok: false, error: 'Supabase no está configurado' }

  try {
    const { error } = await supabase
      .from('cobros_publicidad')
      .update({
        estado_pago: 'pagado',
        fecha_pago: new Date().toISOString(),
        metodo_pago: String(metodoPago || '').trim() || null,
        referencia_pago: String(referencia || '').trim() || null
      })
      .eq('id', id)

    if (error) {
      console.error('Error al marcar el cobro como pagado:', error.message || error)
      return { ok: false, error: error.message || 'No se pudo actualizar el cobro' }
    }
    registrarAuditAdmin({
      accion: 'cobro.pagar',
      entidad: 'cobros_publicidad',
      entidadId: id,
      detalle: `Marcado como pagado${metodoPago ? ` · ${metodoPago}` : ''}${referencia ? ` · ref ${referencia}` : ''}`
    })
    return { ok: true, error: null }
  } catch (err) {
    console.error('Error de red al marcar el cobro:', err)
    return { ok: false, error: err?.message || 'Error de conexión' }
  }
}

export async function actualizarEstadoCobro(id, estadoPago) {
  if (!id) return { ok: false, error: 'ID inválido' }
  if (!supabaseConfigurado) return { ok: false, error: 'Supabase no está configurado' }

  const permitidos = ['pendiente', 'pagado', 'vencido', 'bonificado']
  if (!permitidos.includes(estadoPago)) return { ok: false, error: 'Estado inválido' }

  try {
    const { error } = await supabase
      .from('cobros_publicidad')
      .update({ estado_pago: estadoPago })
      .eq('id', id)

    if (error) {
      console.error('Error al cambiar el estado del cobro:', error.message || error)
      return { ok: false, error: error.message || 'No se pudo actualizar el estado' }
    }
    registrarAuditAdmin({
      accion: `cobro.${estadoPago}`,
      entidad: 'cobros_publicidad',
      entidadId: id,
      detalle: `Estado del cobro cambiado a ${estadoPago}`
    })
    return { ok: true, error: null }
  } catch (err) {
    console.error('Error de red al cambiar el estado del cobro:', err)
    return { ok: false, error: err?.message || 'Error de conexión' }
  }
}

// ============================================================
// MURO SOCIAL · eliminar publicación
// RLS decide: el autor borra la suya; un superadmin (app_admins)
// puede borrar cualquiera. Registra la acción en admin_audit_log
// (si la tabla/RLS no lo permite, el borrado no se ve afectado).
// ============================================================
export async function eliminarPublicacionMuro(id, motivo = '') {
  if (!id) return { ok: false, error: 'ID de publicación inválido' }
  if (!UUID_ADMIN_REGEX.test(String(id))) return { ok: false, error: 'ID de publicación inválido' }
  if (!supabaseConfigurado) return { ok: false, error: 'Supabase no está configurado' }

  try {
    const { error } = await supabase
      .from('publicaciones_gato')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Error al eliminar la publicación:', error.message || error)
      return { ok: false, error: error.message || 'No se pudo eliminar la publicación' }
    }

    registrarAuditAdmin({
      accion: 'muro.eliminar',
      entidad: 'publicaciones_gato',
      entidadId: id,
      detalle: 'Publicación eliminada del Muro Social',
      motivo
    })

    return { ok: true, error: null }
  } catch (err) {
    console.error('Error de red al eliminar la publicación:', err)
    return { ok: false, error: err?.message || 'Error de conexión' }
  }
}
