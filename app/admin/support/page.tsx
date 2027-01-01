import Link from 'next/link'
import { ScreenTitle } from '@/components/ui/states'
import { IconChevron } from '@/components/ui-icons'
import { requireAdmin } from '@/lib/session'
import { cleanMessages, messageTime, type SupportStatus } from '@/lib/support'

export const metadata = { title: 'Поддержка' }

type Row = {
  id: number
  user_id: string | null
  contact: string | null
  status: SupportStatus
  created_at: string
  updated_at: string | null
  transcript: unknown
}

const COLUMNS = 'id, user_id, contact, status, created_at, updated_at, transcript'
const SPEAKER = { user: '', assistant: 'Помощник: ', admin: 'Вы: ' }

/**
 * Все разговоры с поддержкой, и те, где справился помощник.
 * Сверху — кто ждёт ответа. Нажал на строку — открылась переписка.
 */
export default async function AdminSupportPage() {
  const { supabase } = await requireAdmin()

  // Ждущих берём отдельно: их не должны вытеснить сотни бесед с помощником
  const [{ data: waiting }, { data: others }] = await Promise.all([
    supabase.from('support_tickets').select(COLUMNS).eq('status', 'open').order('updated_at').limit(100),
    supabase
      .from('support_tickets')
      .select(COLUMNS)
      .neq('status', 'open')
      .order('updated_at', { ascending: false })
      .limit(100),
  ])
  const open = (waiting ?? []) as Row[]
  const rest = (others ?? []) as Row[]

  const ids = [...new Set([...open, ...rest].flatMap((t) => (t.user_id ? [t.user_id] : [])))]
  const { data: people } = ids.length
    ? await supabase.from('profiles').select('id, full_name').in('id', ids)
    : { data: [] }
  const names = new Map((people ?? []).map((p) => [p.id as string, p.full_name as string | null]))

  const by = (status: SupportStatus) => rest.filter((t) => t.status === status)

  return (
    <div className="max-w-4xl space-y-8">
      <ScreenTitle title="Поддержка" text="Ответьте в любом разговоре: человек увидит ответ в чате на сайте, а помощник в этом разговоре замолчит." />

      <Group title="Ждут вашего ответа" rows={open} names={names} empty="Никто не ждёт." />
      <Group title="Вы ответили" rows={by('answered')} names={names} />
      <Group title="Говорили с помощником" rows={by('ai')} names={names} />

      {by('done').length > 0 && (
        <details>
          <summary className="link inline-flex min-h-11 items-center">
            Закрытые: {by('done').length}
          </summary>
          <div className="mt-3">
            <Group rows={by('done')} names={names} />
          </div>
        </details>
      )}
    </div>
  )
}

function Group({
  title,
  rows,
  names,
  empty,
}: {
  title?: string
  rows: Row[]
  names: Map<string, string | null>
  empty?: string
}) {
  if (rows.length === 0 && !empty) return null
  return (
    <section>
      {title && <h2 className="display mb-3 text-2xl text-text">{title}</h2>}
      {rows.length === 0 ? (
        <p className="surface px-6 py-8 text-text-muted">{empty}</p>
      ) : (
        <ul className="surface rows overflow-hidden">
          {rows.map((t) => {
            const last = cleanMessages(t.transcript).at(-1)
            const who = (t.user_id && names.get(t.user_id)) || t.contact || 'Гость'
            return (
              <li key={t.id}>
                <Link href={`/admin/support/${t.id}`} prefetch={false} className="row row-hover">
                  <span aria-hidden className="avatar">{who.charAt(0).toUpperCase()}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="truncate font-semibold text-text">{who}</span>
                      <span className="num shrink-0 text-[0.9375rem] text-text-muted">{messageTime(t.updated_at ?? t.created_at)}</span>
                    </span>
                    {last && <span className="mt-0.5 block truncate text-text-muted">{SPEAKER[last.role]}{last.text}</span>}
                  </span>
                  <IconChevron className="size-5 shrink-0 text-text-muted" />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
