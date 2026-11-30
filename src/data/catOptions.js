// Cat options for MiauCV generator

// Ubicaciones con banderas - Para selector de banderas
export const locationOptions = [
  { city: 'Buenos Aires', country: 'Argentina', flag: '🇦🇷' },
  { city: 'CABA', country: 'Argentina', flag: '🇦🇷' },
  { city: 'La Plata', country: 'Argentina', flag: '🇦🇷' },
  { city: 'Santa Fe', country: 'Argentina', flag: '🇦🇷' },
  { city: 'Córdoba', country: 'Argentina', flag: '🇦🇷' },
  { city: 'Mendoza', country: 'Argentina', flag: '🇦🇷' },
  { city: 'Rosario', country: 'Argentina', flag: '🇦🇷' },
  { city: 'New York', country: 'USA', flag: '🇺🇸' },
  { city: 'San Francisco', country: 'USA', flag: '🇺🇸' },
  { city: 'Los Angeles', country: 'USA', flag: '🇺🇸' },
  { city: 'Londres', country: 'UK', flag: '🇬🇧' },
  { city: 'París', country: 'Francia', flag: '🇫🇷' },
  { city: 'Tokio', country: 'Japón', flag: '🇯🇵' },
  { city: 'Sídney', country: 'Australia', flag: '🇦🇺' },
  { city: 'Sí dulce de Tenerife', country: 'España', flag: '🇪🇸' },
  { city: 'Madrid', country: 'España', flag: '🇪🇸' },
  { city: 'Berlín', country: 'Alemania', flag: '🇩🇪' },
  { city: 'Sí de Móstoles', country: 'España', flag: '🇪🇸' },
  { city: 'La Boca', country: 'Argentina', flag: '🇦🇷' },
  { city: 'Palermo', country: 'Italia', flag: '🇮🇹' },
]

// Banderas disponibles para selector independiente (países únicos)
export const flagOptions = [
  { country: 'Argentina', flag: '🇦🇷', code: 'AR' },
  { country: 'Estados Unidos', flag: '🇺🇸', code: 'US' },
  { country: 'Reino Unido', flag: '🇬🇧', code: 'GB' },
  { country: 'Francia', flag: '🇫🇷', code: 'FR' },
  { country: 'Japón', flag: '🇯🇵', code: 'JP' },
  { country: 'Australia', flag: '🇦🇺', code: 'AU' },
  { country: 'España', flag: '🇪🇸', code: 'ES' },
  { country: 'Alemania', flag: '🇩🇪', code: 'DE' },
  { country: 'Italia', flag: '🇮🇹', code: 'IT' },
  { country: 'México', flag: '🇲🇽', code: 'MX' },
  { country: 'Brasil', flag: '🇧🇷', code: 'BR' },
  { country: 'Chile', flag: '🇨🇱', code: 'CL' },
  { country: 'Colombia', flag: '🇨🇴', code: 'CO' },
  { country: 'Perú', flag: '🇵🇪', code: 'PE' },
  { country: 'Uruguay', flag: '🇺🇾', code: 'UY' },
  { country: 'Canadá', flag: '🇨🇦', code: 'CA' },
  { country: 'Portugal', flag: '🇵🇹', code: 'PT' },
  { country: 'Otros...', flag: '🏳️', code: 'XX' },
]

// Patrones de pelaje
export const furPatternOptions = [
  'Regular',
  'Rayas',
  'Manchado',
  'Torto',
  'Punto negro',
  'Amarillo brillante',
  'Cebras doradas',
  'Esponja',
  'Siamés',
  'Persa',
  'Maine Coon',
  'Bengal',
  'Scottish Fold',
]

// Profesiones gatunas (20 profesiones)
export const professions = [
  {
    id: 'chef',
    name: 'Chef de comida humana no autorizada',
    level: 3,
    description: 'Cocina excepcional con ingredientes prohibidos',
    icon: '🍽️'
  },
  {
    id: 'guardian-nevera',
    name: 'Guardian de la nevera',
    level: 2,
    description: 'Protege los alimentos de incautos intrusos',
    icon: '🧊'
  },
  {
    id: 'ronroneador-oficial',
    name: 'Ronroneador Oficial de la Casa',
    level: 1,
    description: 'Calibrador emocional certificado',
    icon: '🐱'
  },
  {
    id: 'cazador-de-hormigas',
    name: 'Cazador de Hormigas',
    level: 2,
    description: 'Especialista en presas pequeñas y deliciosas',
    icon: '🐜'
  },
  {
    id: 'desgarrador-de-mantas',
    name: 'Desgarrador de mantas',
    level: 1,
    description: 'Servicio de limpieza estructural',
    icon: '🧶'
  },
  {
    id: 'relojero-gatuno',
    name: 'Relojero Gatuno',
    level: 2,
    description: 'Asegurador de que duermes 8 horas o menos',
    icon: '⏰'
  },
  {
    id: 'guardia-de-calle',
    name: 'Guardia de Calle',
    level: 2,
    description: 'Supervisor de la zona de jardín',
    icon: '🚨'
  },
  {
    id: 'diseñador-de-niveles',
    name: 'Diseñador de Niveles de Supervivencia',
    level: 3,
    description: 'Crea desafíos para gatos curiosos',
    icon: '🎯'
  },
  {
    id: 'terapeuta-felinario',
    name: 'Terapeuta Felinario',
    level: 4,
    description: 'Ayuda a humanos a entender el lenguaje de ronroneo',
    icon: '🧘'
  },
  {
    id: 'contador-de-agujeros',
    name: 'Contador de Agujeros en Cortinas',
    level: 1,
    description: 'Especialista en pequeños espacios',
    icon: '🕳️'
  },
  {
    id: 'conductor-de-cajas',
    name: 'Conductor de Cajas',
    level: 2,
    description: 'Transporte seguro de objetos pequeños',
    icon: '📦'
  },
  {
    id: 'protector-de-muebles',
    name: 'Protector de Muebles',
    level: 1,
    description: 'Aseguro contra arañazos con estilo',
    icon: '🛋️'
  },
  {
    id: 'musico-de-acciones',
    name: 'Músico de Acciones',
    level: 3,
    description: 'Experto en ritmos de patas sobre teclados',
    icon: '🎹'
  },
  {
    id: 'observador-de-ventanas',
    name: 'Observador de Ventanas',
    level: 2,
    description: 'Vigilante constante de la vida exterior',
    icon: '👀'
  },
  {
    id: 'repartidor-de-pelos',
    name: 'Repartidor de Pelos',
    level: 2,
    description: 'Distribuye pelaje por toda la casa',
    icon: '🧶'
  },
  {
    id: 'guardia-de-alarma',
    name: 'Guardia de la Alarma',
    level: 3,
    description: 'Desactiva alertas no autorizadas',
    icon: '🔔'
  },
  {
    id: 'profesor-de-gatitos',
    name: 'Profesor de Gatitos',
    level: 4,
    description: 'Enseña las artes del ronroneo y caza',
    icon: '🎓'
  },
  {
    id: 'cortador-de-unas',
    name: 'Cortador de Uñas Oficial',
    level: 1,
    description: 'Auto-cuidado especializado',
    icon: '✂️'
  },
  {
    id: 'lector-de-ojos',
    name: 'Lector de Ojos Humanos',
    level: 3,
    description: 'Interpreta expresiones de pelos erizados',
    icon: '👀'
  },
  {
    id: 'meditador',
    name: 'Meditador Zen',
    level: 4,
    description: 'Maestro del sonido del ronroneo profundo',
    icon: '🧘‍♂️'
  }
]

