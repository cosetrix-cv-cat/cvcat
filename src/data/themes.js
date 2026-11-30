// ============================================================
// PatitasCV — Catálogo de temas de la interfaz (Capa A)
// ------------------------------------------------------------
// ⚠️ La tarjeta del CV (.cv-card) es la CAPA B y NO usa estos
// temas: permanece siempre clara e imprimible.
//
// Cada tema define 4 valores de acento + metadatos para el selector.
// Los valores deben coincidir con los bloques [data-theme="..."]
// de src/index.css (esa es la fuente de verdad visual).
//
// Además, PALETTES reúne las 20 paletas de color que se exponen
// como temas de la interfaz (día / noche) y como tonos de las
// piezas exportables (PDF A4 y tarjetas PNG / JPG).
// ============================================================

// Temas históricos: se conservan para no romper la selección
// guardada en dispositivos que ya usaban PatitasCV.
const LEGACY_THEMES = [
  {
    id: 'indigo',
    label: 'Índigo',
    emoji: '🟣',
    description: 'El clásico de PatitasCV',
    accent: '#5775D0',
    accentNight: '#8FA6F5',
    onAccent: '#FFFFFF'
  },
  {
    id: 'sunset',
    label: 'Sunset',
    emoji: '🌅',
    description: 'Atardecer cálido',
    accent: '#E8613C',
    accentNight: '#FF8A64',
    onAccent: '#FFFFFF'
  },
  {
    id: 'luigi',
    label: 'Luigi',
    emoji: '🟢',
    description: 'Verde primo',
    accent: '#3FA34D',
    accentNight: '#6FD07F',
    onAccent: '#FFFFFF'
  },
  {
    id: 'viola',
    label: 'Viola',
    emoji: '💜',
    description: 'Violeta premium',
    accent: '#7C4DFF',
    accentNight: '#A98BFF',
    onAccent: '#FFFFFF'
  },
  {
    id: 'aguacate',
    label: 'Aguacate',
    emoji: '🥑',
    description: 'Botánico cremoso',
    accent: '#7A9A3E',
    accentNight: '#A6C464',
    onAccent: '#FFFFFF'
  },
  {
    id: 'hibisco',
    label: 'Hibisco',
    emoji: '🌺',
    description: 'Rosa flor',
    accent: '#E75A7C',
    accentNight: '#FF8FAC',
    onAccent: '#FFFFFF'
  },
  {
    id: 'rosaroja',
    label: 'Rosa Roja',
    emoji: '🌹',
    description: 'Rojo intenso',
    accent: '#C0392B',
    accentNight: '#F07A66',
    onAccent: '#FFFFFF'
  },
  {
    id: 'celeste',
    label: 'Celeste',
    emoji: '🌤️',
    description: 'Cielo limpio',
    accent: '#2D9BD6',
    accentNight: '#6BC4F0',
    onAccent: '#FFFFFF'
  },
  {
    id: 'mango',
    label: 'Mango',
    emoji: '🥭',
    description: 'Tropical y luminoso',
    accent: '#F2A100',
    accentNight: '#FFC24D',
    onAccent: '#3A2600' // ⚠️ texto OSCURO: blanco no alcanza contraste AA
  },
  {
    id: 'otono',
    label: 'Otoño',
    emoji: '🍂',
    description: 'Terracota y ámbar',
    accent: '#B5651D',
    accentNight: '#E09A5A',
    onAccent: '#FFFFFF'
  }
]

