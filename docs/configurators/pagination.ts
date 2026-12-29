import type { ConfiguratorSchema } from '../.vitepress/theme/configurator'

/** The configurator of the Pagination page: how many pages, which show, and the page at first. */
export const pagination = {
  component: 'Pagination',
  from: 'pagination',
  className: 'pages',
  controls: [
    {
      kind: 'range',
      name: 'pageCount',
      label: 'Pages',
      min: 10,
      max: 50,
      step: 1,
      default: 20,
      // Without it there is one page: it is always written, so the code is what the preview is.
      target: { prop: 'pageCount', always: true },
    },
    {
      kind: 'range',
      name: 'page',
      label: 'The page at first',
      min: 1,
      max: 10,
      step: 1,
      default: 1,
      target: { prop: 'defaultPage' },
    },
    {
      kind: 'range',
      name: 'siblings',
      label: 'Pages on each side of it',
      min: 0,
      max: 3,
      step: 1,
      default: 1,
      target: { prop: 'siblings' },
    },
    {
      kind: 'range',
      name: 'boundaries',
      label: 'Pages always at the ends',
      min: 0,
      max: 3,
      step: 1,
      default: 1,
      target: { prop: 'boundaries' },
    },
    {
      kind: 'switch',
      name: 'disabled',
      label: 'Disabled',
      default: false,
      target: { prop: 'disabled' },
    },
  ],
} satisfies ConfiguratorSchema