// Combos de profesiones
export const professionCombos = [
  {
    condition: ['chef', 'guardian-nevera'],
    result: {
      id: 'maestro-sabotaje',
      name: 'Maestro del Sabotaje de Dietas',
      level: 4,
      description: 'Crea combinaciones imposibles de resistir - ¡Peligro para la salud!',
      icon: '💥'
    }
  },
  {
    condition: ['ronroneador-oficial', 'terapeuta-felinario'],
    result: {
      id: 'medico-chef',
      name: 'Médico-Chef',
      level: 3,
      description: 'Trata desequilibrios gastronómicos con platos de reparación',
      icon: '🩺🍴'
    }
  },
  {
    condition: ['cazador-de-hormigas', 'contador-de-agujeros'],
    result: {
      id: 'explorador-tactico',
      name: 'Explorador Táctico',
      level: 3,
      description: 'Especialista en mapear zonas de acceso',
      icon: '🗺️'
    }
  },
  {
    condition: ['guardia-de-alarma', 'cazador-de-hormigas'],
    result: {
      id: 'guardian-especializado',
      name: 'Guardián Especializado',
      level: 4,
      description: 'Protección total con vista panorámica',
      icon: '🛡️'
    }
  },
  {
    condition: ['profesor-de-gatitos', 'ronroneador-oficial'],
    result: {
      id: 'maestro-del-ronroneo',
      name: 'Maestro del Ronroneo',
      level: 4,
      description: 'Enseña el arte del ronroneo contagioso',
      icon: '🔊'
    }
  },
  {
    condition: ['observador-de-ventanas', 'diseñador-de-niveles'],
    result: {
      id: 'vigilante-perpetuo',
      name: 'Vigilante Perpetuo',
      level: 4,
      description: 'Supervisión 24/7 de todo el entorno',
      icon: '👁️‍🗨️'
    }
  },
  {
    condition: ['terapeuta-felinario', 'meditador'],
    result: {
      id: 'terapeuta-zen',
      name: 'Terapeuta Zen',
      level: 4,
      description: 'Calma el estrés con ronroneos medicinales',
      icon: '🧘‍🐱'
    }
  },
  {
    condition: ['relojero-gatuno', 'guardia-de-alarma'],
    result: {
      id: 'cronovigilante',
      name: 'Cronovigilante',
      level: 4,
      description: 'Controla el tiempo y la seguridad simultáneamente',
      icon: '⏳'
    }
  }
]

// Habilidades con sliders
export const skills = [
  {
    id: 'caza',
    name: 'Caza',
    icon: '🎯',
    description: 'Precisión en la captura de presas'
  },
  {
    id: 'agilidad',
    name: 'Agilidad',
    icon: '🐾',
    description: 'Flexibilidad y salto'
  },
  {
    id: 'ronroneo',
    name: 'Ronroneo',
    icon: '😸',
    description: 'Intensidad del ronroneo'
  },
  {
    id: 'sigilo',
    name: 'Sigilo',
    icon: '👣',
    description: 'Capacidad de movimiento silencioso'
  },
  {
    id: 'inteligencia',
    name: 'Inteligencia',
    icon: '🧠',
    description: 'Resolución de problemas'
  },
  {
    id: 'carisma',
    name: 'Carisma',
    icon: '⭐',
    description: 'Magnetismo felino'
  },
  {
    id: 'adaptabilidad',
    name: 'Adaptabilidad',
    icon: '🔄',
    description: 'Ajuste a cambios ambientales'
  },
  {
    id: 'paciencia',
    name: 'Paciencia',
    icon: '⏳',
    description: 'Resistencia en esperas largas'
  }
]

// Horarios de trabajo - Opciones divertidas y claras
export const schedules = [
  { value: 'mañana', label: '🌅 Mañanero (7-14h) - Caza temprano', emoji: '🌅' },
  { value: 'tarde', label: '🌤️ Tardes de siesta (14-21h)', emoji: '🌤️' },
  { value: 'noche', label: '🌙 Nocturno (21-4h) - Vigilancia', emoji: '🌙' },
  { value: 'madrugada', label: '🦉 Madrugador extremo (4-7h)', emoji: '🦉' },
  { value: 'flexible', label: '🕐 Libre/Gatuno (Cuando quiero)', emoji: '🕐' },
  { value: 'siesta-multiple', label: '💤 Siesta múltiple (3 al día)', emoji: '💤' },
  { value: 'guardia-24-7', label: '🏠 Guardia 24/7 (sin descanso)', emoji: '🏠' },
  { value: 'rotativo', label: '🎡 Turno rotativo (hoy sí, mañana no)', emoji: '🎡' },
  { value: 'a-demanda', label: '🛎️ A demanda del humano', emoji: '🛎️' },
  { value: 'siesta-estrategica', label: '🌙 Siesta estratégica nocturna', emoji: '🌙' },
]

// Compatibilidad con otros gatos
export const compatibilityOptions = [
  { value: 'muy-compatible', label: 'Muy compatible', emoji: '💞' },
  { value: 'compatible', label: 'Compatible', emoji: '💕' },
  { value: 'neutral', label: 'Neutral', emoji: '⚖️' },
  { value: 'poco-compatible', label: 'Poco compatible', emoji: '💔' },
  { value: 'no-compatible', label: 'No compatible', emoji: '⛔' },
  { value: 'sociable-extremo', label: 'Sociable extremo', emoji: '🤗' },
  { value: 'solo-humanos', label: 'Solo con humanos', emoji: '🧍' },
  { value: 'con-perros', label: 'Me llevo bien con perros', emoji: '🐶' },
  { value: 'con-gatos', label: 'Me llevo bien con gatos', emoji: '🐱' },
  { value: 'indiferente', label: 'Indiferente total', emoji: '😐' },
  { value: 'drama', label: 'Drama garantizado', emoji: '🎭' },
  { value: 'lobo-solitario', label: 'Lobo solitario', emoji: '🌲' },
]

// Fondos temáticos
export const backgrounds = [
  { value: 'pastel-blue', label: 'Siesta Bajo la Nube', color: '#e6f7ff' },
  { value: 'warm', label: 'Galleta Recién Horneada', color: '#fff8e6' },
  { value: 'meadow', label: 'Jardín de Aromas', color: '#e8f5e9' },
  { value: 'sunset', label: 'Atardecer de Croquetas', color: '#f3e5f5' },
  { value: 'mint', label: 'Menta de Bigotes', color: '#e0f7f1' },
  { value: 'peach', label: 'Durazno Mimoso', color: '#ffe9dc' },
  { value: 'lavender', label: 'Siesta Lavanda', color: '#eee6fb' },
  { value: 'butter', label: 'Mantequilla de Lujo', color: '#fff6d6' },
]

// Medallas
export const medals = [
  { id: 'supervivencia', name: 'Supervivencia', emoji: '🏆', color: 'gold' },
  { id: 'dedicacion', name: 'Dedicación', emoji: '🏅', color: 'gold' },
  { id: 'rapidez', name: 'Rapidez', emoji: '🥇', color: 'silver' },
  { id: 'sabiduria', name: 'Sabiduría', emoji: '🥈', color: 'bronze' },
  { id: 'amor', name: 'Amor', emoji: '💖', color: 'gold' },
  { id: 'silencio', name: 'Silencio', emoji: '🛡️', color: 'silver' },
  { id: 'sabor', name: 'Sabor Único', emoji: '🌶️', color: 'bronze' },
  { id: 'fuerza', name: 'Fuerza', emoji: '💪', color: 'gold' },
  { id: 'belleza', name: 'Belleza', emoji: '✨', color: 'gold' },
  { id: 'coraje', name: 'Coraje', emoji: '⚔️', color: 'bronze' },
  { id: 'gratitude', name: 'Gratitud', emoji: '🙏', color: 'silver' },
  { id: 'noche', name: 'Vigilancia Nocturna', emoji: '🌙', color: 'gold' },
  { id: 'crono', name: 'Crono', emoji: '⌛', color: 'gold' },
  { id: 'punto', name: 'Punto Extra', emoji: '⭐', color: 'silver' },
  { id: 'galleta', name: 'Galleta Dorada', emoji: '🍪', color: 'gold' },
  { id: 'raton', name: 'Ratón de Oro', emoji: '🐭', color: 'bronze' },
  { id: 'lealtad', name: 'Lealtad', emoji: '❤️', color: 'gold' },
  { id: 'pelo', name: 'Pelo Brillante', emoji: '🔗', color: 'silver' },
  { id: 'maullido', name: 'Maullido Perfecto', emoji: '🗣️', color: 'bronze' },
  { id: 'corona', name: 'Rey/Reina de la Casa', emoji: '👑', color: 'gold' },
]

