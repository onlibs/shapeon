import type { ConfiguratorSchema } from '../.vitepress/theme/configurator'

/**
 * The configurator of the DatePicker page: the shape of a date and the calendar. No language:
 * Uzbek and Russian come with their texts, not `locale`, which Chromium has no Uzbek dates for.
 */
export const datePicker = {
  component: 'DatePicker',
  from: 'date-picker',
  className: 'delivery',
  fixed: { label: 'Delivery' },
  controls: [
    {
      kind: 'select',
      name: 'value',
      label: 'A day at first',
      options: [
        { value: 'none', label: 'None' },
        { value: '2026-12-18', label: '18 December 2026' },
      ],
      default: 'none',
      target: { prop: 'defaultValue' },
    },
    {
      kind: 'select',
      name: 'format',
      label: 'Shape of a date',
      options: [
        { value: 'language', label: 'As the language writes it' },
        { value: 'dd.mm.yyyy', label: '18.12.2026' },
        { value: 'dd/mm/yyyy', label: '18/12/2026' },
        { value: 'yyyy-mm-dd', label: '2026-12-18' },
      ],
      default: 'language',
      target: { prop: 'format' },
    },
    {
      kind: 'select',
      name: 'startOfWeek',
      label: 'A week starts on',
      options: [
        { value: 'language', label: 'The day of the language' },
        { value: 'monday', label: 'Monday' },
        { value: 'sunday', label: 'Sunday' },
      ],
      default: 'language',
      target: { prop: 'startOfWeek', as: { monday: 1, sunday: 0 } },
    },
    {
      kind: 'select',
      name: 'placement',
      label: 'The calendar opens',
      options: ['bottom-start', 'bottom-end', 'top-start', 'top-end'],
      default: 'bottom-start',
      target: { prop: 'placement' },
    },
    {
      kind: 'switch',
      name: 'closeOnSelect',
      label: 'Close once a day is chosen',
      default: true,
      target: { prop: 'closeOnSelect' },
    },
    {
      kind: 'switch',
      name: 'clearable',
      label: 'A button that empties it',
      default: false,
      target: { prop: 'clearable' },
    },
    {
      kind: 'switch',
      name: 'readOnly',
      label: 'Read only',
      default: false,
      target: { prop: 'readOnly' },
    },
    {
      kind: 'switch',
      name: 'disabled',
      label: 'Disabled',
      default: false,
      target: { prop: 'disabled' },
    },
    {
      kind: 'switch',
      name: 'invalid',
      label: 'Invalid',
      default: false,
      target: { prop: 'invalid' },
    },
  ],
} satisfies ConfiguratorSchema
