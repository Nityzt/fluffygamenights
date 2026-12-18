import type { Order } from '../auth/api'
import type { Product } from '../catalog/api'
import { formatCents } from '../../lib/money'
import type { Sale } from './api'

// --- Store-local dates (America/Toronto), as YYYY-MM-DD ---------------------

const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' })

/** The store-local day of an ISO timestamp. */
const torontoDay = (iso: string | Date) => dayFormat.format(new Date(iso))

/** Today in the store's time zone. */
export const today = () => torontoDay(new Date())

/** Calendar arithmetic on YYYY-MM-DD strings (done in UTC, so no DST surprises). */
export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Every day from `from` to `to`, both inclusive. */
function daysBetween(from: string, to: string): string[] {
  const days: string[] = []
  for (let d = from; d <= to && days.length < 1000; d = addDays(d, 1)) days.push(d)
  return days
}

// --- Sales summary (for the dashboard) ------------------------------------

export interface Bucket {
  name: string
  revenueCents: number
  units: number
}

export interface SalesSummary {
  revenueCents: number
  orders: number
  units: number
  byDay: { day: string; revenueCents: number; orders: number }[]
  topProducts: Bucket[]
  byCategory: Bucket[]
}

/** Revenue of one order line: price times quantity, less any line discount; before tax. */
const lineRevenue = (item: Order['items'][number]) =>
  item.unitPriceCents * item.qty - item.discountCents

function addTo(map: Map<string, Bucket>, name: string, revenueCents: number, units: number) {
  const b = map.get(name) ?? { name, revenueCents: 0, units: 0 }
  b.revenueCents += revenueCents
  b.units += units
  map.set(name, b)
}

const byRevenue = (a: Bucket, b: Bucket) => b.revenueCents - a.revenueCents

/**
 * Totals for the dashboard, from full orders. Reads only the order's own price snapshots,
 * never live product prices; products are used only to look up each line's category.
 */
export function summarize(
  orders: Order[],
  products: Product[],
  categoryName: (slug: string) => string,
  from: string,
  to: string,
  topN = 8,
): SalesSummary {
  const categoryOf = new Map(products.map((p) => [p.id, p.category]))
  const days = new Map(
    daysBetween(from, to).map((d) => [d, { day: d, revenueCents: 0, orders: 0 }]),
  )
  const productBuckets = new Map<string, Bucket>()
  const categoryBuckets = new Map<string, Bucket>()
  let revenueCents = 0
  let units = 0

  for (const order of orders) {
    let orderRevenue = 0
    for (const item of order.items) {
      const revenue = lineRevenue(item)
      orderRevenue += revenue
      units += item.qty
      addTo(productBuckets, item.nameSnapshot, revenue, item.qty)
      const slug = categoryOf.get(item.productId)
      addTo(categoryBuckets, slug ? categoryName(slug) : 'Unknown', revenue, item.qty)
    }
    revenueCents += orderRevenue
    const day = days.get(torontoDay(order.createdAt))
    if (day) {
      day.revenueCents += orderRevenue
      day.orders += 1
    }
  }

  return {
    revenueCents,
    orders: orders.length,
    units,
    byDay: [...days.values()],
    topProducts: [...productBuckets.values()].sort(byRevenue).slice(0, topN),
    byCategory: [...categoryBuckets.values()].sort(byRevenue),
  }
}

// --- Sales report files (CSV and PDF) -------------------------------------

const REPORT_COLUMNS = [
  'Order',
  'Date',
  'Customer',
  'Email',
  'Items',
  'Status',
  'Total (incl. tax)',
]

const reportRow = (s: Sale) => [
  s.orderNumber,
  torontoDay(s.createdAt),
  s.customerName,
  s.customerEmail,
  String(s.itemCount),
  s.status,
  formatCents(s.totalCents),
]

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  // Revoking straight away can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Quotes a CSV cell; a leading = + - @ is escaped so spreadsheets don't run names as formulas. */
const csvCell = (raw: string) => {
  const value = /^[=+\-@]/.test(raw) ? `'${raw}` : raw
  return /[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value
}

export function downloadSalesCsv(sales: Sale[], filename: string) {
  const rows = [
    REPORT_COLUMNS,
    // Cents as a plain number in the CSV, so spreadsheets can sum it.
    ...sales.map((s) => [...reportRow(s).slice(0, 6), (s.totalCents / 100).toFixed(2)]),
  ]
  const csv = rows.map((r) => r.map(csvCell).join(',')).join('\r\n')
  download(new Blob([csv], { type: 'text/csv;charset=utf-8' }), filename)
}

/** A landscape PDF: title, filters, totals, then the order table. */
export async function downloadSalesPdf(sales: Sale[], filterLabel: string, filename: string) {
  // Loaded on demand: the PDF library is only needed when an admin exports.
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'letter' })
  const total = sales.reduce((sum, s) => sum + s.totalCents, 0)
  const units = sales.reduce((sum, s) => sum + s.itemCount, 0)

  doc.setFontSize(18)
  doc.text('fluffygamenights: sales report', 40, 48)
  doc.setFontSize(10)
  doc.setTextColor(91, 89, 102)
  doc.text(`Filters: ${filterLabel}`, 40, 68)
  doc.text(
    `Generated ${new Date().toLocaleString('en-CA', { timeZone: 'America/Toronto' })}`,
    40,
    82,
  )
  doc.setTextColor(43, 42, 51)
  doc.setFontSize(12)
  doc.text(
    `${sales.length} orders · ${units} items · ${formatCents(total)} total (incl. tax)`,
    40,
    106,
  )

  autoTable(doc, {
    startY: 120,
    head: [REPORT_COLUMNS],
    body: sales.map(reportRow),
    foot: [['Total', '', '', '', String(units), '', formatCents(total)]],
    styles: { fontSize: 9 },
    headStyles: { fillColor: [15, 118, 110] },
    footStyles: { fillColor: [242, 233, 214], textColor: [43, 42, 51] },
    columnStyles: { 4: { halign: 'right' }, 6: { halign: 'right' } },
  })
  doc.save(filename)
}