// Niveles de profesión
export const levels = [
  { value: 1, label: 'Principiante', emoji: '🐣' },
  { value: 2, label: 'Intermedio', emoji: '🐔' },
  { value: 3, label: 'Avanzado', emoji: '🦚' },
  { value: 4, label: 'Experto', emoji: '🦁' },
]

// Colores de pelaje
export const furColorOptions = [
  { value: '#8B4513', label: 'Marrón Tostón' },
  { value: '#000000', label: 'Negro Profundo' },
  { value: '#FFFFFF', label: 'Blanco Puro' },
  { value: '#FFD700', label: 'Amarillo Brillante' },
  { value: '#C0C0C0', label: 'Plata' },
  { value: '#FFA500', label: 'Naranja' },
  { value: '#800080', label: 'Púrpura' },
  { value: '#FF69B4', label: 'Rosa' },
  { value: '#228B22', label: 'Verde Esmeralda' },
  { value: '#FF4500', label: 'Rojo Fuego' },
  { value: '#1E90FF', label: 'Azul Cielo' },
  { value: '#9370DB', label: 'Violácea' },
  { value: '#DAA520', label: 'Oro' },
  { value: '#DC143C', label: 'Carmesí' },
  { value: '#20B2AA', label: 'Turquesa' },
]
// ============================================================
// MULTI-MASCOTA · Especies soportadas
// ------------------------------------------------------------
// `professions`, `medals` y `professionCombos` de arriba siguen
// siendo el catálogo del GATO (retrocompatible). Cada especie
// añade sus propios catálogos y textos.
// ============================================================
// Catálogos por especie
const professionsPerro = [
  { id: 'perro-paseador', name: 'Paseador Profesional de Sí Mismo', level: 3, description: 'Sabe exactamente qué esquina huele mejor', icon: '🦴' },
  { id: 'perro-guardian-timbre', name: 'Guardia de Timbre y Cartero', level: 4, description: 'Detecta al cartero a dos cuadras', icon: '🔔' },
  { id: 'perro-cazador-pelota', name: 'Cazador de Pelotas Incansable', level: 3, description: 'Nunca se cansa, nunca se rinde', icon: '🎾' },
  { id: 'perro-chef-sobras', name: 'Chef de Sobras Autorizadas', level: 2, description: 'Especialista en bordes de mesa', icon: '🍖' },
  { id: 'perro-terapeuta-humano', name: 'Terapeuta de Humanos Tristes', level: 4, description: 'Cura con hocico y cola', icon: '💛' },
  { id: 'perro-buzo-multiuso', name: 'Buzo Multiuso de Bajo Presupuesto', level: 2, description: 'Saca de cualquier hueco lo que sea', icon: '🛟' },
  { id: 'perro-sommelier-charco', name: 'Sommelier de Charcos', level: 2, description: 'Cata aguas de toda la cuadra', icon: '💧' },
  { id: 'perro-influencer-parque', name: 'Influencer del Parque', level: 3, description: 'Todos los perros lo saludan', icon: '📸' },
  { id: 'perro-guardian-sofa', name: 'Guardián del Sofá Familiar', level: 2, description: 'Cede asiento solo por premio', icon: '🛋️' },
  { id: 'perro-recolector-palos', name: 'Recolector de Palos Legendarios', level: 1, description: 'Colecciona palos de valor incalculable', icon: '🪵' },
  { id: 'perro-alarma-terremoto', name: 'Alarma Anticipada de Terremotos', level: 3, description: 'Avisa tres segundos antes', icon: '🚨' },
  { id: 'perro-nadador-rescate', name: 'Nadador Rescatista de Juguetes', level: 2, description: 'Rescata todo lo que cae al agua', icon: '🏊' }
]

const professionsAve = [
  { id: 'ave-repetidor-oficial', name: 'Repetidor Oficial de Malas Palabras', level: 3, description: 'Copia lo que no debería', icon: '🗣️' },
  { id: 'ave-guardian-cristal', name: 'Guardia de Ventanas y Cristales', level: 2, description: 'Choca con elegancia', icon: '🪟' },
  { id: 'ave-afinador-melodias', name: 'Afinador de Melodías Prohibidas', level: 4, description: 'Silba el himno equivocado', icon: '🎵' },
  { id: 'ave-sommelier-semillas', name: 'Sommelier de Semillas', level: 2, description: 'Separa semillas por cosecha', icon: '🌰' },
  { id: 'ave-arquitecto-nido', name: 'Arquitecto de Nidos Básicos', level: 3, description: 'Construye con palitos de la cocina', icon: '🪹' },
  { id: 'ave-reloj-alarma', name: 'Reloj Despertador con Plumas', level: 4, description: 'Puntual desde las 5 AM', icon: '⏰' },
  { id: 'ave-despeinador', name: 'Despeinador Profesional de Visitantes', level: 2, description: 'Posado sobre hombros ajenos', icon: '💇' },
  { id: 'ave-publicista', name: 'Publicista de la Ventana', level: 3, description: 'Atrae palomas al vecindario', icon: '📣' },
  { id: 'ave-guardia-jaula', name: 'Guardián de la Puerta de la Jaula', level: 1, description: 'Espera la oportunidad de salir', icon: '🚪' },
  { id: 'ave-critico-cine', name: 'Crítico de Cine para Loros', level: 2, description: 'Opina de todo a todo volumen', icon: '🎬' }
]

const professionsOtro = [
  { id: 'otro-zanahoria', name: 'Catador Oficial de Zanahorias', level: 3, description: 'Distingue cosechas con los bigotes', icon: '🥕' },
  { id: 'otro-tunel', name: 'Excavador de Túneles Definitivos', level: 4, description: 'Reordena el hábitat del jardín', icon: '🕳️' },
  { id: 'otro-saltador', name: 'Saltador de Obstáculos Imaginarios', level: 3, description: 'Hace parkour de la nada', icon: '🐇' },
  { id: 'otro-chef-heno', name: 'Chef de Ensaladas Mínimas', level: 2, description: 'Alta cocina de hoja verde', icon: '🥬' },
  { id: 'otro-mimos', name: 'Especialista en Mimos Silenciosos', level: 4, description: 'Se enamora de todos los humanos', icon: '💛' },
  { id: 'otro-roedor-muebles', name: 'Roedor Certificado de Muebles', level: 2, description: 'Rediseño de sofás en tiempo récord', icon: '🪑' },
  { id: 'otro-brincador-noche', name: 'Brincador Nocturno de Jaula', level: 3, description: 'Jamás duerme cuando se debe', icon: '🌙' },
  { id: 'otro-guardia-gato', name: 'Guardia Personal Contra el Gato', level: 3, description: 'Convive en tensión diplomática', icon: '🐱' },
  { id: 'otro-peinador', name: 'Estilista de Tazones de Agua', level: 1, description: 'Tira el agua, la reordena', icon: '💧' },
  { id: 'otro-investigador', name: 'Investigador de Cajas Misteriosas', level: 2, description: 'Nada se cierra del todo', icon: '📦' }
]

// ── Hurón: carnívoro juguetón, escarbador profesional ──
const professionsHuron = [
  { id: 'huron-escarbador', name: 'Escarbador Certificado de Sofás', level: 4, description: 'Encuentra el hueco que nadie sabía que existía', icon: '🕳️' },
  { id: 'huron-ladron-calcetines', name: 'Ladrón de Calcetines Impares', level: 3, description: 'Nunca los devuelve, siempre los esconde', icon: '🧦' },
  { id: 'huron-escalador', name: 'Escalador de Piernas Humanas', level: 3, description: 'Sube sin pedir permiso', icon: '🧗' },
  { id: 'huron-inspector-cajones', name: 'Inspector de Cajones Abiertos', level: 2, description: 'Revisa todo lo que quede a su altura', icon: '🗄️' },
  { id: 'huron-guardia-comida', name: 'Guardia de la Comida del Gato', level: 4, description: 'Come primero, pregunta después', icon: '🍗' },
  { id: 'huron-cazador-juguetes', name: 'Cazador de Juguetes de Goma', level: 3, description: 'Los entierra debajo de la alfombra', icon: '🎾' },
  { id: 'huron-acrobata', name: 'Acróbata de Repisas', level: 4, description: 'Duerme en lugares imposibles', icon: '🤸' },
  { id: 'huron-sonador', name: 'Ronroneador de Batalla', level: 2, description: 'Hace ruido mientras duerme', icon: '💤' },
  { id: 'huron-explorador-tuneles', name: 'Explorador de Túneles de Manga', level: 3, description: 'Entra y sale a toda velocidad', icon: '🪄' },
  { id: 'huron-bebe-agua', name: 'Especialista en Volcar el Bebedero', level: 2, description: 'El agua sabe mejor en el piso', icon: '💧' }
]

