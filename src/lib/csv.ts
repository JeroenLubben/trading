import { rMultiple } from './stats'
import type { Trade } from '../types'

const HEADERS = [
  'mode',
  'date',
  'time',
  'symbol',
  'direction',
  'position_size',
  'entry_price',
  'exit_price',
  'stop_loss',
  'take_profit',
  'risk_amount',
  'realized_pnl',
  'r_multiple',
  'tags',
  'note',
]

function escapeCsvField(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

export function tradesToCsv(trades: Trade[]): string {
  const sorted = [...trades].sort(
    (a, b) =>
      a.trade_date.localeCompare(b.trade_date) || (a.trade_time ?? '').localeCompare(b.trade_time ?? ''),
  )

  const rows = sorted.map((t) => {
    const r = rMultiple(t)
    const fields = [
      t.is_training ? 'training' : 'live',
      t.trade_date,
      t.trade_time ?? '',
      t.symbol,
      t.direction,
      t.position_size ?? '',
      t.entry_price ?? '',
      t.exit_price ?? '',
      t.stop_loss ?? '',
      t.take_profit ?? '',
      t.risk_amount ?? '',
      t.realized_pnl ?? '',
      r != null ? r.toFixed(2) : '',
      (t.tags ?? []).join('; '),
      t.note ?? '',
    ]
    return fields.map((f) => escapeCsvField(String(f))).join(',')
  })

  return [HEADERS.join(','), ...rows].join('\n')
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
