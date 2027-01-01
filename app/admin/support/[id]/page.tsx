import Link from 'next/link'
import { notFound } from 'next/navigation'
import { closeSupportTicket } from '@/app/admin/actions'
import { SubmitButton } from '@/components/submit-button'
import { ScreenTitle } from '@/components/ui/states'
import { IconBack } from '@/components/ui-icons'
import { requireAdmin } from '@/lib/session'
import { cleanMessages, messageTime, type SupportStatus } from '@/lib/support'
import { AdminReply } from './admin-reply'

export const metadata = { title: 'Разговор' }

const STATE: Record<SupportStatus, string> = {
  ai: 'Отвечает помощник. Напишете вы, и он замолчит.',
  open: 'Человек ждёт вашего ответа.',
  answered: 'Вы ответили.',
  done: 'Разговор закрыт. Можно написать ещё, он откроется снова.',
}

/** Один разговор: вся переписка с помощником и ответ администратора. */
export default async function AdminSupportThread({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await requireAdmin()
  const id = Number((await params).id)
  if (!Number.isSafeInteger(id) || id < 1) notFound()

  const { data } = await supabase
    .from('support_tickets')
    .select('id, user_id, contact, page, status, admin_note, created_at, transcript')
    .eq('id', id)
    .limit(1)
  const ticket = data?.[0]
  if (!ticket) notFound()

  const { data: people } = ticket.user_id
    ? await supabase.from('profiles').select('full_name, phone').eq('id', ticket.user_id).limit(1)
    : { data: null }
  const person = people?.[0]

  const messages = cleanMessages(ticket.transcript)
  const contact = (ticket.contact as string | null) || (person?.phone as string | null) || null
  const mail = contact?.includes('@')
  const status = ticket.status as SupportStatus

  return (
    <div className="max-w-3xl">
      <Link href="/admin/support" prefetch={false} className="link mb-2 inline-flex min-h-11 items-center gap-1"><IconBack className="size-5" />Все разговоры</Link>

      <ScreenTitle title={<span className="[overflow-wrap:anywhere]">{person?.full_name || contact || 'Гость'}</span>} text={STATE[status]}>
        {contact && (
          <a href={mail ? `mailto:${contact}` : `tel:${contact.replace(/[^\d+]/g, '')}`} className="btn btn-glass max-w-full [overflow-wrap:anywhere]">{contact}</a>
        )}
        {status !== 'done' && (
          <form action={closeSupportTicket}>
            <input type="hidden" name="id" value={ticket.id} />
            <SubmitButton className="btn btn-glass">Закрыть разговор</SubmitButton>
          </form>
        )}
      </ScreenTitle>

      <div className="surface overflow-hidden">
        <div className="space-y-3 p-4 sm:p-6">
          {messages.map((m, i) => (
            <div key={i} className={`bubble ${m.role === 'admin' ? 'bubble-me' : m.role === 'user' ? 'bubble-accent' : ''}`}>
              <div className="num text-sm opacity-80">
                {m.role === 'admin' ? 'Вы' : m.role === 'user' ? 'Человек' : 'Помощник'}
                {messageTime(m.at) && `, ${messageTime(m.at)}`}
              </div>
              {m.text}
            </div>
          ))}
          {ticket.admin_note && <p className="text-text-muted">Ваша заметка: {ticket.admin_note}</p>}
        </div>
        <AdminReply id={ticket.id} count={messages.length} />
      </div>
    </div>
  )
}