// ── Lagarto / Reptil: sol, camuflaje y paciencia infinita ──
const professionsLagarto = [
  { id: 'lagarto-camuflaje', name: 'Maestro del Camuflaje Invisible', level: 4, description: 'Estaba ahí desde hace tres horas', icon: '🫥' },
  { id: 'lagarto-termorregulador', name: 'Especialista en Tomar Sol', level: 3, description: 'Batería solar con patas', icon: '☀️' },
  { id: 'lagarto-cazador-grillos', name: 'Cazador de Grillos Fugitivos', level: 4, description: 'Precisión de lengua milimétrica', icon: '🦗' },
  { id: 'lagarto-guardia-roca', name: 'Guardián de la Roca Favorita', level: 2, description: 'Nadie toca su piedra', icon: '🪨' },
  { id: 'lagarto-observador', name: 'Observador Inmóvil Profesional', level: 3, description: 'Puede mirar la nada por horas', icon: '👁️' },
  { id: 'lagarto-paciencia', name: 'Meditador de Arena Caliente', level: 3, description: 'Zen absoluto bajo la lámpara', icon: '🧘' },
  { id: 'lagarto-muda', name: 'Artista de la Muda Perfecta', level: 2, description: 'Deja su traje como trofeo', icon: '🐍' },
  { id: 'lagarto-escapista', name: 'Escapista de Terrario Nivel Dios', level: 4, description: 'Abre lo que no debería poder abrir', icon: '🚪' },
  { id: 'lagarto-rey-sol', name: 'Rey/Reina del Punto Más Caliente', level: 3, description: 'Monopoliza la lámpara', icon: '👑' },
  { id: 'lagarto-critico-comida', name: 'Crítico de Insectos Frescos', level: 2, description: 'Rechaza lo que no se mueve', icon: '🪲' }
]

const medalsHuron = [
  { id: 'huron-travieso', name: 'Travieso Profesional', emoji: '😈', color: 'gold' },
  { id: 'huron-tunel', name: 'Rey de las Madrigueras', emoji: '🕳️', color: 'bronze' },
  { id: 'huron-persecucion', name: 'Persecución Infinita', emoji: '🌀', color: 'silver' },
  { id: 'huron-escondite', name: 'Escondite Maestro', emoji: '🎩', color: 'gold' },
  { id: 'huron-dormilon', name: 'Siesta de 18 Horas', emoji: '💤', color: 'bronze' },
  { id: 'huron-ladron', name: 'Ladrón de Calcetines', emoji: '🧦', color: 'silver' },
  { id: 'huron-cariñoso', name: 'Ronroneo de Batalla', emoji: '💛', color: 'gold' },
  { id: 'huron-corona', name: 'Emperador/Emperatriz del Caos', emoji: '👑', color: 'gold' }
]

const medalsLagarto = [
  { id: 'lagarto-camuflaje', name: 'Camuflaje Legendario', emoji: '🫥', color: 'gold' },
  { id: 'lagarto-sol', name: 'Adorador del Sol', emoji: '☀️', color: 'gold' },
  { id: 'lagarto-lengua', name: 'Lengua Veloz', emoji: '👅', color: 'bronze' },
  { id: 'lagarto-muda', name: 'Muda Perfecta', emoji: '🐍', color: 'silver' },
  { id: 'lagarto-paciencia', name: 'Paciencia de Piedra', emoji: '🧘', color: 'silver' },
  { id: 'lagarto-roca', name: 'Dueño de la Roca', emoji: '🪨', color: 'bronze' },
  { id: 'lagarto-postura', name: 'Postura de Rey/Reina', emoji: '👑', color: 'gold' },
  { id: 'lagarto-escapista', name: 'Escapista Insólito', emoji: '🚪', color: 'silver' }
]

const combosHuron = [
  {
    condition: ['huron-escarbador', 'huron-ladron-calcetines'],
    result: { id: 'huron-combo-caos', name: 'Combo: Caos Doméstico Total', icon: '🃏', level: 4 }
  },
  {
    condition: ['huron-escalador', 'huron-acrobata'],
    result: { id: 'huron-combo-acrobata', name: 'Combo: Circo de Repisas', icon: '🎪', level: 4 }
  }
]

const combosLagarto = [
  {
    condition: ['lagarto-camuflaje', 'lagarto-termorregulador'],
    result: { id: 'lagarto-combo-invisible', name: 'Combo: Piedra con Patas', icon: '🪨', level: 4 }
  },
  {
    condition: ['lagarto-cazador-grillos', 'lagarto-muda'],
    result: { id: 'lagarto-combo-invitado', name: 'Combo: Cazador de Inquilinos', icon: '🏆', level: 4 }
  }
]
const medalsPerro = [
  { id: 'perro-lealtad', name: 'Lealtad Incondicional', emoji: '❤️', color: 'gold' },
  { id: 'perro-olfato', name: 'Olfato Legendario', emoji: '👃', color: 'bronze' },
  { id: 'perro-cola', name: 'Cola Incansable', emoji: '🌀', color: 'silver' },
  { id: 'perro-guardia', name: 'Guardián del Hogar', emoji: '🛡️', color: 'gold' },
  { id: 'perro-premio', name: 'Mejor de la Clase', emoji: '🏅', color: 'silver' },
  { id: 'perro-comida', name: 'Devorador de Croquetas', emoji: '🍖', color: 'bronze' },
  { id: 'perro-paseo', name: 'Rey del Paseo', emoji: '🦮', color: 'gold' },
  { id: 'perro-carino', name: 'Lamida Maestra', emoji: '💋', color: 'silver' },
  { id: 'perro-valor', name: 'Valor Canino', emoji: '⚔️', color: 'bronze' },
  { id: 'perro-corona', name: 'Rey/Reina del Parque', emoji: '👑', color: 'gold' }
]

const medalsAve = [
  { id: 'ave-melodia', name: 'Melodía Perfecta', emoji: '🎶', color: 'gold' },
  { id: 'ave-plumaje', name: 'Plumaje de Ensueño', emoji: '🪶', color: 'silver' },
  { id: 'ave-mimico', name: 'Mímico Sobresaliente', emoji: '🗣️', color: 'bronze' },
  { id: 'ave-vuelo', name: 'Vuelo Acrobático', emoji: '🕊️', color: 'gold' },
  { id: 'ave-prodigio', name: 'Prodigio de la Ventana', emoji: '⭐', color: 'silver' },
  { id: 'ave-semillas', name: 'Coleccionista de Semillas', emoji: '🌰', color: 'bronze' },
  { id: 'ave-dominante', name: 'Dominante del Comedor', emoji: '👑', color: 'gold' },
  { id: 'ave-gratitud', name: 'Gratitud Plumífera', emoji: '🙏', color: 'silver' }
]

const medalsOtro = [
  { id: 'otro-suavidad', name: 'Suavidad Suprema', emoji: '☁️', color: 'gold' },
  { id: 'otro-tunel', name: 'Tunelador Maestro', emoji: '🕳️', color: 'bronze' },
  { id: 'otro-zanahoria', name: 'Zanahoria de Oro', emoji: '🥕', color: 'gold' },
  { id: 'otro-saltos', name: 'Saltador Estrella', emoji: '⭐', color: 'silver' },
  { id: 'otro-caja', name: 'Amigo de las Cajas', emoji: '📦', color: 'bronze' },
  { id: 'otro-corazon', name: 'Corazón de Mantequilla', emoji: '💙', color: 'gold' },
  { id: 'otro-rey', name: 'Rey/Reina de la Casa', emoji: '👑', color: 'gold' }
]

