import { zodResolver } from '@hookform/resolvers/zod'
import { useState, type ComponentProps } from 'react'
import { useForm, type Resolver } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button, cx, Input, Select } from '../../../ui'
import { FormAlert } from '../../auth/components/FormAlert'
import { applyApiError } from '../../auth/serverErrors'
import { useCategories } from '../../catalog/api'
import { useAddProduct, type NewProductRequest } from '../api'

const required = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max, `${label} is too long`)

/** A whole number typed in a text box; blank becomes undefined when `optional`. */
const wholeNumber = (label: string, min: number, max = 1_000_000) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/, `${label} must be a whole number`)
    .transform(Number)
    .refine((n) => n >= min && n <= max, `${label} must be between ${min} and ${max}`)
const optionalNumber = (label: string, min: number, max?: number) =>
  z.union([z.literal('').transform(() => undefined), wholeNumber(label, min, max)])

const productSchema = z
  .object({
    sku: required('SKU', 40),
    name: required('Name', 160),
    description: required('Description', 5000),
    category: z.string().min(1, 'Pick a category'),
    brand: required('Publisher', 120),
    price: z
      .string()
      .trim()
      .regex(/^\d+(\.\d{1,2})?$/, 'Enter a price like 49.99')
      .transform((v) => Math.round(Number(v) * 100))
      .refine((c) => c <= 1_000_000, 'Price must be at most $10,000'),
    stock: wholeNumber('Stock', 0),
    imageUrl: z
      .string()
      .trim()
      .refine((v) => v === '' || /^\/img\/[\w.-]+$/.test(v), 'Use a path like /img/g041.webp'),
    minPlayers: optionalNumber('Min players', 1, 100),
    maxPlayers: optionalNumber('Max players', 1, 100),
    playMinutes: optionalNumber('Play time', 1, 1000),
    minAge: optionalNumber('Minimum age', 0, 99),
    complexity: optionalNumber('Complexity', 1, 5),
    rulesSummary: z.string().trim().max(5000, 'Rules summary is too long'),
  })
  .refine((v) => !v.minPlayers || !v.maxPlayers || v.minPlayers <= v.maxPlayers, {
    path: ['maxPlayers'],
    message: 'Max players must be at least min players',
  })

type FormValues = z.input<typeof productSchema>
type FormOutput = z.output<typeof productSchema>

const EMPTY: FormValues = {
  sku: '',
  name: '',
  description: '',
  category: '',
  brand: '',
  price: '',
  stock: '',
  imageUrl: '',
  minPlayers: '',
  maxPlayers: '',
  playMinutes: '',
  minAge: '',
  complexity: '',
  rulesSummary: '',
}

function toRequest(v: FormOutput): NewProductRequest {
  return {
    sku: v.sku,
    name: v.name,
    description: v.description,
    category: v.category,
    brand: v.brand,
    priceCents: v.price,
    stock: v.stock,
    imageUrl: v.imageUrl || undefined,
    minPlayers: v.minPlayers,
    maxPlayers: v.maxPlayers,
    playMinutes: v.playMinutes,
    minAge: v.minAge,
    complexity: v.complexity,
    rulesSummary: v.rulesSummary || undefined,
  }
}

function TextArea({
  label,
  error,
  ...rest
}: ComponentProps<'textarea'> & { label: string; error?: string }) {
  const id = rest.id ?? rest.name
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <textarea
        id={id}
        rows={4}
        aria-invalid={error ? true : undefined}
        className={cx(
          'w-full rounded-xl border bg-paper px-3 py-2 text-base',
          error ? 'border-accent' : 'border-line',
        )}
        {...rest}
      />
      {error && (
        <p role="alert" className="mt-1 text-sm font-medium text-accent-dark">
          {error}
        </p>
      )}
    </div>
  )
}

/** New catalogue item. Only the first block is required; the backend fills sensible defaults. */
export function AddProductForm({ onDone }: { onDone: () => void }) {
  const categories = useCategories()
  const addProduct = useAddProduct()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues, unknown, FormOutput>({
    resolver: zodResolver(productSchema) as unknown as Resolver<FormValues, unknown, FormOutput>,
    defaultValues: EMPTY,
  })

  async function onSubmit(values: FormOutput) {
    setFormError(null)
    try {
      const product = await addProduct.mutateAsync(toRequest(values))
      toast.success(`Added ${product.name}`)
      onDone()
    } catch (e) {
      setFormError(applyApiError(e, setError, { fieldFor: { SKU_TAKEN: 'sku' } }))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <FormAlert message={formError} />
      <Input label="SKU" placeholder="g041" error={errors.sku?.message} {...register('sku')} />
      <Input label="Name" error={errors.name?.message} {...register('name')} />
      <TextArea
        label="Description"
        error={errors.description?.message}
        {...register('description')}
      />
      <Select label="Category" error={errors.category?.message} {...register('category')}>
        <option value="">Choose…</option>
        {categories.data?.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.name}
          </option>
        ))}
      </Select>
      <Input label="Publisher" error={errors.brand?.message} {...register('brand')} />
      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Price ($)"
          inputMode="decimal"
          error={errors.price?.message}
          {...register('price')}
        />
        <Input
          label="Stock"
          inputMode="numeric"
          error={errors.stock?.message}
          {...register('stock')}
        />
      </div>

      <fieldset className="space-y-3 border-t border-line pt-4">
        <legend className="pt-2 text-sm font-semibold text-ink-soft">Optional</legend>
        <Input
          label="Image path"
          placeholder="/img/g041.webp"
          hint="Put the file in frontend/public/img. Blank uses the placeholder."
          error={errors.imageUrl?.message}
          {...register('imageUrl')}
        />
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Min players"
            inputMode="numeric"
            error={errors.minPlayers?.message}
            {...register('minPlayers')}
          />
          <Input
            label="Max players"
            inputMode="numeric"
            error={errors.maxPlayers?.message}
            {...register('maxPlayers')}
          />
          <Input
            label="Play time (min)"
            inputMode="numeric"
            error={errors.playMinutes?.message}
            {...register('playMinutes')}
          />
          <Input
            label="Minimum age"
            inputMode="numeric"
            error={errors.minAge?.message}
            {...register('minAge')}
          />
          <Input
            label="Complexity (1–5)"
            inputMode="numeric"
            error={errors.complexity?.message}
            {...register('complexity')}
          />
        </div>
        <TextArea
          label="How to play"
          error={errors.rulesSummary?.message}
          {...register('rulesSummary')}
        />
      </fieldset>

      <div className="flex gap-3">
        <Button type="submit" loading={isSubmitting}>
          Add product
        </Button>
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
