/**
 * Take files: dropped on a zone, or picked with the browser's file picker.
 *
 * @packageDocumentation
 */

import {
  connectFileUpload,
  type FileProblem,
  type FileRejection,
  type FileUploadApi,
  type FileUploadOptions,
  fileUploadMachine,
  fileUploadMachineProps,
  fileUploadOptionKeys,
  type GroupReset,
  inField,
  keepFilesOnCancel,
  missingRoot,
  numberWordsFor,
  restoreFileInput,
  splitFocusAttrs,
  splitProps,
  trackGroupReset,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/react'
import {
  type ComponentPropsWithRef,
  createContext,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { useControlled } from './internal/controlled'
import { FieldContext } from './internal/field-context'
import { type GivenApi, madeIn, optionsOf, useGiven } from './internal/given'
import { isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { useTexts } from './internal/texts'

export type { FileProblem, FileRejection, FileUploadApi, FileUploadOptions }

export interface UseFileUploadOptions extends FileUploadOptions {
  /** Called with the files that are taken, and those that were not, with the reasons. */
  onValueChange?: ((files: File[], details: { rejected: FileRejection[] }) => void) | undefined
}

/** State and attributes of a file upload, for your own markup. */
export type UseFileUploadReturn = FileUploadApi<HTMLAttributes<HTMLElement>>

const none: readonly File[] = []

/** The file upload without components: spread the attributes on your own elements. */
export function useFileUpload(options: UseFileUploadOptions): UseFileUploadReturn {
  const { onValueChange, ...rest } = options
  const texts = useTexts()
  rest.locale ??= texts.locale
  rest.value = useControlled(rest.value, none)
  // The first files that the app gave: a form reset returns to them, as to defaultValue.
  const [first, setFirst] = useState(rest.value)
  if (first === undefined && rest.value !== undefined) setFirst(rest.value)
  // After a change or a reset: the hidden input gets the taken files again.
  const [changed, setChanged] = useState(0)
  const field = useContext(FieldContext)?.api.control
  const service = useMachine(
    fileUploadMachine,
    fileUploadMachineProps(
      useId(),
      inField(rest, field),
      {
        onFilesChange: (files, rejected) => {
          onValueChange?.(files, { rejected })
          setChanged((n) => n + 1)
        },
      },
      field,
      texts.fileUpload,
    ),
  )
  const latest = useRef(service)
  latest.current = service
  useEffect(() => {
    if (changed) restoreFileInput(latest.current)
  }, [changed])
  const api = connectFileUpload<HTMLAttributes<HTMLElement>>(
    service,
    rest,
    normalizeProps,
    field,
    texts.fileUpload,
    numberWordsFor(texts, rest.locale),
  )
  const reset: GroupReset = {
    rootId: String(api.getRootProps().id),
    form: rest.form,
    onReset: () => {
      api.setFiles((rest.defaultValue !== undefined ? rest.defaultValue : first) ?? [])
      setChanged((n) => n + 1)
    },
  }
  const live = useRef(reset)
  useEffect(() => {
    live.current = reset
  })
  // The engine does not follow resets: the files come back here.
  useEffect(() => trackGroupReset(() => live.current, { current: false }), [])
  useEffect(() => keepFilesOnCancel(() => latest.current), [])
  return madeIn(api, field, options)
}

const UploadContext = /* @__PURE__ */ createContext<UseFileUploadReturn | null>(null)

function useUpload(part: string): UseFileUploadReturn {
  const upload = useContext(UploadContext)
  if (!upload) throw missingRoot(part, 'FileUploadRoot')
  return upload
}

const FileContext = /* @__PURE__ */ createContext<File | null>(null)

function useFile(part: string): File {
  const file = useContext(FileContext)
  if (!file) throw missingRoot(part, 'FileUploadItem')
  return file
}

export type FileUploadRootProps = UseFileUploadOptions &
  GivenApi<UseFileUploadReturn> &
  Omit<ComponentPropsWithRef<'div'>, keyof UseFileUploadOptions | 'api'>

const rootKeys: Record<keyof UseFileUploadOptions, true> = {
  ...fileUploadOptionKeys,
  onValueChange: true,
}

/** Holds the state. Renders a `<div>`, with the hidden file input that the form reads. */
export const FileUploadRoot: PartComponent<
  'div',
  UseFileUploadOptions & GivenApi<UseFileUploadReturn>
> = /* @__PURE__ */ definePart('FileUploadRoot', (props, ref) => {
  const { api: given, ...own } = props
  const [options, rest] = splitProps<UseFileUploadOptions>(own, rootKeys)
  const { children, ...attrs } = rest as { children?: ReactNode }
  const upload = useGiven('FileUploadRoot', given, useFileUpload, options)
  return (
    <UploadContext.Provider value={upload}>
      {renderPart(
        'div',
        attrs,
        { ...upload.getRootProps() },
        ref,
        <>
          {children}
          <input {...upload.getHiddenInputProps()} />
        </>,
      )}
    </UploadContext.Provider>
  )
}) as never

export type FileUploadLabelProps = PartProps<'label'>

/** The label. Inside a `Field`, use the label of the field instead. */
export const FileUploadLabel: PartComponent<'label'> = /* @__PURE__ */ definePart<'label'>(
  'FileUploadLabel',
  (props, ref) =>
    renderPart('label', props, { ...useUpload('FileUploadLabel').getLabelProps() }, ref),
)

export type FileUploadDropzoneProps = PartProps<'div'>

/** The zone to drop files on. A click, Enter or Space opens the file picker. */
export const FileUploadDropzone: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'FileUploadDropzone',
  (props, ref) =>
    renderPart('div', props, { ...useUpload('FileUploadDropzone').getDropzoneProps() }, ref),
)

export type FileUploadTriggerProps = PartProps<'button'>

/** A button that opens the file picker. */
export const FileUploadTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'FileUploadTrigger',
  (props, ref) =>
    renderPart('button', props, { ...useUpload('FileUploadTrigger').getTriggerProps() }, ref),
)

export type FileUploadItemGroupProps = PartProps<'ul'>

/** The list of the taken files. Without children it shows each with its name, size and a button. */
export const FileUploadItemGroup: PartComponent<'ul'> = /* @__PURE__ */ definePart<'ul'>(
  'FileUploadItemGroup',
  (props, ref) => {
    const upload = useUpload('FileUploadItemGroup')
    const { remove } = useTexts().fileUpload
    return renderPart(
      'ul',
      props,
      { ...upload.getItemGroupProps() },
      ref,
      upload.files.map((file) => (
        <FileUploadItem key={`${file.name}:${file.size}:${file.lastModified}`} file={file}>
          <FileUploadItemName />
          <FileUploadItemSizeText />
          <FileUploadItemDeleteTrigger>{remove}</FileUploadItemDeleteTrigger>
        </FileUploadItem>
      )),
    )
  },
)

export interface FileUploadItemOptions {
  /** The file that this element shows. */
  file: File
}

export type FileUploadItemProps = PartProps<'li', FileUploadItemOptions>

/** One taken file. */
export const FileUploadItem: PartComponent<'li', FileUploadItemOptions> =
  /* @__PURE__ */ definePart<'li', FileUploadItemOptions>(
    'FileUploadItem',
    ({ file, ...props }, ref) => {
      const upload = useUpload('FileUploadItem')
      return (
        <FileContext.Provider value={file as File}>
          {renderPart('li', props, { ...upload.getItemProps(file as File) }, ref)}
        </FileContext.Provider>
      )
    },
  )

export type FileUploadItemNameProps = PartProps<'span'>

/** The name of the file. */
export const FileUploadItemName: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'FileUploadItemName',
  (props, ref) => {
    const file = useFile('FileUploadItemName')
    return renderPart(
      'span',
      props,
      { ...useUpload('FileUploadItemName').getItemNameProps(file) },
      ref,
      file.name,
    )
  },
)

