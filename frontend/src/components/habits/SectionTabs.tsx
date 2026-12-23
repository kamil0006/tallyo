type SectionTabsProps<T> = {
  label: string
  value: T
  onChange: (value: T) => void
  options: [value: T, label: string][]
}

/** Small segmented switch between two views of one section. */
export function SectionTabs<T>({ label, value, onChange, options }: SectionTabsProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex rounded-lg border border-(--border) p-0.5">
      {options.map(([optionValue, optionLabel]) => (
        <button
          key={optionLabel}
          type="button"
          aria-pressed={optionValue === value}
          onClick={() => onChange(optionValue)}
          className={`min-h-10 rounded-md px-3 text-sm transition-colors ${
            optionValue === value
              ? 'bg-(--bg-card-hover) text-(--text-primary)'
              : 'text-(--text-muted) hover:text-(--text-primary)'
          }`}
        >
          {optionLabel}
        </button>
      ))}
    </div>
  )
}