const combosPerro = [
  {
    condition: ['perro-cazador-pelota', 'perro-paseador'],
    result: { id: 'perro-combo-atleta', name: 'Combo: Atleta del Parque', icon: '🏆', level: 4 }
  },
  {
    condition: ['perro-terapeuta-humano', 'perro-guardian-timbre'],
    result: { id: 'perro-combo-heroe', name: 'Combo: Héroe de Dos Patas', icon: '🦸', level: 4 }
  }
]

const combosAve = [
  {
    condition: ['ave-repetidor-oficial', 'ave-afinador-melodias'],
    result: { id: 'ave-combo-cantante', name: 'Combo: Cantante Controversial', icon: '🎤', level: 4 }
  },
  {
    condition: ['ave-arquitecto-nido', 'ave-sommelier-semillas'],
    result: { id: 'ave-combo-chef-nido', name: 'Combo: Chef con Nido Propio', icon: '🍽️', level: 4 }
  }
]

const combosOtro = [
  {
    condition: ['otro-tunel', 'otro-saltador'],
    result: { id: 'otro-combo-parkour', name: 'Combo: Parkour de Jardín', icon: '🏅', level: 4 }
  },
  {
    condition: ['otro-chef-heno', 'otro-zanahoria'],
    result: { id: 'otro-combo-gourmet', name: 'Combo: Gourmet Vegano', icon: '🥗', level: 4 }
  }
]

// Accesos por especie
export const speciesProfessions = {
  gato: professions,
  perro: professionsPerro,
  ave: professionsAve,
  otro: professionsOtro,
  huron: professionsHuron,
  lagarto: professionsLagarto
}

export const speciesMedals = {
  gato: medals,
  perro: medalsPerro,
  ave: medalsAve,
  otro: medalsOtro,
  huron: medalsHuron,
  lagarto: medalsLagarto
}

export const speciesCombos = {
  gato: professionCombos,
  perro: combosPerro,
  ave: combosAve,
  otro: combosOtro,
  huron: combosHuron,
  lagarto: combosLagarto
}

export const DEFAULT_SPECIES = 'gato'

export const isValidSpecies = (value) =>
  species.some(s => s.value === value)

// Devuelve metadatos + catálogos de una especie (con fallback a gato)
export const getSpeciesData = (value) => {
  const id = isValidSpecies(value) ? value : DEFAULT_SPECIES
  const meta = species.find(s => s.value === id) || species[0]
  return {
    ...meta,
    id,
    professions: speciesProfessions[id],
    medals: speciesMedals[id],
    combos: speciesCombos[id],
    // Motor dinámico por especie (con fallback a gato)
    talentOptions: speciesTalentOptions[id] || speciesTalentOptions.gato,
    giftOptions: speciesGiftOptions[id] || speciesGiftOptions.gato,
    breedOptions: (breedOptions && breedOptions[id]) || (breedOptions && breedOptions.gato) || [],
    foodOptions: speciesFoodOptions[id] || speciesFoodOptions.gato,
    levelTitles: speciesLevelTitles[id] || speciesLevelTitles.gato
  }
}

// Obtiene el emoji representativo de la especie (para badges)
export const getSpeciesEmoji = (value) => getSpeciesData(value).emoji

// Obtiene la etiqueta de credencial por especie
export const getCredentialLabel = (value) => getSpeciesData(value).credentialLabel

// ============================================================
// AMPLIACIÓN · opciones divertidas y campos nuevos
// ============================================================

// ── Salario: sugerencias divertidas (el emoji lo pone la especie) ──
export const salaryPresets = [
  { value: '🐾 $1.2K', label: 'Aprendiz: $1.2K' },
  { value: '🐾 $1.8K', label: 'Junior: $1.8K' },
  { value: '🐾 $2.5K', label: 'Semi-senior: $2.5K' },
  { value: '🐾 $3.2K', label: 'Senior: $3.2K' },
  { value: '🐾 $4.5K', label: 'Jefe de siestas: $4.5K' },
  { value: '🐾 $6.0K', label: 'CEO de la casa: $6.0K' },
  { value: '🐾 $9.9K', label: 'Dueño del sofá: $9.9K' },
  { value: '🐾 2 latitas', label: 'Pago en especie: 2 latitas' }
]

// ── Horarios extra (se suman a los 5 existentes) ──
export const scheduleExtras = [
  { value: 'siesta-multiple', label: '💤 Siesta múltiple (3 al día)' },
  { value: 'guardia-24-7', label: '🏠 Guardia 24/7 (sin descanso)' },
  { value: 'rotativo', label: '🎡 Turno rotativo (hoy sí, mañana no)' },
  { value: 'a-demanda', label: '🛎️ A demanda del humano' },
  { value: 'siesta-estrategica', label: '🌙 Siesta estratégica nocturna' }
]

// ── Compatibilidad extra con otros animales ──
export const compatibilityExtras = [
  { value: 'Sociable extremo', label: 'Sociable extremo', emoji: '🤗' },
  { value: 'Solo con humanos', label: 'Solo con humanos', emoji: '🧍' },
  { value: 'Me llevo bien con perros', label: 'Me llevo bien con perros', emoji: '🐶' },
  { value: 'Me llevo bien con gatos', label: 'Me llevo bien con gatos', emoji: '🐱' },
  { value: 'Indiferente total', label: 'Indiferente total', emoji: '😐' },
  { value: 'Drama garantizado', label: 'Drama garantizado', emoji: '🎭' },
  { value: 'Lobo solitario', label: 'Lobo solitario', emoji: '🌲' }
]

// ── Fondos nuevos con nombres divertidos ──
export const backgroundExtras = [
  { value: 'mint', label: 'Menta de Bigotes', color: '#e0f7f1' },
  { value: 'peach', label: 'Durazno Mimoso', color: '#ffe9dc' },
  { value: 'lavender', label: 'Siesta Lavanda', color: '#eee6fb' },
  { value: 'butter', label: 'Mantequilla de Lujo', color: '#fff6d6' }
]

// ── Raza por especie (el usuario también puede escribir la suya) ──
export const breedOptions = {
  gato: [
    'Común Europeo', 'Siamés', 'Persa', 'Maine Coon', 'Bengal', 'Scottish Fold',
    'Ragdoll', 'Azul Ruso', 'Sphynx', 'Naranja de barrio', 'Gato de azotea', 'Tricolor legendario'
  ],
  perro: [
    'Mestizo', 'Labrador', 'Golden Retriever', 'Caniche', 'Bulldog Francés', 'Beagle',
    'Pastor Alemán', 'Border Collie', 'Salchicha', 'Chihuahua', 'Setter Irlandés', 'Perro de la calle con estilo'
  ],
  ave: [
    'Loro Amazónico', 'Cotorra Argentina', 'Periquito Australiano', 'Ninfa', 'Agapornis',
    'Guacamayo', 'Canario', 'Loro gris africano', 'Loro charlatán', 'Ave de patio con carácter'
  ],
  otro: [
    'Conejo Enano', 'Conejo Belier', 'Cobaya', 'Hámster Sirio', 'Hurón',
    'Chinchilla', 'Erizo', 'Conejo de Angora', 'Cobaya de pelo largo', 'Conejo doméstico'
  ],
  huron: [
    'Hurón Sable', 'Hurón Albino', 'Hurón Panda', 'Hurón Plateado', 'Hurón Chocolate',
    'Hurón Canela', 'Hurón Angora', 'Hurón de criadero con pedigree'
  ],
  lagarto: [
    'Gecko Leopardo', 'Pogona (Dragón Barbudo)', 'Iguana Verde', 'Camaleón Velado',
    'Uromastyx', 'Tortuga de Tierra', 'Serpiente del Maíz', 'Axolote', 'Gecko Crestado', 'Lagartija de pared'
  ]
}

