/** Asset list colors — consistent with the Tallyo palette */

export const NW_ASSET_ACCENT_OPTIONS: { key: string; label: string }[] = [
  { key: 'cyan', label: 'Cyjan' },
  { key: 'green', label: 'Zieleń' },
  { key: 'magenta', label: 'Magenta' },
  { key: 'amber', label: 'Bursztyn' },
  { key: 'rose', label: 'Róż' },
  { key: 'violet', label: 'Fiolet' },
]

const ACCENT: Record<
  string,
  { icon: string; swatch: string }
> = {
  cyan: {
    icon: 'text-(--accent)',
    swatch: 'bg-(--accent)',
  },
  green: {
    icon: 'text-(--positive)',
    swatch: 'bg-(--positive)',
  },
  magenta: {
    icon: 'text-(--accent-2)',
    swatch: 'bg-(--accent-2)',
  },
  amber: {
    icon: 'text-(--warning)',
    swatch: 'bg-(--warning)',
  },
  rose: {
    icon: 'text-[#ff6b9d]',
    swatch: 'bg-[#ff6b9d]',
  },
  violet: {
    icon: 'text-violet-400',
    swatch: 'bg-violet-500',
  },
}

export const DEFAULT_NW_ASSET_ACCENT_KEY = 'cyan'

export function normalizeNwAssetAccentKey(key: string | null | undefined): string {
  return key && ACCENT[key] ? key : DEFAULT_NW_ASSET_ACCENT_KEY
}

export function getNwAssetAccentClasses(accentKey: string | null | undefined): { icon: string; swatch: string } {
  const k = normalizeNwAssetAccentKey(accentKey)
  return ACCENT[k]!
}
