import { useState } from 'react'
import { Check, Palette, Plus, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useFinanceCategories } from '../../context/FinanceCategoriesContext'
import { capitalizeFirstPl } from '../../lib/capitalizeFirst'
import { EXPENSE_CATEGORY_NONE } from '../../lib/expenseCategoryConstants'
import { ConfirmDialog } from '../ConfirmDialog'
import {
  learningChipClass,
  learningFieldClass,
  learningLabelClass,
  learningSecondaryBtnClass,
} from '../learning/learningFormClasses'

/** Ready-made colours ordered by hue, so similar shades sit next to each other. */
const PRESET_COLORS: readonly string[] = [
  // reds, oranges, yellows
  '#e57373', '#ff6b6b', '#e17055', '#ff8a65', '#ffb74d', '#c9a35c', '#ffd54f', '#ffeaa7',
  // greens, teals
  '#dce775', '#aed581', '#96ceb4', '#63b28f', '#00b894', '#2e8b6a', '#4ecdc4', '#4db6ac',
  // blues, purples
  '#4dd0e1', '#45b7d1', '#64b5f6', '#82a7cf', '#3f6fb5', '#7986cb', '#a29bfe', '#6c5ce7',
  // violets, pinks, neutrals
  '#9d4edd', '#b58cc4', '#ce93d8', '#fd79a8', '#f06292', '#a1887f', '#90a4ae', '#dfe6e9',
]

const swatchClass = 'relative flex h-9 w-9 items-center justify-center rounded-full border-2 transition-colors'

export function CategoryPicker({ value, onChange }: { value: string; onChange: (name: string) => void }) {
  const { t } = useTranslation('finances')
  const { categories, addCategory, deleteCategory } = useFinanceCategories()
  const [managing, setManaging] = useState(false)
  const [newName, setNewName] = useState('')
  const [pickedColor, setPickedColor] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<{ id: string; name: string; label: string } | null>(null)

  // A new category starts with a colour no other one uses.
  const used = new Set(categories.map((c) => c.color.toLowerCase()))
  const color = pickedColor ?? PRESET_COLORS.find((c) => !used.has(c)) ?? PRESET_COLORS[0]
  const isCustomColor = !PRESET_COLORS.includes(color)
  // A category removed since the item was saved stays selectable, so editing does not drop it.
  const isRemoved = value !== EXPENSE_CATEGORY_NONE && !categories.some((c) => c.name === value)

  const add = async () => {
    const name = capitalizeFirstPl(newName)
    if (!name) return
    await addCategory(name, color)
    onChange(categories.find((c) => c.name.toLowerCase() === name.toLowerCase())?.name ?? name)
    setNewName('')
    setPickedColor(null)
    setManaging(false)
  }

  const chip = (name: string, label: string, dot?: string) => (
    <button
      key={name || 'none'}
      type="button"
      aria-pressed={value === name}
      onClick={() => onChange(name)}
      className={`${learningChipClass(value === name)} flex max-w-full items-center gap-2`}
    >
      {dot && <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: dot }} aria-hidden />}
      <span className="truncate">{label}</span>
    </button>
  )

  return (
    <div role="group" aria-label={t('category.label')}>
      <p className={learningLabelClass}>{t('category.label')}</p>
      <div className="flex flex-wrap gap-2">
        {chip(EXPENSE_CATEGORY_NONE, t('category.none'))}
        {categories.map((c) => chip(c.name, capitalizeFirstPl(c.label), c.color))}
        {isRemoved && chip(value, capitalizeFirstPl(value))}
      </div>
      <button
        type="button"
        aria-expanded={managing}
        onClick={() => setManaging((v) => !v)}
        className="mt-2 py-1 text-sm text-(--accent) hover:underline"
      >
        {managing ? t('category.closeManage') : t('category.manage')}
      </button>

      {managing && (
        <div className="mt-2 space-y-4 rounded-lg border border-(--border) p-3">
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return
                  e.preventDefault()
                  void add()
                }}
                aria-label={t('category.newName')}
                placeholder={t('category.newName')}
                className={`${learningFieldClass} min-w-0`}
              />
              <button
                type="button"
                onClick={() => void add()}
                disabled={!newName.trim()}
                className={`${learningSecondaryBtnClass} shrink-0`}
              >
                <Plus className="h-4 w-4" aria-hidden />
                {t('category.add')}
              </button>
            </div>
            {newName.trim() && (
              <div className="flex flex-wrap gap-1.5">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setPickedColor(c)}
                    aria-pressed={color === c}
                    aria-label={t(used.has(c) ? 'category.colorUsed' : 'category.color', { color: c })}
                    className={`${swatchClass} ${color === c ? 'border-(--text-primary)' : 'border-transparent hover:border-(--border)'}`}
                  >
                    <span
                      className="flex h-6 w-6 items-center justify-center rounded-full text-black/70"
                      style={{ backgroundColor: c }}
                    >
                      {color === c ? (
                        <Check className="h-4 w-4" strokeWidth={3} aria-hidden />
                      ) : (
                        used.has(c) && <span className="h-1.5 w-1.5 rounded-full bg-black/45" aria-hidden />
                      )}
                    </span>
                  </button>
                ))}
                <label
                  className={`${swatchClass} cursor-pointer ${isCustomColor ? 'border-(--text-primary)' : 'border-(--border) hover:border-(--text-muted)'}`}
                  style={isCustomColor ? { backgroundColor: color } : undefined}
                  title={t('category.customColor')}
                >
                  <Palette className={`h-4 w-4 ${isCustomColor ? 'text-black/70' : 'text-(--text-muted)'}`} aria-hidden />
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setPickedColor(e.target.value.toLowerCase())}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    aria-label={t('category.customColor')}
                  />
                </label>
              </div>
            )}
          </div>
          {categories.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <li
                  key={c.id}
                  className="flex max-w-full items-center rounded-lg border border-(--border) pl-3 text-sm text-(--text-muted)"
                >
                  <span className="truncate">{capitalizeFirstPl(c.label)}</span>
                  <button
                    type="button"
                    onClick={() => setToDelete(c)}
                    className="p-2.5 transition-colors hover:text-(--danger)"
                    aria-label={t('category.deleteAria', { name: c.label })}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <ConfirmDialog
        zBackdrop={10030}
        zPanel={10031}
        isOpen={toDelete != null}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          if (!toDelete) return
          void deleteCategory(toDelete.id)
          if (value === toDelete.name) onChange(EXPENSE_CATEGORY_NONE)
          setToDelete(null)
        }}
        title={t('category.deleteTitle')}
        description={t('category.deleteDescription')}
        emphasis={toDelete ? capitalizeFirstPl(toDelete.label) : undefined}
        variant="danger"
        confirmLabel={t('common:delete')}
        cancelLabel={t('common:cancel')}
      />
    </div>
  )
}