// ── Alimento preferido ──
export const favoriteFoodOptions = [
  'Croquetas de gourmet', 'Latita de atún', 'Pollo hervido', 'Zanahoria crocante',
  'Semillas de girasol', 'Yogur natural', 'Sobras de la mesa', 'Hierba fresca',
  'Galletitas mágicas', 'Heno tostado', 'Nuggets de pollo', 'Salchicha escondida'
]

// ── Nivel de cazador ──
export const hunterLevelOptions = [
  { value: 'sedentario', label: '🛋️ Sedentario profesional', stars: 1 },
  { value: 'aprendiz', label: '🐾 Aprendiz de caza', stars: 2 },
  { value: 'experto', label: '🎯 Experto de emboscada', stars: 3 },
  { value: 'maestro', label: '🏆 Maestro del acecho', stars: 4 },
  { value: 'legendario', label: '👑 Legendario: no vista, no oído', stars: 5 }
]

// ── Regalos que trae a casa ──
export const giftOptions = [
  { value: 'pajaros', label: 'Pájaros', emoji: '🐦' },
  { value: 'ratones', label: 'Ratones', emoji: '🐭' },
  { value: 'lagartijos', label: 'Lagartijos', emoji: '🦎' },
  { value: 'polillas', label: 'Polillas', emoji: '🦋' },
  { value: 'medias', label: 'Medias', emoji: '🧦' },
  { value: 'juguetes', label: 'Juguetes robados', emoji: '🧸' },
  { value: 'hojas', label: 'Hojas secas', emoji: '🍂' },
  { value: 'piedras', label: 'Piedras', emoji: '🪨' },
  { value: 'palos', label: 'Palos', emoji: '🪵' },
  { value: 'tela', label: 'Tela del sofá', emoji: '🧶' }
]


// ── Etiquetas y opciones dinámicas por especie ──────────────
export const speciesLabels = {
  huron: {
    credentialLabel: 'Credencial de Hurón',
    credentialSubtitle: 'Credencial de Hurón de Caos Certificado',
    levelWord: 'Huronesco',
    funText: 'listo para desarmar el sofá otra vez',
    defaultAlias: '🦦 Bandido',
    salaryHint: 'Ej: 🦦 $2.8K — entre travesuras y premios de carne',
    talentLabel: 'Nivel de escarbador',
    talentShort: 'Escarbador',
    talentIcon: '🕳️',
    giftsLabel: 'Cosas que esconde por la casa',
    giftsShort: 'Botín',
    giftsIcon: '🧦',
    placeholders: {
      name: 'Nombre del hurón',
      alias: 'Ej: Bandido, Miga',
      breed: 'Ej: Hurón Sable',
      food: 'Ej: Pollo crudo',
      location: 'Ciudad (ej: Córdoba)'
    }
  },
  lagarto: {
    credentialLabel: 'Credencial Reptiliana',
    credentialSubtitle: 'Credencial Reptiliana de Sangre Fría y Estilo Caliente',
    levelWord: 'Reptiliano',
    funText: 'listo para no moverse en cuatro horas',
    defaultAlias: '🦎 Gecko',
    salaryHint: 'Ej: 🦎 $1.9K — entre sol y grillos frescos',
    talentLabel: 'Nivel de camuflaje',
    talentShort: 'Camuflaje',
    talentIcon: '🫥',
    giftsLabel: 'Trofeos de terrario',
    giftsShort: 'Trofeos',
    giftsIcon: '🪨',
    placeholders: {
      name: 'Nombre del reptil',
      alias: 'Ej: Gecko, Drako',
      breed: 'Ej: Gecko Leopardo',
      food: 'Ej: Grillos vivos',
      location: 'Ciudad (ej: Mendoza)'
    }
  },  gato: {
    credentialLabel: 'Credencial Felina',
    credentialSubtitle: 'Credencial Felina de Alta Exigencia',
    levelWord: 'Gatuno',
    funText: 'listo para el sueño de 8 horas',
    defaultAlias: '🐱 Michi',
    salaryHint: 'Ej: 🐱 $2.5K — entre siestas y latitas',
    talentLabel: 'Nivel de cazador',
    talentShort: 'Cazador',
    talentIcon: '🎯',
    giftsLabel: 'Regalos que trae a casa',
    giftsShort: 'Regalos',
    giftsIcon: '🎁',
    placeholders: {
      name: 'Nombre del gato',
      alias: 'Ej: Pelusa, Minino',
      breed: 'Ej: Siamés',
      food: 'Ej: Latita de atún',
      location: 'Ciudad (ej: Buenos Aires)'
    }
  },
  perro: {
    credentialLabel: 'Credencial Perruna',
    credentialSubtitle: 'Credencial Perruna de Servicio Activo',
    levelWord: 'Perruno',
    funText: 'listo para el paseo de las 7',
    defaultAlias: '🐶 Firulais',
    salaryHint: 'Ej: 🐶 $3.0K — entre paseos y premios',
    talentLabel: 'Nivel de guardián/rastreador',
    talentShort: 'Guardián',
    talentIcon: '🛡️',
    giftsLabel: 'Trofeos que trae del paseo',
    giftsShort: 'Trofeos',
    giftsIcon: '🦴',
    placeholders: {
      name: 'Nombre del perro',
      alias: 'Ej: Firulais, Toby',
      breed: 'Ej: Labrador',
      food: 'Ej: Croquetas de gourmet',
      location: 'Ciudad (ej: Rosario)'
    }
  },
  ave: {
    credentialLabel: 'Credencial Plumífera',
    credentialSubtitle: 'Credencial Plumífera de Alta Fidelidad',
    levelWord: 'Plumífero',
    funText: 'listo para repetir tu nombre 40 veces',
    defaultAlias: '🦜 Kiwi',
    salaryHint: 'Ej: 🦜 $2.2K — entre semillas y siestas',
    talentLabel: 'Nivel de cantor/imitador',
    talentShort: 'Cantor',
    talentIcon: '🎵',
    giftsLabel: 'Travesuras que hace',
    giftsShort: 'Travesuras',
    giftsIcon: '🔥',
    placeholders: {
      name: 'Nombre del ave',
      alias: 'Ej: Kiwi, Pico',
      breed: 'Ej: Cotorra Argentina',
      food: 'Ej: Semillas de girasol',
      location: 'Ciudad (ej: Córdoba)'
    }
  },
  otro: {
    credentialLabel: 'Credencial de Mascota',
    credentialSubtitle: 'Credencial de Mascota con Carácter',
    levelWord: 'Mascota',
    funText: 'listo para mordisquear la merienda',
    defaultAlias: '🐰 Buni',
    salaryHint: 'Ej: 🐰 $2.0K — entre zanahorias y siestas',
    talentLabel: 'Nivel de explorador/saltador',
    talentShort: 'Explorador',
    talentIcon: '🐇',
    giftsLabel: 'Cosas que esconde',
    giftsShort: 'Tesoros',
    giftsIcon: '🧺',
    placeholders: {
      name: 'Nombre de tu mascota',
      alias: 'Ej: Buni, Copito',
      breed: 'Ej: Conejo Enano',
      food: 'Ej: Zanahoria crocante',
      location: 'Ciudad (ej: La Plata)'
    }
  }
}

