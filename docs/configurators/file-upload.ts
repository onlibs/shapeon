import type { ConfiguratorSchema } from '../.vitepress/theme/configurator'

/** The configurator of the FileUpload page: which files, how many and how big, and the state. */
export const fileUpload = {
  component: 'FileUpload',
  from: 'file-upload',
  className: 'documents',
  fixed: { label: 'Documents' },
  controls: [
    {
      kind: 'select',
      name: 'accept',
      label: 'Files it takes',
      options: [
        { value: 'any', label: 'Any' },
        { value: 'image/*', label: 'Pictures: image/*' },
        { value: '.pdf', label: 'PDF: .pdf' },
      ],
      default: 'any',
      target: { prop: 'accept' },
    },
    {
      kind: 'range',
      name: 'maxFiles',
      label: 'Files at most',
      min: 1,
      max: 10,
      step: 1,
      default: 1,
      target: { prop: 'maxFiles' },
    },
    {
      kind: 'select',
      name: 'maxFileSize',
      label: 'The largest file',
      options: [
        { value: 'any', label: 'Any size' },
        { value: '1mb', label: '1 MB' },
        { value: '5mb', label: '5 MB' },
      ],
      default: 'any',
      target: { prop: 'maxFileSize', as: { '1mb': 1_000_000, '5mb': 5_000_000 } },
    },
    {
      kind: 'switch',
      name: 'allowDrop',
      label: 'Files can be dropped on it',
      default: true,
      target: { prop: 'allowDrop' },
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