// ============================================================
// 20 PALETAS · tokens de interfaz + tokens de exportación
// ------------------------------------------------------------
// `sheet` alimenta .pdf-sheet--<id> (variables --ps-*)
// `share` alimenta las tarjetas PNG / JPG (variables --sc-*)
// Los tonos claros están pensados para imprimir: texto oscuro
// sobre papel pastel, sin degradados ni transparencias.
// Contraste verificado AA: acento claro vs blanco ≥ 4.5,
// acento nocturno vs #12141A ≥ 4.5.
// ============================================================
export const PALETTES = [
  {
    id: 'burnt-copper',
    label: 'Burnt Copper',
    emoji: '🍂',
    description: 'Cobre tostado, cálido y terroso',
    accent: '#A6501E',
    accentHover: '#8C4216',
    accentGradientEnd: '#D08A5C',
    accentSoft: '#FBEFE6',
    onAccent: '#FFFFFF',
    accentNight: '#E09A6A',
    accentNightHover: '#C97F4C',
    accentNightGradientEnd: '#F2BC96',
    accentNightSoft: '#33231A',
    onAccentNight: '#12141A',
    sheet: {
      page1: '#FDF0E7', page2: '#FAE2D3', page3: '#FEF6EF',
      frame: '#D9A17A', frame2: '#F0D6C2',
      ink: '#3B2415', muted: '#7C5B45',
      accent: '#A6501E', accent2: '#C9743F',
      cardBorder: '#F0D6C2',
      ribbon1: '#AF5926', ribbon2: '#A36237', onRibbon: '#FFFFFF'
    },
    share: { bg: '#FDF1E9', bg2: '#F9E3D4', soft: '#7C5B45' }
  },
  {
    id: 'amethyst',
    label: 'Amethyst',
    emoji: '💜',
    description: 'Amatista profunda y serena',
    accent: '#6A3FB5',
    accentHover: '#57319A',
    accentGradientEnd: '#9B78D6',
    accentSoft: '#F4EFFC',
    onAccent: '#FFFFFF',
    accentNight: '#B79BF0',
    accentNightHover: '#9C7BDC',
    accentNightGradientEnd: '#D3C1F8',
    accentNightSoft: '#2A2145',
    onAccentNight: '#12141A',
    sheet: {
      page1: '#F6F0FF', page2: '#ECE2FB', page3: '#FAF6FF',
      frame: '#C4B0E8', frame2: '#E0D3F5',
      ink: '#2C1F47', muted: '#61527F',
      accent: '#6A3FB5', accent2: '#8B63D8',
      cardBorder: '#E0D3F5',
      ribbon1: '#7B4FCB', ribbon2: '#845BC3', onRibbon: '#FFFFFF'
    },
    share: { bg: '#F6F0FF', bg2: '#ECE2FB', soft: '#61527F' }
  },
  {
    id: 'teal-ocean',
    label: 'Teal Ocean',
    emoji: '🌊',
    description: 'Verde azulado de mar abierto',
    accent: '#0E6E6E',
    accentHover: '#0A5A5A',
    accentGradientEnd: '#4FA3A3',
    accentSoft: '#E6F6F6',
    onAccent: '#FFFFFF',
    accentNight: '#5FC7C7',
    accentNightHover: '#45AFAF',
    accentNightGradientEnd: '#8EDDDD',
    accentNightSoft: '#16302F',
    onAccentNight: '#12141A',
    sheet: {
      page1: '#E9F8F8', page2: '#D6F0F0', page3: '#F2FBFA',
      frame: '#9FD3D3', frame2: '#CDE8E6',
      ink: '#10312F', muted: '#4C7370',
      accent: '#0E6E6E', accent2: '#2E9494',
      cardBorder: '#CDE8E6',
      ribbon1: '#147C7C', ribbon2: '#267D7D', onRibbon: '#FFFFFF'
    },
    share: { bg: '#E9F8F8', bg2: '#D6F0F0', soft: '#4C7370' }
  },
  {
    id: 'cyber-lime',
    label: 'Cyber Lime',
    emoji: '⚡',
    description: 'Lima eléctrica de pantalla',
    accent: '#4E6600',
    accentHover: '#3F5300',
    accentGradientEnd: '#8FAF2E',
    accentSoft: '#F5FAE2',
    onAccent: '#FFFFFF',
    accentNight: '#C4E05A',
    accentNightHover: '#ABC842',
    accentNightGradientEnd: '#DCF07F',
    accentNightSoft: '#2A3310',
    onAccentNight: '#1A2400',
    sheet: {
      page1: '#F8FCE8', page2: '#EEF7D2', page3: '#FBFDF2',
      frame: '#C6DB8E', frame2: '#E2EFC2',
      ink: '#28300E', muted: '#5D6B3A',
      accent: '#4E6600', accent2: '#7FA61F',
      cardBorder: '#E2EFC2',
      ribbon1: '#7FA61F', ribbon2: '#9CC23F', onRibbon: '#1F2A06'
    },
    share: { bg: '#F8FCE8', bg2: '#EEF7D2', soft: '#5D6B3A' }
  },
  {
    id: 'dusty-rose',
    label: 'Dusty Rose',
    emoji: '🌷',
    description: 'Rosa empolvado, calmo y elegante',
    accent: '#A64B63',
    accentHover: '#8C3C52',
    accentGradientEnd: '#C98A9B',
    accentSoft: '#FBEDF0',
    onAccent: '#FFFFFF',
    accentNight: '#E79AAF',
    accentNightHover: '#D28096',
    accentNightGradientEnd: '#F2BFCC',
    accentNightSoft: '#3A1E27',
    onAccentNight: '#12141A',
    sheet: {
      page1: '#FDF1F3', page2: '#F9E2E7', page3: '#FEF7F8',
      frame: '#E3B4C0', frame2: '#F2D6DD',
      ink: '#3B1E26', muted: '#7D5763',
      accent: '#A64B63', accent2: '#C27086',
      cardBorder: '#F2D6DD',
      ribbon1: '#AD546D', ribbon2: '#9B5F6F', onRibbon: '#FFFFFF'
    },
    share: { bg: '#FDF1F3', bg2: '#F9E2E7', soft: '#7D5763' }
  },
  {
    id: 'champagne-gold',
    label: 'Champagne Gold',
    emoji: '🥂',
    description: 'Dorado burbujeante y sobrio',
    accent: '#8A6A1F',
    accentHover: '#745718',
    accentGradientEnd: '#B8973F',
    accentSoft: '#FBF6E9',
    onAccent: '#FFFFFF',
    accentNight: '#E3C169',
    accentNightHover: '#CBA74A',
    accentNightGradientEnd: '#F0D898',
    accentNightSoft: '#332A14',
    onAccentNight: '#241B00',
    sheet: {
      page1: '#FCF8EE', page2: '#F7EED8', page3: '#FEFBF3',
      frame: '#DCC891', frame2: '#F0E3C4',
      ink: '#38300F', muted: '#6F6242',
      accent: '#8A6A1F', accent2: '#B08C3A',
      cardBorder: '#F0E3C4',
      ribbon1: '#B08C3A', ribbon2: '#C7A855', onRibbon: '#2B2408'
    },
    share: { bg: '#FCF8EE', bg2: '#F7EED8', soft: '#6F6242' }
  },
  {
    id: 'royal-sapphire',
    label: 'Royal Sapphire',
    emoji: '💎',
    description: 'Azul zafiro de joyería',
    accent: '#1F4CA8',
    accentHover: '#193F8C',
    accentGradientEnd: '#5A82D8',
    accentSoft: '#EDF2FE',
    onAccent: '#FFFFFF',
    accentNight: '#7FA6F0',
    accentNightHover: '#648DDE',
    accentNightGradientEnd: '#A9C4F7',
    accentNightSoft: '#1B2438',
    onAccentNight: '#12141A',
    sheet: {
      page1: '#EEF3FE', page2: '#DEE8FD', page3: '#F5F8FF',
      frame: '#A8C0EC', frame2: '#D3E0F7',
      ink: '#14203D', muted: '#4E5F80',
      accent: '#1F4CA8', accent2: '#3F6FD1',
      cardBorder: '#D3E0F7',
      ribbon1: '#2A5AC0', ribbon2: '#426DC7', onRibbon: '#FFFFFF'
    },
    share: { bg: '#EEF3FE', bg2: '#DEE8FD', soft: '#4E5F80' }
  },
  {
    id: 'midnight-emerald',
    label: 'Midnight Emerald',
    emoji: '🌲',
    description: 'Esmeralda nocturna, bosque profundo',
    accent: '#0F5B47',
    accentHover: '#0B4939',
    accentGradientEnd: '#2F8669',
    accentSoft: '#E7F5EF',
    onAccent: '#FFFFFF',
    accentNight: '#5FC6A9',
    accentNightHover: '#46AF92',
    accentNightGradientEnd: '#93DCC5',
    accentNightSoft: '#14302A',
    onAccentNight: '#12141A',
    sheet: {
      page1: '#E9F6F1', page2: '#D6EDE4', page3: '#F2FAF6',
      frame: '#9CCBB8', frame2: '#C9E6DA',
      ink: '#102B24', muted: '#4B6E62',
      accent: '#0F5B47', accent2: '#2E7E66',
      cardBorder: '#C9E6DA',
      ribbon1: '#146A54', ribbon2: '#2D7D63', onRibbon: '#FFFFFF'
    },
    share: { bg: '#E9F6F1', bg2: '#D6EDE4', soft: '#4B6E62' }
  },
  {
    id: 'sunset-coral',
    label: 'Sunset Coral',
    emoji: '🌅',
    description: 'Coral de atardecer sobre el mar',
    accent: '#B4442F',
    accentHover: '#9A3927',
    accentGradientEnd: '#DE7A62',
    accentSoft: '#FCEFE9',
    onAccent: '#FFFFFF',
    accentNight: '#F09A80',
    accentNightHover: '#D97F63',
    accentNightGradientEnd: '#F5BA9F',
    accentNightSoft: '#3A231C',
    onAccentNight: '#12141A',
    sheet: {
      page1: '#FDF0EB', page2: '#FADFD5', page3: '#FEF6F2',
      frame: '#E8AE97', frame2: '#F3D3C5',
      ink: '#3A1B13', muted: '#7C5245',
      accent: '#B4442F', accent2: '#D46A50',
      cardBorder: '#F3D3C5',
      ribbon1: '#BC4E36', ribbon2: '#A45B47', onRibbon: '#FFFFFF'
    },
    share: { bg: '#FDF0EB', bg2: '#FADFD5', soft: '#7C5245' }
  },
  {
    id: 'arctic-ice',
    label: 'Arctic Ice',
    emoji: '❄️',
    description: 'Hielo ártico, limpio y frío',
    accent: '#1F6A96',
    accentHover: '#18577C',
    accentGradientEnd: '#5E9CC4',
    accentSoft: '#EAF5FB',
    onAccent: '#FFFFFF',
    accentNight: '#7FC4E8',
    accentNightHover: '#64ADD4',
    accentNightGradientEnd: '#A9DBF2',
    accentNightSoft: '#162A36',
    onAccentNight: '#12141A',
    sheet: {
      page1: '#EDF8FE', page2: '#DCF0FC', page3: '#F5FBFF',
      frame: '#A6D3EC', frame2: '#CFE7F6',
      ink: '#10293A', muted: '#4C6C80',
      accent: '#1F6A96', accent2: '#3F8FBC',
      cardBorder: '#CFE7F6',
      ribbon1: '#2976A6', ribbon2: '#38769C', onRibbon: '#FFFFFF'
    },
    share: { bg: '#EDF8FE', bg2: '#DCF0FC', soft: '#4C6C80' }
  },
  {
    id: 'warm-tangerine',
    label: 'Naranja Crema',
    emoji: '🍊',
    description: 'Naranja crema de tangerina',
    accent: '#A14D00',
    accentHover: '#9F4C00',
    accentGradientEnd: '#8E4400',
    accentSoft: '#FFF2E6',
    onAccent: '#FFFFFF',
    accentNight: '#FF7A00',
    accentNightHover: '#FF8D24',
    accentNightGradientEnd: '#FF8F29',
    accentNightSoft: '#3A2517',
    onAccentNight: '#12141A',
    sheet: {
      page1: '#FFF8EF', page2: '#FFE4C7', page3: '#FFFCF8',
      frame: '#FFD09D', frame2: '#FFECD8',
      ink: '#1F1D2B', muted: '#706D6E',
      accent: '#A14D00', accent2: '#A8580D',
      cardBorder: '#FFEBD5',
      ribbon1: '#B55700', ribbon2: '#99652E', onRibbon: '#FFFFFF'
    },
    share: { bg: '#FFF8EF', bg2: '#FFE4C7', soft: '#706D6E' }
  },
  {
    id: 'aqua-mint',
    label: 'Aguamarina Menta',
    emoji: '🐚',
    description: 'Aguamarina fresca de menta',
    accent: '#0E7C70',
    accentHover: '#0D7065',
    accentGradientEnd: '#0C6D63',
    accentSoft: '#E8F8F6',
    onAccent: '#FFFFFF',
    accentNight: '#14B8A6',
    accentNightHover: '#35C2B2',
    accentNightGradientEnd: '#3AC3B4',
    accentNightSoft: '#142F31',
    onAccentNight: '#12141A',
    sheet: {
      page1: '#F8FFFE', page2: '#E6FFFB', page3: '#FCFFFF',
      frame: '#C7FAF0', frame2: '#EEFFFC',
      ink: '#0B3D3B', muted: '#607573',
      accent: '#0E7C70', accent2: '#1A7D72',
      cardBorder: '#ECFFFC',
      ribbon1: '#0E7F73', ribbon2: '#4B7970', onRibbon: '#FFFFFF'
    },
    share: { bg: '#F8FFFE', bg2: '#E6FFFB', soft: '#607573' }
  },
  {
    id: 'raspberry-pink',
    label: 'Rosa Frambuesa',
    emoji: '🫐',
    description: 'Frambuesa viva y jugosa',
    accent: '#B23673',
    accentHover: '#AE3571',
    accentGradientEnd: '#9D3065',
    accentSoft: '#FDEDF5',
    onAccent: '#FFFFFF',
    accentNight: '#EC4899',
    accentNightHover: '#EF62A7',
    accentNightGradientEnd: '#EF65A9',
    accentNightSoft: '#371D2F',
    onAccentNight: '#12141A',
    sheet: {
      page1: '#FFF9FB', page2: '#FCE7F3', page3: '#FFFCFD',
      frame: '#FCCFE7', frame2: '#FDEEF7',
      ink: '#6D0D3F', muted: '#896577',
      accent: '#B23673', accent2: '#B7437C',
      cardBorder: '#FDEDF6',
      ribbon1: '#C63C81', ribbon2: '#93637D', onRibbon: '#FFFFFF'
    },
    share: { bg: '#FFF9FB', bg2: '#FCE7F3', soft: '#896577' }
  },
  {
    id: 'soft-lavender',
    label: 'Lavanda Suave',
    emoji: '💜',
    description: 'Lavanda de campo, suave',
    accent: '#734CCC',
    accentHover: '#714AC8',
    accentGradientEnd: '#6543B4',
    accentSoft: '#F3EFFE',
    onAccent: '#FFFFFF',
    accentNight: '#956BF7',
    accentNightHover: '#A480F8',
    accentNightGradientEnd: '#A683F8',
    accentNightSoft: '#27203E',
    onAccentNight: '#12141A',
    sheet: {
      page1: '#FAF9FF', page2: '#EDE9FE', page3: '#FDFCFF',
      frame: '#E0D5FF', frame2: '#F2F0FE',
      ink: '#5B21B6', muted: '#786498',
      accent: '#734CCC', accent2: '#7C58CF',
      cardBorder: '#F2EFFE',
      ribbon1: '#8055E2', ribbon2: '#776B99', onRibbon: '#FFFFFF'
    },
    share: { bg: '#FAF9FF', bg2: '#EDE9FE', soft: '#786498' }
  },
  {
    id: 'cobalt-sky',
    label: 'Azul Cobalto',
    emoji: '🔷',
    description: 'Cobalto profundo de cielo',
    accent: '#225BD8',
    accentHover: '#225BD8',
    accentGradientEnd: '#1E50BE',
    accentSoft: '#E9EFFD',
    onAccent: '#FFFFFF',
    accentNight: '#4E81EF',
    accentNightHover: '#6793F1',
    accentNightGradientEnd: '#6A95F2',
    accentNightSoft: '#17213C',
    onAccentNight: '#12141A',
    sheet: {
      page1: '#F0F7FF', page2: '#DBEAFE', page3: '#F8FBFF',
      frame: '#A8CEFC', frame2: '#E6F0FE',
      ink: '#0B1F3B', muted: '#636D7A',
      accent: '#225BD8', accent2: '#3266DA',
      cardBorder: '#E2EFFE',
      ribbon1: '#2563EB', ribbon2: '#4373AF', onRibbon: '#FFFFFF'
    },
    share: { bg: '#F0F7FF', bg2: '#DBEAFE', soft: '#636D7A' }
  },
  {
    id: 'warm-sunset',
    label: 'Sunset Cálido',
    emoji: '🌇',
    description: 'Atardecer naranja y dorado',
    accent: '#A6450D',
    accentHover: '#A6450D',
    accentGradientEnd: '#923D0B',
    accentSoft: '#FDEFE7',
    onAccent: '#FFFFFF',
    accentNight: '#EA6113',
    accentNightHover: '#ED7734',
    accentNightGradientEnd: '#ED7A39',
    accentNightSoft: '#36211A',
    onAccentNight: '#12141A',
    sheet: {
      page1: '#FFF8EE', page2: '#FFE3B3', page3: '#FFFCF7',
      frame: '#FBC185', frame2: '#FFEBCA',
      ink: '#3A1A05', muted: '#7A6B60',
      accent: '#A6450D', accent2: '#B1531D',
      cardBorder: '#FFEAC8',
      ribbon1: '#BE4F0F', ribbon2: '#A66017', onRibbon: '#FFFFFF'
    },
    share: { bg: '#FFF8EE', bg2: '#FFE3B3', soft: '#7A6B60' }
  },
  {
    id: 'autumn-maple',
    label: 'Otoño Arce',
    emoji: '🍁',
    description: 'Hoja de arce en rojo y oro',
    accent: '#CA1818',
    accentHover: '#C61818',
    accentGradientEnd: '#B21515',
    accentSoft: '#FBE8E8',
    onAccent: '#FFFFFF',
    accentNight: '#E25757',
    accentNightHover: '#E66F6F',
    accentNightGradientEnd: '#E77272',
    accentNightSoft: '#33161B',
    onAccentNight: '#12141A',
    sheet: {
      page1: '#FFF8EC', page2: '#FFE9CF', page3: '#FFFCF6',
      frame: '#F79B84', frame2: '#FFF0DD',
      ink: '#4E3F0C', muted: '#756E58',
      accent: '#CA1818', accent2: '#D32A2A',
      cardBorder: '#FFEED9',
      ribbon1: '#D71919', ribbon2: '#CE401C', onRibbon: '#FFFFFF'
    },
    share: { bg: '#FFF8EC', bg2: '#FFE9CF', soft: '#756E58' }
  },
  {
    id: 'blue-hibiscus',
    label: 'Hibisco Azul',
    emoji: '🌺',
    description: 'Hibisco rojo con cielo azul',
    accent: '#C61940',
    accentHover: '#C4193F',
    accentGradientEnd: '#AE1638',
    accentSoft: '#FCE8ED',
    onAccent: '#FFFFFF',
    accentNight: '#E84F70',
    accentNightHover: '#EB6884',
    accentNightGradientEnd: '#EC6B87',
    accentNightSoft: '#351622',
    onAccentNight: '#12141A',
    sheet: {
      page1: '#F7FCFF', page2: '#D4F0FF', page3: '#FBFEFF',
      frame: '#A3D4F1', frame2: '#E1F5FF',
      ink: '#3A0714', muted: '#7D6B72',
      accent: '#C61940', accent2: '#D12B50',
      cardBorder: '#E0F4FF',
      ribbon1: '#DD1C47', ribbon2: '#3C789C', onRibbon: '#FFFFFF'
    },
    share: { bg: '#F7FCFF', bg2: '#D4F0FF', soft: '#7D6B72' }
  },
  {
    id: 'crimson-rose',
    label: 'Rosa Roja',
    emoji: '🥀',
    description: 'Rosa carmesí con hojas verdes',
    accent: '#C41E33',
    accentHover: '#C21E32',
    accentGradientEnd: '#AC1A2D',
    accentSoft: '#FCE9EB',
    onAccent: '#FFFFFF',
    accentNight: '#E75064',
    accentNightHover: '#EA697A',
    accentNightGradientEnd: '#EB6C7D',
    accentNightSoft: '#351720',
    onAccentNight: '#12141A',
    sheet: {
      page1: '#FFF7F8', page2: '#FBE3E7', page3: '#FFFBFC',
      frame: '#CF7A85', frame2: '#FCEBEE',
      ink: '#4A0410', muted: '#83656B',
      accent: '#C41E33', accent2: '#CF2F44',
      cardBorder: '#FCEAED',
      ribbon1: '#DD213A', ribbon2: '#A80D22', onRibbon: '#FFFFFF'
    },
    share: { bg: '#FFF7F8', bg2: '#FBE3E7', soft: '#83656B' }
  },
  {
    id: 'tropical-mango',
    label: 'Mango Tropical',
    emoji: '🥭',
    description: 'Mango, sol y hoja tropical',
    accent: '#D10915',
    accentHover: '#C90914',
    accentGradientEnd: '#B80812',
    accentSoft: '#FCE7E8',
    onAccent: '#FFFFFF',
    accentNight: '#EB4F58',
    accentNightHover: '#EE686F',
    accentNightGradientEnd: '#EE6B73',
    accentNightSoft: '#35131A',
    onAccentNight: '#12141A',
    sheet: {
      page1: '#FFF9EC', page2: '#FFEFC2', page3: '#FFFCF6',
      frame: '#FAB773', frame2: '#FFF4D4',
      ink: '#1F4D1F', muted: '#64715E',
      accent: '#D10915', accent2: '#D71C27',
      cardBorder: '#FFF3D1',
      ribbon1: '#E30A17', ribbon2: '#B05900', onRibbon: '#FFFFFF'
    },
    share: { bg: '#FFF9EC', bg2: '#FFEFC2', soft: '#64715E' }
  }
]

