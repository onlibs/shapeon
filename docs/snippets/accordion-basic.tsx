import { Accordion } from '@shapeon/react/accordion'

const questions = [
  { value: 'delivery', label: 'How long is the delivery?', content: 'Two days in Tashkent.' },
  { value: 'payment', label: 'How can I pay?', content: 'By card or in cash.' },
  { value: 'return', label: 'Can I return an order?', content: 'Within fourteen days.' },
]

export function Questions() {
  return <Accordion items={questions} />
}
