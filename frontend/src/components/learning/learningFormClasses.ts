export const learningFieldClass =
  'w-full rounded-lg border border-(--border) bg-(--bg-dark) px-3 py-2.5 text-base text-(--text-primary) focus:border-(--accent)/50 focus:outline-none focus:ring-1 focus:ring-(--accent)/25'

export const learningLabelClass = 'mb-2 block text-sm text-(--text-muted)'

export const learningPrimaryBtnClass =
  'flex min-h-11 items-center justify-center gap-2 rounded-lg bg-(--accent) px-4 text-sm font-semibold text-(--bg-dark) transition-opacity hover:opacity-90 disabled:opacity-50'

export const learningSecondaryBtnClass =
  'flex min-h-11 items-center justify-center gap-2 rounded-lg border border-(--border) px-4 text-sm font-medium text-(--text-primary) transition-colors hover:bg-(--bg-card-hover) disabled:opacity-50'

export const learningChipClass = (active: boolean) =>
  `min-h-10 rounded-lg border px-3 text-sm transition-colors ${
    active
      ? 'border-(--accent)/50 bg-(--accent)/15 text-(--accent)'
      : 'border-(--border) text-(--text-muted) hover:bg-(--bg-card-hover) hover:text-(--text-primary)'
  }`
