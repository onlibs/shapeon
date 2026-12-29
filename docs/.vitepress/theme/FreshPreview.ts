// A component of a configurator, a new one for each choice of its props: some, such as the value
// at first, are read once. The variables (the style) change the look of the same one. What it
// holds, such as the words of a trigger, is passed on, and only then: a component that gets no
// children may draw parts of its own, as a Pagination does.
import { type Component, defineComponent, h, type PropType } from 'vue'

/** A component given as a prop, such as `as`, is no choice: it is left out of the key. */
const choice = (name: string, value: unknown) => {
  if (name === '' || value === null || typeof value !== 'object') return value
  const { setup, render } = value as { setup?: unknown; render?: unknown }
  return typeof setup === 'function' || typeof render === 'function' ? undefined : value
}

export default defineComponent({
  name: 'FreshPreview',
  inheritAttrs: false,
  props: { of: { type: [Object, Function] as PropType<Component>, required: true } },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        props.of,
        { ...attrs, key: JSON.stringify({ ...attrs, style: undefined }, choice) },
        slots.default ? { default: slots.default } : undefined,
      )
  },
})
