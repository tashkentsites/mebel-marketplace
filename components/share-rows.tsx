/** Доли одного целого: подпись, число и тонкая полоса. Число всегда подписано, цвет ничего не решает сам. */
export function ShareRows({ rows, total }: { rows: { label: string; value: number }[]; total: number }) {
  return (
    <dl className="mt-4 space-y-3.5">
      {rows.map((row) => (
        <div key={row.label} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5">
          <dt className="text-text-muted">{row.label}</dt>
          <dd className="num font-semibold text-text">{row.value.toLocaleString('ru-RU')}</dd>
          <span aria-hidden className="col-span-2 h-1.5 overflow-hidden rounded-full bg-sand">
            <span className="block h-full rounded-full bg-accent" style={{ width: `${total ? Math.min(100, (row.value / total) * 100) : 0}%` }} />
          </span>
        </div>
      ))}
    </dl>
  )
}
