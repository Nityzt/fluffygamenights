import { useState, type ReactNode } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts'
import { formatCents } from '../../../lib/money'
import { Card } from '../../../ui'
import type { Bucket, SalesSummary } from '../report'
import { NumTd, Table, Td, Th } from './Table'

// One series per chart, so one hue. #0d9488 passes the palette checks (lightness, chroma,
// 3:1 contrast) on the paper surface; the brand teal #0f766e reads too gray for marks.
const MARK = '#0d9488'
const GRID = '#e6dcc6' // --color-line
const AXIS_TEXT = '#5b5966' // --color-ink-soft
const CURSOR = '#f2e9d6' // --color-cream-dark

const compact = new Intl.NumberFormat('en-CA', {
  style: 'currency',
  currency: 'CAD',
  notation: 'compact',
  maximumFractionDigits: 1,
})
const compactCents = (cents: number) => compact.format(cents / 100)
const wholeDollars = new Intl.NumberFormat('en-CA', {
  style: 'currency',
  currency: 'CAD',
  maximumFractionDigits: 0,
})
/** Bar-end label: whole dollars in full under $10K, compact above (exact cents are in the tooltip). */
const barLabel = (cents: number) =>
  cents < 1_000_000 ? wholeDollars.format(cents / 100) : compactCents(cents)
const shortDay = new Intl.DateTimeFormat('en-CA', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})
const dayLabel = (day: string) => shortDay.format(new Date(`${day}T00:00:00Z`))

const axisTick = { fill: AXIS_TEXT, fontSize: 12 }

/** Chart card: title, the chart, and a button that swaps it for the same data as a table. */
function ChartCard({
  title,
  caption,
  chart,
  table,
}: {
  title: string
  caption?: string
  chart: ReactNode
  table: ReactNode
}) {
  const [asTable, setAsTable] = useState(false)
  return (
    <Card className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">{title}</h3>
          {caption && <p className="text-sm text-ink-soft">{caption}</p>}
        </div>
        <button
          type="button"
          onClick={() => setAsTable(!asTable)}
          aria-pressed={asTable}
          className="whitespace-nowrap rounded-lg px-2 py-1 text-sm font-semibold text-primary hover:bg-cream-dark"
        >
          {asTable ? 'Show chart' : 'Show table'}
        </button>
      </div>
      {asTable ? table : chart}
    </Card>
  )
}

function TooltipBox({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="rounded-xl border border-line bg-paper px-3 py-2 text-sm shadow-tile">
      <p className="font-semibold">{title}</p>
      {lines.map((l) => (
        <p key={l} className="text-ink-soft">
          {l}
        </p>
      ))}
    </div>
  )
}

type DayPoint = SalesSummary['byDay'][number]

function DayTooltip({ active, payload }: TooltipContentProps<number, string>) {
  const point = payload?.[0]?.payload as DayPoint | undefined
  if (!active || !point) return null
  return (
    <TooltipBox
      title={dayLabel(point.day)}
      lines={[
        formatCents(point.revenueCents),
        `${point.orders} ${point.orders === 1 ? 'order' : 'orders'}`,
      ]}
    />
  )
}

function BucketTooltip({ active, payload }: TooltipContentProps<number, string>) {
  const b = payload?.[0]?.payload as Bucket | undefined
  if (!active || !b) return null
  return <TooltipBox title={b.name} lines={[formatCents(b.revenueCents), `${b.units} sold`]} />
}

export function RevenueByDay({ days }: { days: DayPoint[] }) {
  return (
    <ChartCard
      title="Revenue by day"
      caption="Before tax, store time (Toronto)"
      chart={
        <div className="h-64">
          <ResponsiveContainer>
            <BarChart
              data={days}
              margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
              barCategoryGap={2}
            >
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis
                dataKey="day"
                tickFormatter={dayLabel}
                tick={axisTick}
                tickLine={false}
                axisLine={{ stroke: GRID }}
                minTickGap={24}
              />
              <YAxis
                tickFormatter={compactCents}
                tick={axisTick}
                tickLine={false}
                axisLine={false}
                width={56}
                allowDecimals={false}
              />
              <Tooltip content={DayTooltip} cursor={{ fill: CURSOR }} />
              <Bar
                dataKey="revenueCents"
                fill={MARK}
                radius={[4, 4, 0, 0]}
                maxBarSize={24}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      }
      table={
        <Table caption="Revenue by day">
          <thead>
            <tr>
              <Th>Day</Th>
              <Th className="text-right">Orders</Th>
              <Th className="text-right">Revenue</Th>
            </tr>
          </thead>
          <tbody>
            {days
              .filter((d) => d.orders > 0)
              .map((d) => (
                <tr key={d.day}>
                  <Td>{d.day}</Td>
                  <NumTd>{d.orders}</NumTd>
                  <NumTd>{formatCents(d.revenueCents)}</NumTd>
                </tr>
              ))}
          </tbody>
        </Table>
      }
    />
  )
}

/** Horizontal bars, largest first, value at the tip. Used for products and categories. */
export function RankedBars({
  title,
  caption,
  buckets,
  nameHeader,
}: {
  title: string
  caption?: string
  buckets: Bucket[]
  nameHeader: string
}) {
  const height = Math.max(120, buckets.length * 36 + 16)
  return (
    <ChartCard
      title={title}
      caption={caption}
      chart={
        <div style={{ height }}>
          <ResponsiveContainer>
            <BarChart
              data={buckets}
              layout="vertical"
              margin={{ top: 0, right: 64, bottom: 0, left: 0 }}
              barCategoryGap={8}
            >
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="name"
                width={150}
                tick={axisTick}
                tickLine={false}
                axisLine={{ stroke: GRID }}
              />
              <Tooltip content={BucketTooltip} cursor={{ fill: CURSOR }} />
              <Bar
                dataKey="revenueCents"
                fill={MARK}
                radius={[0, 4, 4, 0]}
                maxBarSize={24}
                isAnimationActive={false}
              >
                <LabelList
                  dataKey="revenueCents"
                  position="right"
                  formatter={(v) => barLabel(Number(v))}
                  style={{ fill: AXIS_TEXT, fontSize: 12 }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      }
      table={
        <Table caption={title}>
          <thead>
            <tr>
              <Th>{nameHeader}</Th>
              <Th className="text-right">Units</Th>
              <Th className="text-right">Revenue</Th>
            </tr>
          </thead>
          <tbody>
            {buckets.map((b) => (
              <tr key={b.name}>
                <Td>{b.name}</Td>
                <NumTd>{b.units}</NumTd>
                <NumTd>{formatCents(b.revenueCents)}</NumTd>
              </tr>
            ))}
          </tbody>
        </Table>
      }
    />
  )
}