// ── Niveles de talento por especie ──────────────────────────
export const speciesTalentOptions = {
  huron: [
    { value: 'dormilon', label: '💤 Dormilón de 18 horas', stars: 1 },
    { value: 'curioso', label: '👀 Curioso profesional', stars: 2 },
    { value: 'escarbador', label: '🕳️ Escarbador avanzado', stars: 3 },
    { value: 'acrobata', label: '🤸 Acróbata de repisas', stars: 4 },
    { value: 'legendario', label: '👑 Leyenda del caos doméstico', stars: 5 }
  ],
  lagarto: [
    { value: 'piedra', label: '🪨 Modo piedra total', stars: 1 },
    { value: 'observador', label: '👁️ Observador silencioso', stars: 2 },
    { value: 'camuflado', label: '🫥 Camuflaje intermedio', stars: 3 },
    { value: 'cazador', label: '👅 Cazador de precisión', stars: 4 },
    { value: 'legendario', label: '🏆 Dragón de terrario', stars: 5 }
  ],  gato: [
    { value: 'sedentario', label: '🛋️ Sedentario profesional', stars: 1 },
    { value: 'aprendiz', label: '🐾 Aprendiz de caza', stars: 2 },
    { value: 'experto', label: '🎯 Experto de emboscada', stars: 3 },
    { value: 'maestro', label: '🏆 Maestro del acecho', stars: 4 },
    { value: 'legendario', label: '👑 Legendario: no visto, no oído', stars: 5 }
  ],
  perro: [
    { value: 'dormilon', label: '🛋️ Guardián de sofá', stars: 1 },
    { value: 'cachorro', label: '🐶 Cachorro curioso', stars: 2 },
    { value: 'vigilante', label: '👂 Vigilante del timbre', stars: 3 },
    { value: 'rastreador', label: '👃 Rastreador experto', stars: 4 },
    { value: 'legendario', label: '🏅 Leyenda del barrio', stars: 5 }
  ],
  ave: [
    { value: 'silencioso', label: '🤫 Silencioso total', stars: 1 },
    { value: 'balbuceo', label: '🐣 Balbuceo inicial', stars: 2 },
    { value: 'cantor', label: '🎶 Cantor del barrio', stars: 3 },
    { value: 'imitador', label: '🗣️ Imitador de risas', stars: 4 },
    { value: 'legendario', label: '👑 Leyenda del vecindario', stars: 5 }
  ],
  otro: [
    { value: 'timido', label: '🫣 Tímido explorador', stars: 1 },
    { value: 'curioso', label: '🔍 Curioso de turno', stars: 2 },
    { value: 'saltarin', label: '⛹️ Saltarín ágil', stars: 3 },
    { value: 'tunelador', label: '🕳️ Tunelador experto', stars: 4 },
    { value: 'legendario', label: '👑 Leyenda del jardín', stars: 5 }
  ]
}

// ── Regalos / travesuras por especie ────────────────────────
export const speciesGiftOptions = {
  huron: [
    { value: 'calcetines', label: 'Calcetines robados', emoji: '🧦' },
    { value: 'juguetes-goma', label: 'Juguetes de goma', emoji: '🎾' },
    { value: 'llaves', label: 'Llaves escondidas', emoji: '🔑' },
    { value: 'papel', label: 'Papel arrugado', emoji: '📄' },
    { value: 'medias', label: 'Medias del humano', emoji: '🧦' },
    { value: 'comida-gato', label: 'Comida del gato', emoji: '🍗' },
    { value: 'peluches', label: 'Peluches secuestrados', emoji: '🧸' },
    { value: 'bolsas', label: 'Bolsas de plástico', emoji: '🛍️' },
    { value: 'toallas', label: 'Toallas del baño', emoji: '🧺' },
    { value: 'tapones', label: 'Tapones de botella', emoji: '🍾' }
  ],
  lagarto: [
    { value: 'muda-piel', label: 'Muda de piel perfecta', emoji: '🐍' },
    { value: 'grillo-fugitivo', label: 'Grillo fugitivo', emoji: '🦗' },
    { value: 'roca-favorita', label: 'Roca favorita', emoji: '🪨' },
    { value: 'ramita', label: 'Ramita estratégica', emoji: '🌿' },
    { value: 'cascara-huevo', label: 'Cáscara de huevo', emoji: '🥚' },
    { value: 'flor-comestible', label: 'Flor comestible', emoji: '🌺' },
    { value: 'arena', label: 'Arena reordenada', emoji: '🏖️' },
    { value: 'tenebrio', label: 'Tenebrio escapado', emoji: '🪲' },
    { value: 'sombra', label: 'La sombra perfecta', emoji: '🌑' },
    { value: 'calor', label: 'El punto más caliente', emoji: '☀️' }
  ],  gato: [
    { value: 'pajaros', label: 'Pájaros', emoji: '🐦' },
    { value: 'ratones', label: 'Ratones', emoji: '🐭' },
    { value: 'lagartijos', label: 'Lagartijos', emoji: '🦎' },
    { value: 'polillas', label: 'Polillas', emoji: '🦋' },
    { value: 'medias', label: 'Medias', emoji: '🧦' },
    { value: 'juguetes', label: 'Juguetes robados', emoji: '🧸' },
    { value: 'hojas', label: 'Hojas secas', emoji: '🍂' },
    { value: 'piedras', label: 'Piedras', emoji: '🪨' },
    { value: 'palos', label: 'Palos', emoji: '🪵' },
    { value: 'tela', label: 'Tela del sofá', emoji: '🧶' }
  ],
  perro: [
    { value: 'palos', label: 'Palos legendarios', emoji: '🪵' },
    { value: 'pelotas', label: 'Pelotas mordidas', emoji: '🎾' },
    { value: 'zapatillas', label: 'Zapatillas ajenas', emoji: '👟' },
    { value: 'calcetines', label: 'Calcetines', emoji: '🧦' },
    { value: 'huesos', label: 'Huesos enterrados', emoji: '🦴' },
    { value: 'piedras', label: 'Piedras del parque', emoji: '🪨' },
    { value: 'ramas', label: 'Ramas enormes', emoji: '🌿' },
    { value: 'juguetes', label: 'Juguetes destrozados', emoji: '🧸' },
    { value: 'comida', label: 'Comida del vecino', emoji: '🍖' },
    { value: 'barro', label: 'Barro de calidad', emoji: '🪣' }
  ],
  ave: [
    { value: 'semillas', label: 'Semillas caídas', emoji: '🌰' },
    { value: 'plumas', label: 'Plumas ajenas', emoji: '🪶' },
    { value: 'tapas', label: 'Tapas de botella', emoji: '🍾' },
    { value: 'migas', label: 'Migas de galleta', emoji: '🍪' },
    { value: 'papelitos', label: 'Papelitos rotos', emoji: '📄' },
    { value: 'clips', label: 'Clips y tornillos', emoji: '📎' },
    { value: 'cables', label: 'Cables mordisqueados', emoji: '🔌' },
    { value: 'anillos', label: 'Anillos brillantes', emoji: '💍' },
    { value: 'sonidos', label: 'Sonidos imitados', emoji: '🔔' },
    { value: 'frutas', label: 'Trozos de fruta', emoji: '🍎' }
  ],
  otro: [
    { value: 'zanahorias', label: 'Zanahorias robadas', emoji: '🥕' },
    { value: 'hojas', label: 'Hojas favoritas', emoji: '🍃' },
    { value: 'ramitas', label: 'Ramitas', emoji: '🌿' },
    { value: 'carton', label: 'Cartón mordido', emoji: '📦' },
    { value: 'heno', label: 'Heno escondido', emoji: '🌾' },
    { value: 'medias', label: 'Medias arrastradas', emoji: '🧦' },
    { value: 'flores', label: 'Flores del jardín', emoji: '🌸' },
    { value: 'piedritas', label: 'Piedritas', emoji: '🪨' },
    { value: 'papel', label: 'Papel arrugado', emoji: '📜' },
    { value: 'tuneles', label: 'Túneles secretos', emoji: '🕳️' }
  ]
}

// ── Razas y alimentos por especie ───────────────────────────
export const speciesBreedOptions = breedOptions

export const speciesFoodOptions = {
  // Hurones: carnívoros estrictos (sin verduras ni semillas)
  huron: [
    'Pollo crudo', 'Pavo molido', 'Hígado de pollo', 'Salmón fresco', 'Huevo cocido',
    'Kibble de hurón', 'Conejo molido', 'Corazón de pollo', 'Pescado blanco', 'Premio de carne liofilizada'
  ],
  // Reptiles: insectívoros, herbívoros u omnívoros según variedad
  lagarto: [
    'Grillos vivos', 'Tenebrios', 'Cucarachas dubia', 'Gusanos de seda', 'Zophobas',
    'Hojas verdes', 'Flores comestibles', 'Calcio en polvo', 'Fruta picada', 'Gel de fruta para geckos'
  ],  // Lista estrictamente gatuna: sin zanahoria, semillas ni heno
  gato: [
    'Croquetas de gourmet', 'Latita de atún', 'Pollo hervido', 'Salmón fresco',
    'Sobras de la mesa', 'Hígado en salsa', 'Yogur natural', 'Atún al natural',
    'Pescado blanco', 'Galletitas mágicas', 'Hierba gatera', 'Leche de gato'
  ],
  perro: ['Croquetas de gourmet', 'Hueso de juguete', 'Pollo hervido', 'Salchicha escondida', 'Sobras de la mesa', 'Premios de entrenamiento', 'Yogur natural', 'Zanahoria crocante', 'Arroz con pollo', 'Helado robado'],
  ave: ['Semillas de girasol', 'Trocitos de fruta', 'Mijo', 'Pan integral', 'Nueces', 'Zanahoria rallada', 'Huevo cocido', 'Galleta de ave', 'Brotes frescos', 'Manzana picada'],
  otro: ['Zanahoria crocante', 'Heno tostado', 'Lechuga fresca', 'Manzana picada', 'Hojas de diente de león', 'Pepino', 'Perejil', 'Avena', 'Frambuesas', 'Apio']
}

