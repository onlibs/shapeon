import {
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/file-upload'
import { type Attrs, type Defined, joinIds, keysOf, type Normalize, partsOf, plain } from './attrs'
import { type ControlOptions, controlOptionKeys } from './control'
import type { FieldControl } from './field'
import { type NumberWords, numberShape } from './numbers'
import { en, type Texts } from './texts'

/** Why a file was not taken. */
export type FileProblem =
  | 'FILE_INVALID_TYPE'
  | 'FILE_TOO_LARGE'
  | 'FILE_TOO_SMALL'
  | 'TOO_MANY_FILES'
  | 'FILE_EXISTS'
  | 'FILE_INVALID'

/** A file that was not taken, with every reason. */
export interface FileRejection {
  file: File
  problems: FileProblem[]
}

export interface FileUploadOptions extends ControlOptions {
  /** The files that are taken. Set it together with the change handler to control it. */
  value?: readonly File[] | undefined
  /** Taken at first, when `value` is not set. A form reset returns to it. */
  defaultValue?: readonly File[] | undefined
  /** The kinds of file to take, as for `<input accept>`: `image/*`, `.pdf`, or a list of them. */
  accept?: string | readonly string[] | undefined
  /** How many files at most. Default 1; more than 1 lets the user pick several at once. */
  maxFiles?: number | undefined
  /** The largest file, in bytes. */
  maxFileSize?: number | undefined
  /** The smallest file, in bytes. */
  minFileSize?: number | undefined
  /** On a phone, take a photo with this camera instead of picking a file. */
  capture?: 'user' | 'environment' | undefined
  /** Pick a whole folder. */
  directory?: boolean | undefined
  /** Whether files can be dropped on the drop zone. Default true. */
  allowDrop?: boolean | undefined
  /** The language of the file sizes, as for `Intl.NumberFormat`. Default `en-US`. */
  locale?: string | undefined
}

export const fileUploadOptionKeys: Record<keyof FileUploadOptions, true> =
  /* @__PURE__ */ keysOf<FileUploadOptions>(() => ({
    ...controlOptionKeys,
    value: true,
    defaultValue: true,
    accept: true,
    maxFiles: true,
    maxFileSize: true,
    minFileSize: true,
    capture: true,
    directory: true,
    allowDrop: true,
    locale: true,
  }))

/** Told about every change. */
export interface FileUploadHandlers {
  onFilesChange(files: File[], rejected: FileRejection[]): void
}

export const fileUploadMachine: Machine = machine as Machine

/** A list, also when the app gives something else: a Vue prop can come from anywhere. */
const filesOf = (value: unknown): File[] | undefined =>
  value === undefined
    ? undefined
    : Array.isArray(value)
      ? value.filter((file): file is File => typeof File !== 'undefined' && file instanceof File)
      : []

const rejectionsSeen = /* @__PURE__ */ new WeakMap<object, FileRejection[]>()

/** The same list for the same pick: a new pick, even of the same files, gives a new list. */
const rejectionsOnce = (list: readonly { file: File; errors: string[] }[]): FileRejection[] => {
  const seen = rejectionsSeen.get(list)
  if (seen) return seen
  const made = rejectionsOf(list)
  rejectionsSeen.set(list, made)
  return made
}

const rejectionsOf = (list: readonly { file: File; errors: string[] }[]): FileRejection[] =>
  list.map(({ file, errors }) => ({ file, problems: errors as FileProblem[] }))

/** Options for the engine. The names of the engine stay in this file. */
interface PendingPick {
  accepted?: File[]
  rejected?: never[]
  details?: { acceptedFiles: File[]; rejectedFiles: never[] }
  handlers: FileUploadHandlers
}

const picks = /* @__PURE__ */ new Map<string, PendingPick>()

/** The calls of one pick, told to the app once, after the engine is done with it. */
function picked(id: string, handlers: FileUploadHandlers): PendingPick {
  const known = picks.get(id)
  if (known) return known
  const pick: PendingPick = { handlers }
  picks.set(id, pick)
  queueMicrotask(() => {
    picks.delete(id)
    const { accepted, rejected, details } = pick
    if (!details) return
    pick.handlers.onFilesChange(
      accepted ?? details.acceptedFiles,
      rejectionsOf(rejected ?? details.rejectedFiles),
    )
  })
  return pick
}

export function fileUploadMachineProps(
  id: string,
  options: FileUploadOptions,
  handlers: FileUploadHandlers,
  field: FieldControl | undefined,
  texts: Texts['fileUpload'] = en.fileUpload,
): Defined<EngineProps> {
  const { id: ownId, value, defaultValue, accept, locale: _locale, maxFiles, ...rest } = options
  return {
    ...rest,
    id,
    // A label points at the hidden file input: a click on it opens the picker.
    ids: {
      ...(ownId !== undefined && { hiddenInput: ownId }),
      ...(field && { label: field.labelId, hiddenInput: field.controlId }),
    },
    accept: typeof accept === 'string' ? accept : accept ? [...accept] : undefined,
    maxFiles: maxFiles ?? 1,
    acceptedFiles: filesOf(value),
    defaultAcceptedFiles: filesOf(defaultValue),
    translations: {
      deleteFile: (file: File) => texts.removeFile(file.name),
      itemPreview: (file: File) => file.name,
    },
    // The engine tells a pick in two calls, one per list; in the second the taken files are
    // still those of the app's value, which has not changed yet. They are joined into one.
    onFileAccept: ({ files }: { files: File[] }) => {
      picked(id, handlers).accepted = files
    },
    onFileReject: ({ files }: { files: never[] }) => {
      picked(id, handlers).rejected = files
    },
    onFileChange: (details: { acceptedFiles: File[]; rejectedFiles: never[] }) => {
      picked(id, handlers).details = details
    },
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as unknown as Defined<EngineProps>
}

const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const

/** A size in bytes as text: `512 B`, `1.5 MB`; with the words of a language, `1,5 MB`. */
export function fileSizeText(bytes: number, locale = 'en-US', words?: NumberWords): string {
  let size = Math.max(0, bytes)
  let unit = 0
  while (size >= 1000 && unit < units.length - 1) {
    size /= 1000
    unit += 1
  }
  const text = numberShape(
    locale,
    {
      style: 'unit',
      unit: units[unit],
      // Short is `10 byte` in English; narrow is `10B`, and `10 bayt`, `10 Б` in other languages.
      unitDisplay: unit === 0 ? 'narrow' : 'short',
      maximumFractionDigits: unit === 0 ? 0 : 1,
      // Not in the types of ES2019, which this package is built against.
    } as unknown as Intl.NumberFormatOptions,
    words,
  ).format(size)
  // A space between the number and the unit, as in the other sizes: `10 B`.
  return words ? text : text.replace(/(\d)(\p{L})/u, '$1 $2')
}

/** Why a file was not taken, in a sentence for the user. English by default. */
export function rejectionText(
  rejection: FileRejection,
  options: Pick<FileUploadOptions, 'maxFiles' | 'maxFileSize' | 'minFileSize' | 'locale'>,
  texts: Texts['fileUpload'] = en.fileUpload,
  numbers?: NumberWords,
): string {
  const { locale } = options
  return rejection.problems
    .map((problem) => {
      switch (problem) {
        case 'FILE_INVALID_TYPE':
          return texts.invalidType
        case 'FILE_TOO_LARGE':
          return texts.tooLarge(fileSizeText(options.maxFileSize ?? 0, locale, numbers))
        case 'FILE_TOO_SMALL':
          return texts.tooSmall(fileSizeText(options.minFileSize ?? 0, locale, numbers))
        case 'TOO_MANY_FILES':
          // A Vue attribute without `:` gives the number as text.
          return texts.tooMany(Number(options.maxFiles ?? 1))
        case 'FILE_EXISTS':
          return texts.exists
        default:
          return texts.notTaken
      }
    })
    .join(' ')
}

export interface FileUploadApi<Props = Attrs> {
  /** The files that are taken. */
  files: File[]
  /** The files that were not taken in the last pick, with the reasons. */
  rejected: FileRejection[]
  /** Whether files are being dragged over the drop zone. */
  dragging: boolean
  /** Whether no more files can be added. */
  full: boolean
  /** Opens the browser's file picker. */
  openFilePicker(): void
  /** Takes a file out: the change handler is called. */
  remove(file: File): void
  /** Sets the files: the change handler is called. */
  setFiles(files: readonly File[]): void
  /** Takes every file out. */
  clear(): void
  /** The size of a file as text: `1.5 MB`. */
  sizeText(file: File): string
  /** Why a file was not taken, as text. */
  rejectionText(rejection: FileRejection): string
  /**
   * An address that shows the file in an `<img>`, for a preview. Call the returned function
   * when the preview goes: the address takes memory until then.
   */
  createFileUrl(file: File, done: (url: string) => void): () => void
  getRootProps(): Props
  getLabelProps(): Props
  getDropzoneProps(): Props
  getTriggerProps(): Props
  /** The hidden file input that holds the files for the form. Render it inside the root. */
  getHiddenInputProps(): Props
  getItemGroupProps(): Props
  getItemProps(file: File): Props
  getItemNameProps(file: File): Props
  getItemSizeTextProps(file: File): Props
  getItemPreviewProps(file: File): Props
  getItemPreviewImageProps(file: File, url: string): Props
  getItemDeleteTriggerProps(file: File): Props
  getClearTriggerProps(): Props
}

export function connectFileUpload<Props = Attrs>(
  service: Service,
  options: Pick<FileUploadOptions, 'maxFiles' | 'maxFileSize' | 'minFileSize' | 'locale' | 'form'>,
  normalize: Normalize,
  field: FieldControl | undefined,
  texts: Texts['fileUpload'] = en.fileUpload,
  numbers?: NumberWords,
): FileUploadApi<Props> {
  const api = connect(service, plain)
  const part = partsOf<Props>('file-upload', normalize)
  const item = (file: File) => ({ file })
  return {
    files: api.acceptedFiles,
    rejected: rejectionsOnce(api.rejectedFiles as never[]),
    dragging: api.dragging,
    full: api.maxFilesReached,
    openFilePicker: api.openFilePicker,
    remove: (file) => api.deleteFile(file),
    setFiles: (files) => api.setFiles([...files]),
    clear: api.clearFiles,
    sizeText: (file) => fileSizeText(file.size, options.locale, numbers),
    rejectionText: (rejection) => rejectionText(rejection, options, texts, numbers),
    createFileUrl: api.createFileUrl,
    getRootProps: () => {
      // A file dropped on the list, or anywhere else in the component, is taken as on the zone,
      // where it was lost. Only files: a text or a link dropped there keeps its own way. The zone
      // stops its own drops, so none is taken twice.
      const zone = api.getDropzoneProps() as Record<string, (event: DragEvent) => void>
      const files = (event: DragEvent) =>
        Array.from(event.dataTransfer?.types ?? []).includes('Files')
      return part('root', api.getRootProps(), {
        onDragOver: (event: DragEvent) => files(event) && zone.onDragOver?.(event),
        onDragLeave: zone.onDragLeave,
        onDrop: (event: DragEvent) => files(event) && zone.onDrop?.(event),
      })
    },
    getLabelProps: () => part('label', api.getLabelProps()),
    getDropzoneProps: () => {
      // Not a button: it holds the trigger, a button for the keyboard, and a button in a button
      // is no good for screen readers. Drops and mouse clicks still work on all of it.
      const {
        role: _role,
        tabIndex: _tab,
        'aria-label': _label,
        onKeyDown: _key,
        ...zone
      } = api.getDropzoneProps() as Attrs
      return part('dropzone', zone)
    },
    getTriggerProps: () =>
      part('trigger', api.getTriggerProps(), {
        'aria-describedby': joinIds(field?.describedBy),
      }),
    getHiddenInputProps: () =>
      part('hidden-input', api.getHiddenInputProps(), { form: options.form }),
    getItemGroupProps: () => part('item-group', api.getItemGroupProps()),
    getItemProps: (file) => part('item', api.getItemProps(item(file))),
    getItemNameProps: (file) => part('item-name', api.getItemNameProps(item(file))),
    getItemSizeTextProps: (file) => part('item-size-text', api.getItemSizeTextProps(item(file))),
    getItemPreviewProps: (file) => part('item-preview', api.getItemPreviewProps(item(file))),
    getItemPreviewImageProps: (file, url) =>
      part('item-preview-image', api.getItemPreviewImageProps({ file, url })),
    getItemDeleteTriggerProps: (file) =>
      part('item-delete-trigger', api.getItemDeleteTriggerProps(item(file))),
    getClearTriggerProps: () => part('clear-trigger', api.getClearTriggerProps()),
  }
}

/**
 * Puts the taken files back in the hidden input: the browser's picker writes its own choice
 * there, also when the app refuses it, and a form reset empties it.
 */
export function restoreFileInput(service: Service): void {
  const api = connect(service, plain)
  const input = service.scope.getById<HTMLInputElement>(inputId(service))
  if (!input || typeof DataTransfer === 'undefined') return
  try {
    const transfer = new DataTransfer()
    for (const file of api.acceptedFiles) transfer.items.add(file)
    input.files = transfer.files
  } catch {
    // A browser that does not let a script set the files: the form keeps the browser's own.
  }
}

const inputId = (service: Service) =>
  service.prop('ids')?.hiddenInput ?? `file:${service.prop('id')}:input`

/**
 * The engine empties the input before the picker opens, so that the same file can be picked
 * again; a closed picker would leave the form without the taken files. This puts them back.
 * `cancel` does not bubble: it is heard on the way down. Returns the cleanup.
 *
 * @internal
 */
export function keepFilesOnCancel(service: () => Service): () => void {
  const root = service().scope.getRootNode()
  const restore = (event: Event) => {
    if ((event.target as Element | null)?.id === inputId(service())) restoreFileInput(service())
  }
  root.addEventListener('cancel', restore, true)
  return () => root.removeEventListener('cancel', restore, true)
}
