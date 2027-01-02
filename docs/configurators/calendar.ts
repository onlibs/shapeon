import type { ConfiguratorSchema } from '../.vitepress/theme/configurator'
import { openTag } from '../.vitepress/theme/configurator'
import { listCode, meetings } from './items'

const lists = listCode('events', meetings)

/**
 * The configurator of the Calendar page: the view, where a week starts, the clock, other zones,
 * the events of a day.
 */
export const calendar = {
  component: 'Calendar',
  from: 'calendar',
  className: 'month',
  controls: [
    {
      kind: 'select',
      name: 'view',
      label: 'View',
      options: [
        { value: 'month', label: 'Month' },
        { value: 'week', label: 'Week' },
        { value: 'day', label: 'Day' },
        { value: 'year', label: 'Year' },
      ],
      default: 'month',
      target: { prop: 'defaultView' },
    },
    {
      kind: 'select',
      name: 'startOfWeek',
      label: 'A week starts on',
      options: [
        { value: 'language', label: 'The day of the language' },
        { value: 'sunday', label: 'Sunday' },
        { value: 'monday', label: 'Monday' },
        { value: 'saturday', label: 'Saturday' },
      ],
      default: 'language',
      target: { prop: 'startOfWeek', as: { sunday: 0, monday: 1, saturday: 6 } },
    },
    {
      kind: 'select',
      name: 'hourCycle',
      label: 'Clock',
      options: [
        { value: 'language', label: 'The clock of the language' },
        { value: '12', label: '12 hours' },
        { value: '24', label: '24 hours' },
      ],
      default: 'language',
      target: { prop: 'hourCycle', as: { '12': 12, '24': 24 } },
    },
    {
      kind: 'select',
      name: 'zones',
      label: 'Other time zones (a week, a day)',
      options: [
        { value: 'none', label: 'None' },
        { value: 'york', label: 'New York' },
        { value: 'two', label: 'New York and London' },
      ],
      default: 'none',
      target: {
        prop: 'secondaryTimeZones',
        as: { york: ['America/New_York'], two: ['America/New_York', 'Europe/London'] },
      },
    },
    {
      kind: 'switch',
      name: 'timeZonePicker',
      label: 'A button that picks the time zone',
      default: false,
      target: { prop: 'timeZonePicker' },
    },
    {
      kind: 'range',
      name: 'maxEvents',
      label: 'Events a day shows',
      min: 1,
      max: 6,
      step: 1,
      default: 3,
      target: { prop: 'maxEvents' },
    },
  ],
  template: {
    react: ({ attrs }) =>
      [
        "import { Calendar } from '@shapeon/react/calendar'",
        '',
        ...lists,
        '',
        'export function CalendarExample() {',
        '  return (',
        openTag(
          'Calendar',
          ['events={events}', 'defaultDate="2027-01-05"', ...attrs],
          '    ',
          ' />',
        ),
        '  )',
        '}',
        '',
      ].join('\n'),
    vue: ({ attrs }) =>
      [
        '<script setup lang="ts">',
        "import { Calendar } from '@shapeon/vue/calendar'",
        '',
        ...lists,
        '</script>',
        '',
        '<template>',
        openTag(
          'Calendar',
          [':events="events"', 'default-date="2027-01-05"', ...attrs],
          '  ',
          ' />',
        ),
        '</template>',
        '',
      ].join('\n'),
  },
} satisfies ConfiguratorSchema
