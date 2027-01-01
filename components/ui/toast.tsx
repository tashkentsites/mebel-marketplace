'use client'

import { useSyncExternalStore } from 'react'

type Tone = 'plain' | 'done' | 'error'
type Toast = { id: number; text: string; tone: Tone; action?: { label: string; run: () => void }; leaving?: boolean }

/* Хранилище вне React: уведомление можно показать из любого места кода. */
let items: Toast[] = []
let nextId = 1
const listeners = new Set<() => void>()
const timers = new Map<number, ReturnType<typeof setTimeout>>()
const EMPTY: Toast[] = []

function set(next: Toast[]) {
  items = next
  listeners.forEach((l) => l())
}

export function dismissToast(id: number) {
  clearTimeout(timers.get(id))
  timers.delete(id)
  set(items.map((t) => (t.id === id ? { ...t, leaving: true } : t)))
  setTimeout(() => set(items.filter((t) => t.id !== id)), 200)
}

export function toast(text: string, options: { tone?: Tone; action?: Toast['action']; ms?: number } = {}) {
  const id = nextId++
  // Больше трёх сразу не читают
  set([...items.slice(-2), { id, text, tone: options.tone ?? 'plain', action: options.action }])
  timers.set(id, setTimeout(() => dismissToast(id), options.ms ?? (options.action ? 6000 : 3500)))
  return id
}

/**
 * Удаление с отменой: предмет пропадает с экрана сразу, а в базу
 * команда уходит через шесть секунд. «Отменить» до этого возвращает всё.
 */
export function toastUndo(
  text: string,
  { commit, undo, label = 'Отменить' }: { commit: () => void | Promise<void>; undo: () => void; label?: string },
) {
  let cancelled = false
  const timer = setTimeout(() => {
    if (!cancelled) void commit()
  }, 6000)
  toast(text, {
    ms: 5900,
    action: {
      label,
      run: () => {
        cancelled = true
        clearTimeout(timer)
        undo()
      },
    },
  })
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Место для уведомлений. Стоит один раз в app/layout.tsx. */
export function Toaster() {
  const list = useSyncExternalStore(subscribe, () => items, () => EMPTY)

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-[70] flex flex-col items-center gap-2 px-4 lg:bottom-6"
    >
      {list.map((t) => (
        <div
          key={t.id}
          className={`toast glass-sheet pointer-events-auto flex min-h-13 max-w-full items-center gap-3 rounded-full py-1.5 pl-5 ${t.action ? 'pr-1.5' : 'pr-5'} ${t.leaving ? 'toast-out' : ''}`}
        >
          {t.tone !== 'plain' && (
            <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${t.tone === 'done' ? 'bg-status-done' : 'bg-status-error'}`} />
          )}
          <span className="min-w-0 font-semibold leading-snug">{t.text}</span>
          {t.action && (
            <button
              type="button"
              className="btn btn-primary btn-sm shrink-0"
              onClick={() => {
                t.action?.run()
                dismissToast(t.id)
              }}
            >
              {t.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
