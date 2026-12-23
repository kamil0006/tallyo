import { useState } from 'react'
import { useTranslation } from 'react-i18next'

/** Saving a form: one request at a time, the window closes on success and an error stays in the form. */
export function useFormSubmit(onClose: () => void) {
  const { t } = useTranslation('finances')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const submit = async (save: () => Promise<void>) => {
    if (saving) return
    setSaving(true)
    setError(null)
    try {
      await save()
      onClose()
    } catch (err) {
      console.error(err)
      setError(t('form.saveFailed'))
      setSaving(false)
    }
  }

  return { error, setError, saving, submit }
}
