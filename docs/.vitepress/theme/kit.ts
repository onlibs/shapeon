// The colour theme of the kit that a reader chose on the kit page, kept for the next visit.
const KEY = 'shapeon-kit-theme'

export const KIT_THEMES: readonly { value: string; label: string }[] = [
  { value: '', label: 'Black and white' },
  { value: 'blue', label: 'Blue' },
  { value: 'green', label: 'Green' },
  { value: 'violet', label: 'Violet' },
  { value: 'orange', label: 'Orange' },
  { value: 'rose', label: 'Rose' },
]

export function storedKitTheme(): string {
  try {
    const value = localStorage.getItem(KEY) ?? ''
    return KIT_THEMES.some((item) => item.value === value) ? value : ''
  } catch {
    return ''
  }
}

export function setKitTheme(theme: string): void {
  if (theme) document.documentElement.dataset.shapeonTheme = theme
  else delete document.documentElement.dataset.shapeonTheme
  try {
    if (theme) localStorage.setItem(KEY, theme)
    else localStorage.removeItem(KEY)
  } catch {
    // Private mode: the choice lasts for this page only.
  }
}