export type FileUploadItemSizeTextProps = PartProps<'span'>

/** The size of the file: `1.5 MB`. */
export const FileUploadItemSizeText: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'FileUploadItemSizeText',
  (props, ref) => {
    const file = useFile('FileUploadItemSizeText')
    const upload = useUpload('FileUploadItemSizeText')
    return renderPart(
      'span',
      props,
      { ...upload.getItemSizeTextProps(file) },
      ref,
      upload.sizeText(file),
    )
  },
)

export type FileUploadItemPreviewImageProps = PartProps<'img'>

/** A picture of an image file. Its address is freed when the file or the element goes. */
export const FileUploadItemPreviewImage: PartComponent<'img'> = /* @__PURE__ */ definePart<'img'>(
  'FileUploadItemPreviewImage',
  (props, ref) => {
    const file = useFile('FileUploadItemPreviewImage')
    const upload = useUpload('FileUploadItemPreviewImage')
    const [url, setUrl] = useState<string>()
    const image = file.type.startsWith('image/')
    // biome-ignore lint/correctness/useExhaustiveDependencies: one address per file.
    useEffect(() => (image ? upload.createFileUrl(file, setUrl) : undefined), [file])
    // Other files have no picture: nothing drawn.
    if (!image || !url) return null
    return renderPart('img', props, { ...upload.getItemPreviewImageProps(file, url) }, ref)
  },
)

