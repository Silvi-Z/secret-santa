import { useState, type FormEvent } from 'react'
import type { ItemInput, WishlistItem } from '../lib/types'
import { hasErrors, validateItem, type Errors } from '../lib/validation'
import { Field } from './Field'
import { Modal } from './Modal'
import { FormMessage } from './States'

const EMPTY: ItemInput = { title: '', description: '', product_url: '', image_url: '', price: '' }

function fromItem(item: WishlistItem | null): ItemInput {
  if (!item) return EMPTY
  return {
    title: item.title,
    description: item.description ?? '',
    product_url: item.product_url ?? '',
    image_url: item.image_url ?? '',
    price: item.price ?? '',
  }
}

interface Props {
  open: boolean
  item: WishlistItem | null
  onClose: () => void
  onSubmit: (input: ItemInput) => Promise<void>
}

export function ItemFormModal({ open, item, onClose, onSubmit }: Props) {
  // Modal only renders its children while open, so the form mounts fresh each time.
  return (
    <Modal open={open} title={item ? 'Խմբագրել նվերը' : 'Նոր նվերի գաղափար'} onClose={onClose}>
      <ItemForm item={item} onClose={onClose} onSubmit={onSubmit} />
    </Modal>
  )
}

function ItemForm({ item, onClose, onSubmit }: Omit<Props, 'open'>) {
  const [values, setValues] = useState<ItemInput>(() => fromItem(item))
  const [errors, setErrors] = useState<Errors<ItemInput>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const set = (k: keyof ItemInput) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [k]: e.target.value }))
    if (errors[k])
      setErrors((er) => {
        const next = { ...er }
        delete next[k]
        return next
      })
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const errs = validateItem(values)
    setErrors(errs)
    if (hasErrors(errs)) return
    setSaving(true)
    setSubmitError(null)
    try {
      await onSubmit(values)
      onClose()
    } catch (err) {
      setSubmitError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
        <Field
          label="Նվերի անվանումը"
          placeholder="Օր.՝ Բուրավետ մոմ"
          value={values.title}
          onChange={set('title')}
          error={errors.title}
          maxLength={120}
          autoFocus
          required
        />
        <Field
          label="Նկարագրություն"
          optional
          multiline
          rows={3}
          placeholder="Գույնը, չափսը, ինչու է այն քեզ դուր գալիս…"
          value={values.description}
          onChange={set('description')}
          error={errors.description}
          maxLength={500}
        />
        <Field
          label="Ապրանքի հղումը"
          optional
          type="url"
          inputMode="url"
          placeholder="https://…"
          value={values.product_url}
          onChange={set('product_url')}
          error={errors.product_url}
        />
        <div className="form__row">
          <Field
            label="Նկարի հղումը"
            optional
            type="url"
            inputMode="url"
            placeholder="https://…/image.jpg"
            hint="Աջ սեղմիր նկարի վրա → «Copy image address»"
            value={values.image_url}
            onChange={set('image_url')}
            error={errors.image_url}
          />
          <Field
            label="Մոտավոր գինը"
            optional
            placeholder="Օր.՝ 10 000 ֏"
            value={values.price}
            onChange={set('price')}
            error={errors.price}
            maxLength={40}
          />
        </div>

        {submitError && <FormMessage tone="error">{submitError}</FormMessage>}

        <div className="form__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Չեղարկել
          </button>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Պահպանվում է…' : item ? 'Պահպանել' : 'Ավելացնել'}
          </button>
        </div>
      </form>
  )
}