// ── Especies (metadatos completos) ──────────────────────────
export const DEFAULT_SPECIES_ID = 'gato'

export const species = [
  {
    value: 'gato',
    label: 'Gato',
    emoji: '🐱',
    ...speciesLabels.gato
  },
  {
    value: 'perro',
    label: 'Perro',
    emoji: '🐶',
    ...speciesLabels.perro
  },
  {
    value: 'ave',
    label: 'Ave / Loro',
    emoji: '🦜',
    ...speciesLabels.ave
  },
  {
    value: 'huron',
    label: 'Hurón',
    emoji: '🦦',
    ...speciesLabels.huron
  },
  {
    value: 'lagarto',
    label: 'Lagarto / Reptil',
    emoji: '🦎',
    ...speciesLabels.lagarto
  },  {
    value: 'otro',
    label: 'Conejo / Otra mascota',
    emoji: '🐰',
    ...speciesLabels.otro
  }
]


// ── Títulos del nivel de logros por especie ─────────────────
export const speciesLevelTitles = {
  huron: {
    base: 'Hurón Novato',
    curious: 'Hurón Curioso',
    apprentice: 'Aprendiz de Travesuras',
    pro: 'Profesional del Caos',
    expert: 'Experto Escarbador',
    master: 'Gran Maestro Bandido'
  },
  lagarto: {
    base: 'Reptil Novato',
    curious: 'Reptil Curioso',
    apprentice: 'Aprendiz de Camuflaje',
    pro: 'Profesional de Piedra',
    expert: 'Experto Solar',
    master: 'Gran Maestro Reptiliano'
  },  gato: {
    base: 'Gatito Novato',
    curious: 'Gatito Curioso',
    apprentice: 'Aprendiz de Bigotes',
    pro: 'Profesional Ronroneante',
    expert: 'Experto Felino',
    master: 'Gran Maestro Gatuno'
  },
  perro: {
    base: 'Cachorro Novato',
    curious: 'Cachorro Curioso',
    apprentice: 'Aprendiz de Correa',
    pro: 'Profesional Ladrador',
    expert: 'Experto Canino',
    master: 'Gran Maestro Perruno'
  },
  ave: {
    base: 'Pichón Novato',
    curious: 'Pichón Curioso',
    apprentice: 'Aprendiz de Pico',
    pro: 'Profesional Cantor',
    expert: 'Experto Plumífero',
    master: 'Gran Maestro Alado'
  },
  otro: {
    base: 'Bebé Novato',
    curious: 'Explorador Curioso',
    apprentice: 'Aprendiz de Saltos',
    pro: 'Profesional Curioso',
    expert: 'Experto Saltarín',
    master: 'Gran Maestro del Jardín'
  }
}
// ── Adjetivo de especialidades por especie ──────────────────
export const speciesSpecialtyWord = {
  gato: 'felinas',
  perro: 'caninas',
  ave: 'aladas',
  huron: 'huroniles',
  lagarto: 'reptilianas',
  otro: 'de mascota'
}
// ============================================================
// RASGOS PROPIOS · sugerencias de características por especie
// Se guardan en este dispositivo (localStorage) y quedan listas
// para enviarse a revisión de catálogo sin tocar la BD.
// ============================================================
export const SUGERENCIAS_KEY = 'patitascv_sugerencias_rasgos'
export const RASGO_MAX_LARGO = 60
export const RASGO_MAX_POR_ESPECIE = 8

// Sanitiza un texto libre: sin control chars, sin etiquetas, acotado
export function limpiarRasgo(texto) {
  return String(texto ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/<[^>]*>/g, ' ')   // quita etiquetas completas, no sólo los signos
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, RASGO_MAX_LARGO)
}

// Lee el mapa { especie: [{ id, texto, creadoEn }] } del dispositivo
export function leerSugerenciasRasgos() {
  try {
    if (typeof localStorage === 'undefined') return {}
    const raw = localStorage.getItem(SUGERENCIAS_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    return parsed
  } catch {
    return {}
  }
}

// Rasgos guardados para una especie concreta (siempre array)
export function cargarSugerenciasEspecie(especie) {
  const id = getSpeciesData(especie).id
  const mapa = leerSugerenciasRasgos()
  const lista = Array.isArray(mapa[id]) ? mapa[id] : []
  return lista
    .filter((r) => r && typeof r.texto === 'string')
    .map((r) => ({ id: String(r.id || r.texto), texto: limpiarRasgo(r.texto), creadoEn: r.creadoEn || null }))
    .filter((r) => r.texto.length > 0)
    .slice(0, RASGO_MAX_POR_ESPECIE)
}

// Guarda (o devuelve el existente) un rasgo para la especie activa
export function guardarSugerenciaEspecie(especie, texto) {
  const id = getSpeciesData(especie).id
  const limpio = limpiarRasgo(texto)
  if (!limpio) return { ok: false, error: 'Escribí una característica breve.', rasgos: cargarSugerenciasEspecie(id) }

  const mapa = leerSugerenciasRasgos()
  const actuales = Array.isArray(mapa[id]) ? mapa[id] : []
  const yaExiste = actuales.some((r) => limpiarRasgo(r?.texto).toLowerCase() === limpio.toLowerCase())

  if (yaExiste) {
    return { ok: true, repetido: true, error: null, rasgos: cargarSugerenciasEspecie(id) }
  }
  if (actuales.length >= RASGO_MAX_POR_ESPECIE) {
    return { ok: false, error: `Llegaste al máximo de ${RASGO_MAX_POR_ESPECIE} rasgos guardados para esta especie.`, rasgos: cargarSugerenciasEspecie(id) }
  }

  const nuevo = {
    id: `rasgo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    texto: limpio,
    creadoEn: new Date().toISOString()
  }

  try {
    mapa[id] = [...actuales, nuevo]
    localStorage.setItem(SUGERENCIAS_KEY, JSON.stringify(mapa))
    return { ok: true, repetido: false, error: null, rasgo: nuevo, rasgos: cargarSugerenciasEspecie(id) }
  } catch {
    return { ok: false, error: 'No se pudo guardar en este dispositivo.', rasgos: cargarSugerenciasEspecie(id) }
  }
}

// Elimina un rasgo guardado por id
export function eliminarSugerenciaEspecie(especie, rasgoId) {
  const id = getSpeciesData(especie).id
  const mapa = leerSugerenciasRasgos()
  const actuales = Array.isArray(mapa[id]) ? mapa[id] : []
  mapa[id] = actuales.filter((r) => String(r?.id) !== String(rasgoId))
  try {
    localStorage.setItem(SUGERENCIAS_KEY, JSON.stringify(mapa))
  } catch {
    // modo privado: seguimos con el estado en memoria
  }
  return cargarSugerenciasEspecie(id)
}

// Payload listo para un futuro endpoint de revisión (no envía nada todavía)
export function payloadSugerenciaRasgo(especie, texto) {
  const data = getSpeciesData(especie)
  return {
    especie: data.id,
    etiqueta_especie: data.label,
    credential_label: data.credentialLabel,
    texto: limpiarRasgo(texto),
    creado_en: new Date().toISOString(),
    origen: 'usuario'
  }
}
