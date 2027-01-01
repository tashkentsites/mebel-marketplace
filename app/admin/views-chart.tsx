'use client'

import { useState } from 'react'

type Day = { day: string; views: number }
export type Metric = { id: string; tab: string; title: string; empty: string; days: Day[] }

const name = (day: string, weekday: 'short' | 'long' = 'short') =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('ru-RU', { weekday, day: 'numeric', month: 'long', timeZone: 'UTC' })

/** Ближайшее круглое число сверху: шкала 0, 50, 100, а не 0, 37, 74 */
function roundUp(value: number) {
  const step = 10 ** Math.floor(Math.log10(Math.max(1, value)))
  return [1, 2, 4, 5, 10].map((k) => k * step).find((v) => v >= value) ?? value
}

/** Две недели по дням. Наведите или нажмите на день, сверху встанет его число. Показатель один за раз: у них разный масштаб. */
export function ViewsChart({ metrics }: { metrics: Metric[] }) {
  const [id, setId] = useState(metrics[0].id)
  const [picked, setPicked] = useState<number | null>(null)
  const { days, title, empty } = metrics.find((m) => m.id === id) ?? metrics[0]
  const total = days.reduce((sum, d) => sum + d.views, 0)
  const top = roundUp(Math.max(2, ...days.map((d) => d.views)))
  const chosen = picked === null ? null : days[picked]

  return (
    <section className="surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-text-muted">{title}</h2>
        {metrics.length > 1 && (
          <div className="segmented">
            {metrics.map((m) => (
              <button key={m.id} type="button" aria-pressed={m.id === id} onClick={() => { setId(m.id); setPicked(null) }}>{m.tab}</button>
            ))}
          </div>
        )}
      </div>
      <p aria-live="polite" className="mt-1 flex flex-wrap items-baseline gap-x-3">
        <span className="display num text-5xl text-text">{(chosen?.views ?? total).toLocaleString('ru-RU')}</span>
        <span className="text-text-muted">{chosen ? name(chosen.day, 'long') : 'за две недели'}</span>
      </p>

      {total === 0 ? (
        <p className="mt-6 text-text-muted">{empty}</p>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-[auto_1fr] gap-x-3">
            <div aria-hidden className="num relative h-44 w-9 text-right text-sm text-text-muted">
              {[top, top / 2, 0].map((v, i) => (
                <span key={v} className="absolute right-0 -translate-y-1/2" style={{ top: `${i * 50}%` }}>{v.toLocaleString('ru-RU')}</span>
              ))}
            </div>
            <div className="relative h-44" onMouseLeave={() => setPicked(null)}>
              {[0, 50, 100].map((y) => <span key={y} aria-hidden className="absolute inset-x-0 h-px bg-line" style={{ top: `${y}%` }} />)}
              <div className="absolute inset-0 flex">
                {days.map((d, i) => (
                  <button
                    key={d.day}
                    type="button"
                    aria-label={`${name(d.day, 'long')}: ${d.views}`}
                    onMouseEnter={() => setPicked(i)}
                    onFocus={() => setPicked(i)}
                    onBlur={() => setPicked(null)}
                    onClick={() => setPicked(i)}
                    className="flex h-full flex-1 items-end justify-center rounded-sm"
                  >
                    <span
                      className={`block w-full max-w-6 rounded-t-[4px] transition-colors duration-150 ${picked === null || picked === i ? 'bg-accent' : 'bg-accent/35'}`}
                      style={{ height: `${(d.views / top) * 100}%`, marginInline: '1px' }}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div aria-hidden className="num col-start-2 mt-2 flex text-sm text-text-muted">
              {days.map((d, i) => (
                <span key={d.day} className={`flex-1 text-center ${(days.length - 1 - i) % 2 ? 'max-sm:invisible' : ''} ${picked === i ? 'font-semibold text-text' : ''}`}>{Number(d.day.slice(8))}</span>
              ))}
            </div>
          </div>
          <details className="mt-4">
            <summary className="link inline-flex min-h-11 items-center">Числами</summary>
            <table className="num w-full max-w-sm">
              <tbody>
                {days.toReversed().map((d) => (
                  <tr key={d.day} className="border-b border-line last:border-0">
                    <th scope="row" className="py-2 text-left font-normal text-text-muted">{name(d.day)}</th>
                    <td className="py-2 text-right">{d.views.toLocaleString('ru-RU')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
    </section>
  )
}
