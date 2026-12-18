import { useState, type ReactNode } from 'react'
import { Tabs, type TabItem } from '../../../ui'
import { useCategories, type Product } from '../api'
import { playersLabel } from '../format'

/** Splits a rules summary into its sentences, one numbered step each. */
function ruleSteps(summary: string): string[] {
  return (summary.match(/[^.!?]+[.!?]+/g) ?? [summary]).map((s) => s.trim()).filter(Boolean)
}

function HowToPlay({ product }: { product: Product }) {
  const steps = ruleSteps(product.rulesSummary ?? '')
  return (
    <div className="space-y-4">
      <ol className="space-y-3">
        {steps.map((step, i) => (
          <li key={i} className="flex gap-3">
            <span
              aria-hidden
              className="grid size-7 shrink-0 place-items-center rounded-full bg-meeple font-display font-bold"
            >
              {i + 1}
            </span>
            <p className="pt-0.5 leading-relaxed">{step}</p>
          </li>
        ))}
      </ol>
      {product.rulesUrl && (
        <a
          href={product.rulesUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-block font-semibold text-primary hover:underline"
        >
          Read the full rules <span aria-hidden>↗</span>
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
    </div>
  )
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-line py-2 last:border-b-0">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="text-right font-semibold">{children}</dd>
    </div>
  )
}

function Details({ product }: { product: Product }) {
  const categories = useCategories()
  const category =
    categories.data?.find((c) => c.slug === product.category)?.name ?? product.category
  return (
    <dl>
      <Detail label="Publisher">{product.brand}</Detail>
      <Detail label="Category">{category}</Detail>
      <Detail label="Players">{playersLabel(product.minPlayers, product.maxPlayers)}</Detail>
      <Detail label="Play time">{product.playMinutes} min</Detail>
      <Detail label="Age">{product.minAge}+</Detail>
      <Detail label="Complexity">{product.complexity} of 5</Detail>
      {product.mechanics.length > 0 && (
        <Detail label="Mechanics">{product.mechanics.join(', ')}</Detail>
      )}
      {product.moods.length > 0 && <Detail label="Good for">{product.moods.join(', ')}</Detail>}
      <Detail label="SKU">{product.sku}</Detail>
    </dl>
  )
}

/** Description, How to play (the rules preview) and Details, under the buy box. */
export function ProductInfoTabs({ product }: { product: Product }) {
  const [tab, setTab] = useState('description')
  const tabs: TabItem[] = [
    {
      id: 'description',
      label: 'Description',
      panel: <p className="leading-relaxed">{product.description}</p>,
    },
    ...(product.rulesSummary
      ? [{ id: 'rules', label: 'How to play', panel: <HowToPlay product={product} /> }]
      : []),
    { id: 'details', label: 'Details', panel: <Details product={product} /> },
  ]
  return <Tabs label={`About ${product.name}`} tabs={tabs} value={tab} onChange={setTab} />
}
