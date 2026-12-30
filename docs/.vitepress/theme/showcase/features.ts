// What Shapeon gives, for the home page, with the bits of code apart from the words, so no HTML
// is written from a string.
export type Bit = string | { code: string }

export interface Feature {
  key: 'parts' | 'access' | 'forms' | 'core' | 'server' | 'language' | 'look' | 'small'
  title: string
  text: Bit[]
}

export const features: Feature[] = [
  {
    key: 'parts',
    title: 'One line, or every part',
    text: [
      'Write ',
      { code: '<Select label="City" :items="cities" />' },
      ' for the usual case. For your own markup, use the parts or the hook.',
    ],
  },
  {
    key: 'access',
    title: 'Accessible by default',
    text: [
      'Focus, keyboard and ARIA come from Zag.js. Labels and errors reach screen readers, and axe runs on every change.',
    ],
  },
  {
    key: 'forms',
    title: 'Plain forms',
    text: [
      'Every control takes a ',
      { code: 'name' },
      ' and sends its value with an ordinary ',
      { code: '<form>' },
      '. Reset works. No form library is needed.',
    ],
  },
  {
    key: 'core',
    title: 'A framework-free core',
    text: [
      'Behaviour lives in a core without a framework. React and Vue render the same DOM from it, and a test compares them.',
    ],
  },
  {
    key: 'server',
    title: 'Server rendering',
    text: [
      'Works in Next.js server components and Nuxt. The content is in the server’s HTML, and hydration gives no warnings.',
    ],
  },
  {
    key: 'language',
    title: 'Your language',
    text: [
      'Every component has its words in English, Uzbek and Russian, or yours, from one place. Dates and numbers follow, also on the server.',
    ],
  },
  {
    key: 'look',
    title: 'A ready look, if you want one',
    text: [
      'The kit is one CSS file, light and dark, with colour themes. Your classes and Tailwind win with no ',
      { code: '!important' },
      '.',
    ],
  },
  {
    key: 'small',
    title: 'Small',
    text: [
      'Every component is its own entry point. What you do not import is not in your bundle, and CI holds each to a size.',
    ],
  },
]

/** The size limits CI holds some components to, minified and brotlied, from .size-limit.json. */
export const sizes = [
  { name: 'Button', kb: 0.97 },
  { name: 'DataTable', kb: 8.96 },
  { name: 'kit.css', kb: 12.96 },
  { name: 'Dialog', kb: 18 },
  { name: 'Select', kb: 32.43 },
]