export type FileUploadItemDeleteTriggerProps = PartProps<'button'>

/** A button that takes the file out. Named for screen readers with the file's name. */
export const FileUploadItemDeleteTrigger: PartComponent<'button'> =
  /* @__PURE__ */ definePart<'button'>('FileUploadItemDeleteTrigger', (props, ref) => {
    const file = useFile('FileUploadItemDeleteTrigger')
    return renderPart(
      'button',
      props,
      { ...useUpload('FileUploadItemDeleteTrigger').getItemDeleteTriggerProps(file) },
      ref,
    )
  })

export type FileUploadClearTriggerProps = PartProps<'button'>

/** A button that takes every file out. */
export const FileUploadClearTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'FileUploadClearTrigger',
  (props, ref) =>
    renderPart(
      'button',
      props,
      { ...useUpload('FileUploadClearTrigger').getClearTriggerProps() },
      ref,
    ),
)

export type FileUploadRejectedProps = PartProps<'div'>

/**
 * The files of the last pick that were not taken, each with the reason. The element stays,
 * empty, so that screen readers hear each new list.
 */
export const FileUploadRejected: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'FileUploadRejected',
  (props, ref) => {
    const { rejected, rejectionText } = useUpload('FileUploadRejected')
    // Each pick is a new list, also of the same files: drawn anew, it is heard again.
    const [seen, setSeen] = useState(rejected)
    const [pick, setPick] = useState(0)
    if (seen !== rejected) {
      setSeen(rejected)
      setPick(pick + 1)
    }
    return renderPart(
      'div',
      props,
      { 'data-shapeon': 'file-upload-rejected', role: 'status' },
      ref,
      rejected.length > 0 && (
        <ul key={pick}>
          {rejected.map((rejection, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: the list is drawn anew for each pick.
            <li key={index}>
              {rejection.file.name}: {rejectionText(rejection)}
            </li>
          ))}
        </ul>
      ),
    )
  },
)

export type FileUploadProps = FileUploadRootProps & {
  /** Leave it out inside a `Field`, which has its own. */
  label?: ReactNode
  /** The text of the drop zone. Default `Drop a file here, or`. */
  dropText?: ReactNode
  /** The text of the button that opens the picker. Default `Choose a file` (`Choose files`). */
  chooseText?: ReactNode
}

/**
 * A whole file upload in one element: a label, the drop zone with a button, the taken files
 * and the reasons for the others. ARIA attributes go to the drop zone.
 *
 * @example
 * ```tsx
 * <FileUpload label="Photo" name="photo" accept="image/*" maxFileSize={5_000_000} />
 * ```
 */
export function FileUpload({ label, dropText, chooseText, ...root }: FileUploadProps): ReactNode {
  const [focus, rest] = splitFocusAttrs(root)
  // With an `api`, its hook has the limit.
  const many = ((optionsOf<UseFileUploadOptions>(root.api) ?? root).maxFiles ?? 1) > 1
  const texts = useTexts().fileUpload
  return (
    <FileUploadRoot {...(rest as FileUploadRootProps)}>
      {isShown(label) && <FileUploadLabel>{label}</FileUploadLabel>}
      <FileUploadDropzone {...focus}>
        {dropText ?? texts.drop(many)}{' '}
        <FileUploadTrigger>{chooseText ?? texts.choose(many)}</FileUploadTrigger>
      </FileUploadDropzone>
      <FileUploadItemGroup />
      <FileUploadRejected />
    </FileUploadRoot>
  )
}
