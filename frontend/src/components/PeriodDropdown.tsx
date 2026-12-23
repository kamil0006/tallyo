import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown } from 'lucide-react'
import { useEscapeKey } from '../hooks/useEscapeKey'

export type PeriodOption = {
  key: string
  year: number
  /** Inside the year, e.g. "Gru" or "Q4". */
  short: string
  /** On its own, e.g. "Grudzień 2026". */
  label: string
}

type PeriodDropdownProps = {
  id?: string
  /** What is being chosen, for screen readers. */
  label: string
  /** Newest first. */
  options: PeriodOption[]
  value: string
  onChange: (key: string) => void
  className: string
  /** Buttons in a row: 3 for months, 4 for quarters. */
  columns?: 3 | 4
}

const MARGIN = 8
const PANEL_WIDTH = 288
const COMFORTABLE_HEIGHT = 360

/** Months or quarters grouped by year: one year unfolds at a time, so the list stays short. */
export function PeriodDropdown({ id, label, options, value, onChange, className, columns = 3 }: PeriodDropdownProps) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const close = useCallback((returnFocus: boolean) => {
    setOpen(false)
    if (returnFocus) triggerRef.current?.focus()
  }, [])
  const selected = options.find((o) => o.key === value)

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${label}: ${selected?.label ?? ''}`}
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center justify-center gap-2 ${className}`}
      >
        <span className="truncate">{selected?.label}</span>
        <ChevronDown aria-hidden className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <Panel
          triggerRef={triggerRef}
          label={label}
          options={options}
          value={value}
          columns={columns}
          onClose={close}
          onPick={(key) => {
            onChange(key)
            close(true)
          }}
        />
      )}
    </>
  )
}

type PanelProps = Pick<PeriodDropdownProps, 'label' | 'options' | 'value' | 'columns'> & {
  triggerRef: RefObject<HTMLButtonElement | null>
  onPick: (key: string) => void
  onClose: (returnFocus: boolean) => void
}

function Panel({ triggerRef, label, options, value, columns, onPick, onClose }: PanelProps) {
  const baseId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const selectedYear = options.find((o) => o.key === value)?.year ?? options[0]?.year
  const [openYear, setOpenYear] = useState<number | null>(selectedYear ?? null)
  const years = [...new Set(options.map((o) => o.year))]

  useEscapeKey(useCallback(() => onClose(true), [onClose]))

  // Rendered in the body: the dashboard cards would cut it off.
  useLayoutEffect(() => {
    const place = () => {
      const panel = panelRef.current
      const box = triggerRef.current?.getBoundingClientRect()
      if (!panel || !box) return
      const below = window.innerHeight - box.bottom - 2 * MARGIN
      const above = box.top - 2 * MARGIN
      const goUp = below < COMFORTABLE_HEIGHT && above > below
      const left = box.left + box.width / 2 - PANEL_WIDTH / 2
      panel.style.left = `${Math.max(MARGIN, Math.min(left, document.documentElement.clientWidth - PANEL_WIDTH - MARGIN))}px`
      panel.style.top = goUp ? 'auto' : `${box.bottom + MARGIN}px`
      panel.style.bottom = goUp ? `${window.innerHeight - box.top + MARGIN}px` : 'auto'
      panel.style.maxHeight = `${Math.max(goUp ? above : below, 160)}px`
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [triggerRef])

  useEffect(() => {
    panelRef.current?.querySelector<HTMLElement>('[aria-current]')?.focus()
  }, [])

  // A year opened near the bottom edge should show its months right away.
  useEffect(() => {
    panelRef.current?.querySelector('[data-open-year]')?.scrollIntoView({ block: 'nearest' })
  }, [openYear])

  useEffect(() => {
    const isOutside = (target: EventTarget | null) =>
      target instanceof Node && !panelRef.current?.contains(target) && !triggerRef.current?.contains(target)
    const onLeave = (e: Event) => {
      if (isOutside(e.target)) onClose(false)
    }
    document.addEventListener('pointerdown', onLeave)
    document.addEventListener('focusin', onLeave)
    return () => {
      document.removeEventListener('pointerdown', onLeave)
      document.removeEventListener('focusin', onLeave)
    }
  }, [onClose, triggerRef])

  return createPortal(
    <div
      ref={panelRef}
      role="dialog"
      aria-label={label}
      style={{ width: PANEL_WIDTH }}
      className="fixed z-40 overflow-y-auto overscroll-contain rounded-lg border border-(--border) bg-(--bg-card) p-2 shadow-xl shadow-black/40"
    >
      {years.map((year) => {
        const isOpen = year === openYear
        const items = options.filter((o) => o.year === year).reverse()
        return (
          <div key={year} data-open-year={isOpen || undefined}>
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={`${baseId}-${year}`}
              onClick={() => setOpenYear(isOpen ? null : year)}
              className="flex min-h-11 w-full items-center justify-between rounded-lg px-3 text-base font-medium text-(--text-primary) transition-colors hover:bg-(--bg-card-hover) focus-visible:outline-2 focus-visible:outline-(--accent)"
            >
              <span className={year === selectedYear ? 'text-(--accent)' : ''}>{year}</span>
              <ChevronDown
                aria-hidden
                className={`h-5 w-5 text-(--text-muted) transition-transform ${isOpen ? 'rotate-180' : ''}`}
              />
            </button>
            <div
              id={`${baseId}-${year}`}
              hidden={!isOpen}
              className={isOpen ? `grid gap-2 px-1 pt-1 pb-3 ${columns === 4 ? 'grid-cols-4' : 'grid-cols-3'}` : ''}
            >
              {items.map((o) => (
                <button
                  key={o.key}
                  type="button"
                  aria-label={o.label}
                  aria-current={o.key === value ? 'true' : undefined}
                  onClick={() => onPick(o.key)}
                  className={`min-h-11 rounded-lg border text-base transition-colors focus-visible:outline-2 focus-visible:outline-(--accent) ${
                    o.key === value
                      ? 'border-(--accent)/50 bg-(--accent)/15 text-(--accent)'
                      : 'border-(--border) text-(--text-primary) hover:bg-(--bg-card-hover)'
                  }`}
                >
                  {o.short}
                </button>
              ))}
            </div>
          </div>
        )
      })}
    </div>,
    document.body
  )
}