// Los temas de la interfaz = históricos + las 20 paletas.
// Así la selección previa sigue siendo válida (retrocompatibilidad)
// y las paletas aparecen en el selector de apariencia.
const PALETTE_THEMES = PALETTES.map(p => ({
  id: p.id,
  label: p.label,
  emoji: p.emoji,
  description: p.description,
  accent: p.accent,
  accentNight: p.accentNight,
  onAccent: p.onAccent
}))

// Ensamblado ADITIVO: históricos primero y luego las 20 paletas.
// Si en el futuro se sumara un catálogo con un id repetido, se conserva
// la primera definición en lugar de descartar o pisar temas existentes.
const THEMES_BY_ID = new Map()
for (const tema of [...LEGACY_THEMES, ...PALETTE_THEMES]) {
  if (!THEMES_BY_ID.has(tema.id)) THEMES_BY_ID.set(tema.id, tema)
}

export const THEMES = [...THEMES_BY_ID.values()]

export const MODES = [
  { id: 'light', label: 'Día', emoji: '☀️' },
  { id: 'dark', label: 'Noche', emoji: '🌙' },
  { id: 'auto', label: 'Auto', emoji: '🌗' }
]

export const DEFAULT_THEME = 'indigo'
export const DEFAULT_MODE = 'auto'

export const STORAGE_KEYS = {
  theme: 'miaucv_theme',
  mode: 'miaucv_mode'
}

export const isValidTheme = (id) => THEMES.some(t => t.id === id)
export const isValidMode = (id) => MODES.some(m => m.id === id)

export const getTheme = (id) =>
  THEMES.find(t => t.id === id) || THEMES.find(t => t.id === DEFAULT_THEME)

// Paleta por id (para exportables). null si no es una paleta nueva.
export const getPalette = (id) => PALETTES.find(p => p.id === id) || null
