/**
 * Take files: dropped on a zone, or picked with the browser's file picker.
 *
 * @packageDocumentation
 */

import {
  type FileUploadOptions as CoreFileUploadOptions,
  connectFileUpload,
  type FileProblem,
  type FileRejection,
  type FileUploadApi,
  fileUploadMachine,
  fileUploadMachineProps,
  inField,
  keepFilesOnCancel,
  missingRoot,
  numberWordsFor,
  restoreFileInput,
  splitFocusAttrs,
  trackGroupReset,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/vue'
import {
  type ComputedRef,
  computed,
  type HTMLAttributes,
  h,
  type InjectionKey,
  inject,
  type MaybeRefOrGetter,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  shallowRef,
  toValue,
  useId,
  type VNodeChild,
  watch,
} from 'vue'
import { useControlled } from './internal/controlled'
import { fieldKey } from './internal/field-context'
import { type GivenApi, madeIn, optionsOf, useGiven } from './internal/given'
import { controlProps, shownSlot } from './internal/input'
import {
  anyProp,
  define,
  optionalBoolean,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'
import { useTexts } from './internal/texts'

export type { FileProblem, FileRejection, FileUploadApi }

/** Attributes are spelled the HTML way, as everywhere in Vue. */
export interface FileUploadOptions extends Omit<CoreFileUploadOptions, 'readOnly'> {
  /** The files are shown and sent, but cannot be changed. */
  readonly?: boolean | undefined
}

export interface UseFileUploadOptions extends FileUploadOptions {
  /** Called with the files that are taken, and those that were not, with the reasons. */
  onValueChange?: ((files: File[], details: { rejected: FileRejection[] }) => void) | undefined
}

/** State and attributes of a file upload, for your own markup. */
export type UseFileUploadReturn = ComputedRef<FileUploadApi<HTMLAttributes>>

const none: readonly File[] = []

/** The file upload without components: bind the attributes to your own elements with `v-bind`. */
export function useFileUpload(
  options: MaybeRefOrGetter<UseFileUploadOptions>,
): UseFileUploadReturn {
  const id = useId()
  const field = inject(fieldKey, null)
  const control = () => field?.api.value.control
  const value = useControlled(() => toValue(options).value, none)
  // The first files that the app gave: a form reset returns to them, as to defaultValue.
  let first = toValue(options).value
  watch(
    () => toValue(options).value,
    (given) => {
      if (first === undefined) first = given
    },
  )
  // After a change or a reset: the hidden input gets the taken files again.
  const changed = shallowRef(0)
  const texts = useTexts()
  const settings = () => {
    const { onValueChange: _, readonly, ...rest } = toValue(options)
    return inField(
      {
        ...rest,
        locale: rest.locale ?? texts.value.locale,
        readOnly: readonly,
        value: value.value,
      },
      control(),
    )
  }
  const service = useMachine(
    fileUploadMachine,
    computed(() =>
      fileUploadMachineProps(
        id,
        settings(),
        {
          onFilesChange: (files, rejected) => {
            toValue(options).onValueChange?.(files, { rejected })
            changed.value++
          },
        },
        control(),
        texts.value.fileUpload,
      ),
    ),
  )
  watch(
    changed,
    async () => {
      await nextTick()
      restoreFileInput(service)
    },
    { flush: 'post' },
  )
  const api = computed(() =>
    connectFileUpload<HTMLAttributes>(
      service,
      settings(),
      normalizeProps,
      control(),
      texts.value.fileUpload,
      numberWordsFor(texts.value, settings().locale),
    ),
  )
  let stop: (() => void) | undefined
  let keep: (() => void) | undefined
  onMounted(() => {
    keep = keepFilesOnCancel(() => service)
    stop = trackGroupReset(
      () => ({
        rootId: String(api.value.getRootProps().id),
        form: toValue(options).form,
        onReset: () => {
          const { defaultValue } = toValue(options)
          api.value.setFiles((defaultValue !== undefined ? defaultValue : first) ?? [])
          changed.value++
        },
      }),
      { current: false },
    )
  })
  onBeforeUnmount(() => {
    stop?.()
    keep?.()
  })
  return madeIn(api, field, () => toValue(options))
}

const uploadKey: InjectionKey<UseFileUploadReturn> = /* @__PURE__ */ Symbol('shapeon-file-upload')
const fileKey: InjectionKey<() => File> = /* @__PURE__ */ Symbol('shapeon-file-upload-file')

function useUpload(part: string): UseFileUploadReturn {
  const upload = inject(uploadKey, null)
  if (!upload) throw missingRoot(part, 'FileUploadRoot')
  return upload
}

function useFile(part: string): () => File {
  const file = inject(fileKey, null)
  if (!file) throw missingRoot(part, 'FileUploadItem')
  return file
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  api: anyProp,
  ...controlProps,
  modelValue: anyProp,
  modelModifiers: anyProp,
  defaultValue: anyProp,
  accept: anyProp,
  maxFiles: anyProp,
  maxFileSize: anyProp,
  minFileSize: anyProp,
  capture: anyProp,
  directory: optionalBoolean,
  allowDrop: optionalBoolean,
  locale: anyProp,
}

export interface FileUploadRootOptions
  extends Omit<FileUploadOptions, 'value'>,
    GivenApi<UseFileUploadReturn> {
  /** The taken files, for `v-model`. */
  modelValue?: readonly File[] | undefined
  /** The second argument has the files that were not taken, with the reasons. */
  'onUpdate:modelValue'?:
    | ((files: File[], details: { rejected: FileRejection[] }) => void)
    | undefined
}

export type FileUploadRootProps = PartProps<'div', FileUploadRootOptions>

/** Holds the state. Renders a `<div>`, with the hidden file input that the form reads. */
export const FileUploadRoot: PartComponent<'div', FileUploadRootOptions> = /* @__PURE__ */ define(
  'FileUploadRoot',
  rootProps,
  ['update:modelValue'],
  (props, { attrs, slots, emit }) => {
    const upload = useGiven('FileUploadRoot', props, () =>
      useFileUpload(() => {
        const { as: _as, api: _api, modelValue, modelModifiers: _modifiers, ...options } = props
        return {
          ...(options as FileUploadOptions),
          value: modelValue as readonly File[] | undefined,
          onValueChange: (files, details) => emit('update:modelValue', files, details),
        }
      }),
    )
    provide(uploadKey, upload)
    return () =>
      renderPart('div', props.as, attrs, raw(upload.value.getRootProps()), () => [
        slots.default?.(),
        h('input', raw(upload.value.getHiddenInputProps())),
      ])
  },
)

function definePlain(
  name: string,
  tag: string,
  props: (upload: FileUploadApi<HTMLAttributes>) => HTMLAttributes,
) {
  return define(name, {}, [], (own, { attrs, slots }) => {
    const upload = useUpload(name)
    return () => renderPart(tag, own.as, attrs, raw(props(upload.value)), slots.default)
  })
}

export type FileUploadLabelProps = PartProps<'label'>

/** The label. Inside a `Field`, use the label of the field instead. */
export const FileUploadLabel: PartComponent<'label'> = /* @__PURE__ */ definePlain(
  'FileUploadLabel',
  'label',
  (upload) => upload.getLabelProps(),
) as never

export type FileUploadDropzoneProps = PartProps<'div'>

/** The zone to drop files on. A click, Enter or Space opens the file picker. */
export const FileUploadDropzone: PartComponent<'div'> = /* @__PURE__ */ definePlain(
  'FileUploadDropzone',
  'div',
  (upload) => upload.getDropzoneProps(),
) as never

export type FileUploadTriggerProps = PartProps<'button'>

/** A button that opens the file picker. */
export const FileUploadTrigger: PartComponent<'button'> = /* @__PURE__ */ definePlain(
  'FileUploadTrigger',
  'button',
  (upload) => upload.getTriggerProps(),
) as never

export type FileUploadClearTriggerProps = PartProps<'button'>

/** A button that takes every file out. */
export const FileUploadClearTrigger: PartComponent<'button'> = /* @__PURE__ */ definePlain(
  'FileUploadClearTrigger',
  'button',
  (upload) => upload.getClearTriggerProps(),
) as never

const fileKeyOf = (file: File) => `${file.name}:${file.size}:${file.lastModified}`

export interface FileUploadItemOptions {
  /** The file that this element shows. */
  file: File
}

export type FileUploadItemProps = PartProps<'li', FileUploadItemOptions>

/** One taken file. */
export const FileUploadItem: PartComponent<'li', FileUploadItemOptions> = /* @__PURE__ */ define(
  'FileUploadItem',
  { file: { type: Object, required: true } },
  [],
  (props, { attrs, slots }) => {
    const upload = useUpload('FileUploadItem')
    provide(fileKey, () => props.file as File)
    return () =>
      renderPart(
        'li',
        props.as,
        attrs,
        raw(upload.value.getItemProps(props.file as File)),
        slots.default,
      )
  },
)

export type FileUploadItemNameProps = PartProps<'span'>

/** The name of the file. */
export const FileUploadItemName: PartComponent<'span'> = /* @__PURE__ */ define(
  'FileUploadItemName',
  {},
  [],
  (props, { attrs, slots }) => {
    const upload = useUpload('FileUploadItemName')
    const file = useFile('FileUploadItemName')
    return () =>
      renderPart(
        'span',
        props.as,
        attrs,
        raw(upload.value.getItemNameProps(file())),
        slots.default ?? (() => file().name),
      )
  },
)

export type FileUploadItemSizeTextProps = PartProps<'span'>

/** The size of the file: `1.5 MB`. */
export const FileUploadItemSizeText: PartComponent<'span'> = /* @__PURE__ */ define(
  'FileUploadItemSizeText',
  {},
  [],
  (props, { attrs, slots }) => {
    const upload = useUpload('FileUploadItemSizeText')
    const file = useFile('FileUploadItemSizeText')
    return () =>
      renderPart(
        'span',
        props.as,
        attrs,
        raw(upload.value.getItemSizeTextProps(file())),
        slots.default ?? (() => upload.value.sizeText(file())),
      )
  },
)

export type FileUploadItemPreviewImageProps = PartProps<'img'>

/** A picture of an image file. Its address is freed when the file or the element goes. */
export const FileUploadItemPreviewImage: PartComponent<'img'> = /* @__PURE__ */ define(
  'FileUploadItemPreviewImage',
  {},
  [],
  (props, { attrs }) => {
    const upload = useUpload('FileUploadItemPreviewImage')
    const file = useFile('FileUploadItemPreviewImage')
    const url = shallowRef<string>()
    let free: (() => void) | undefined
    watch(
      file,
      (now) => {
        free?.()
        url.value = undefined
        // Other files have no picture: nothing drawn.
        free = now.type.startsWith('image/')
          ? upload.value.createFileUrl(now, (made) => {
              url.value = made
            })
          : undefined
      },
      { immediate: true },
    )
    onBeforeUnmount(() => free?.())
    return () =>
      url.value
        ? renderPart(
            'img',
            props.as,
            attrs,
            raw(upload.value.getItemPreviewImageProps(file(), url.value)),
          )
        : null
  },
)

export type FileUploadItemDeleteTriggerProps = PartProps<'button'>

/** A button that takes the file out. Named for screen readers with the file's name. */
export const FileUploadItemDeleteTrigger: PartComponent<'button'> = /* @__PURE__ */ define(
  'FileUploadItemDeleteTrigger',
  {},
  [],
  (props, { attrs, slots }) => {
    const upload = useUpload('FileUploadItemDeleteTrigger')
    const file = useFile('FileUploadItemDeleteTrigger')
    return () =>
      renderPart(
        'button',
        props.as,
        attrs,
        raw(upload.value.getItemDeleteTriggerProps(file())),
        slots.default,
      )
  },
)

export type FileUploadItemGroupProps = PartProps<'ul'>

/** The list of the taken files. Without a slot it shows each with its name, size and a button. */
export const FileUploadItemGroup: PartComponent<'ul'> = /* @__PURE__ */ define(
  'FileUploadItemGroup',
  {},
  [],
  (props, { attrs, slots }) => {
    const upload = useUpload('FileUploadItemGroup')
    const texts = useTexts()
    return () =>
      renderPart(
        'ul',
        props.as,
        attrs,
        raw(upload.value.getItemGroupProps()),
        slots.default ??
          (() =>
            upload.value.files.map((file) =>
              h(
                FileUploadItem,
                { key: fileKeyOf(file), file },
                {
                  default: () => [
                    h(FileUploadItemName),
                    h(FileUploadItemSizeText),
                    h(FileUploadItemDeleteTrigger, null, {
                      default: () => texts.value.fileUpload.remove,
                    }),
                  ],
                },
              ),
            )),
      )
  },
)

export type FileUploadRejectedProps = PartProps<'div'>

/**
 * The files of the last pick that were not taken, each with the reason. The element stays,
 * empty, so that screen readers hear each new list.
 */
export const FileUploadRejected: PartComponent<'div'> = /* @__PURE__ */ define(
  'FileUploadRejected',
  {},
  [],
  (props, { attrs }) => {
    const upload = useUpload('FileUploadRejected')
    // Each pick is a new list, also of the same files: drawn anew, it is heard again.
    const pick = shallowRef(0)
    watch(
      () => upload.value.rejected,
      () => {
        pick.value++
      },
    )
    return () =>
      renderPart(
        'div',
        props.as,
        attrs,
        { 'data-shapeon': 'file-upload-rejected', role: 'status' },
        () =>
          upload.value.rejected.length > 0 &&
          h(
            'ul',
            { key: pick.value },
            upload.value.rejected.map((rejection) =>
              h('li', `${rejection.file.name}: ${upload.value.rejectionText(rejection)}`),
            ),
          ),
      )
  },
)

interface SimpleTexts {
  /** Leave it out inside a `Field`, which has its own. */
  label?: string | undefined
  /** The text of the drop zone. Default `Drop a file here, or`. */
  dropText?: string | undefined
  /** The text of the button that opens the picker. Default `Choose a file` (`Choose files`). */
  chooseText?: string | undefined
}

export type FileUploadProps = PartProps<'div', FileUploadRootOptions & SimpleTexts>

export interface FileUploadSlots {
  label?: (() => VNodeChild) | undefined
}

/**
 * A whole file upload in one element: a label, the drop zone with a button, the taken files
 * and the reasons for the others. ARIA attributes go to the drop zone.
 *
 * @example
 * ```vue
 * <FileUpload v-model="photos" label="Photos" name="photos" accept="image/*" :max-files="5" />
 * ```
 */
export const FileUpload: PartComponent<
  'div',
  FileUploadRootOptions & SimpleTexts,
  FileUploadSlots
> = /* @__PURE__ */ define(
  'FileUpload',
  { ...rootProps, label: anyProp, dropText: anyProp, chooseText: anyProp },
  ['update:modelValue'],
  (props, { attrs, slots, emit }) => {
    const texts = useTexts()
    return () => {
      const {
        label,
        dropText,
        chooseText,
        modelModifiers: _,
        ...root
      } = props as Record<string, unknown>
      const labelSlot = shownSlot(slots.label, label as string | undefined)
      const [focus, rest] = splitFocusAttrs(attrs)
      // With an `api`, its hook has the limit.
      const many = Number((optionsOf<FileUploadOptions>(root.api) ?? root).maxFiles ?? 1) > 1
      return h(
        FileUploadRoot as never,
        {
          ...root,
          ...rest,
          'onUpdate:modelValue': (files: File[], details: unknown) =>
            emit('update:modelValue', files, details),
        },
        {
          default: () => [
            labelSlot && h(FileUploadLabel, null, { default: labelSlot }),
            h(FileUploadDropzone, focus, {
              default: () => [
                `${(dropText as string | undefined) ?? texts.value.fileUpload.drop(many)} `,
                h(FileUploadTrigger, null, {
                  default: () =>
                    (chooseText as string | undefined) ?? texts.value.fileUpload.choose(many),
                }),
              ],
            }),
            h(FileUploadItemGroup),
            h(FileUploadRejected),
          ],
        },
      )
    }
  },
) as never
