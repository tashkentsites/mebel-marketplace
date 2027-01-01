import Link from 'next/link'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { ConfirmForm } from '@/components/ui/confirm'
import { ScreenHeader } from '@/components/settings-list'
import { IconGlobe, IconLock, IconMoon, IconTrash } from '@/components/ui-icons'
import { createClient, currentUser } from '@/lib/supabase/server'
import { deleteOwnAccount } from './actions'
import { LanguageSetting, ThemeSetting } from './settings-controls'

export const metadata = { title: 'Настройки' }

const KEYS = [
  ['Ctrl K', 'Найти что угодно'],
  ['/', 'Поиск на этом экране'],
  ['N', 'Записать заказ'],
  ['V', 'Доска или список заказов'],
]

function Row({ icon, title, hint, children }: { icon: React.ReactNode; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-5 sm:px-6">
      <span className="text-text-muted max-sm:hidden">{icon}</span>
      <div className="min-w-0 flex-1 basis-56">
        <h2 className="font-semibold text-text">{title}</h2>
        {hint && <p className="mt-0.5 text-[0.9375rem] text-text-muted">{hint}</p>}
      </div>
      <div className="max-sm:w-full">{children}</div>
    </section>
  )
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const { error } = await searchParams
  const supabase = await createClient()

  const user = await currentUser()
  if (!user) redirect('/auth?next=/profile/settings')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()

  const store = await cookies()
  const theme = store.get('theme')?.value === 'dark' ? 'dark' : 'light'

  return (
    <div className="page max-w-3xl! py-6 sm:py-10">
      <ScreenHeader title="Настройки" />

      {error && (
        <p role="alert" className="note note-error mb-4">{error}</p>
      )}

      <div className="surface rows">
        <Row icon={<IconGlobe />} title="Язык">
          <LanguageSetting />
        </Row>
        <Row icon={<IconMoon />} title="Оформление" hint="«Как в системе» само темнеет вечером вместе с телефоном.">
          <ThemeSetting initial={theme} />
        </Row>
        <Row icon={<IconLock />} title="Пароль">
          <Link href="/auth/new-password" prefetch={false} className="btn btn-glass max-sm:w-full">Сменить пароль</Link>
        </Row>
        {profile?.role !== 'admin' && (
          <Row icon={<IconTrash />} title="Удаление аккаунта" hint="Вместе с мастерской, работами, заказами и клиентами.">
            <ConfirmForm
              action={deleteOwnAccount}
              trigger="Удалить аккаунт"
              triggerClass="btn btn-danger max-sm:w-full"
              title="Удалить аккаунт?"
              text="Вместе с ним исчезнут мастерская, работы, заказы и клиенты. Вернуть это будет нельзя."
              confirm="Удалить навсегда"
            />
          </Row>
        )}
      </div>

      <section className="mt-8 max-lg:hidden">
        <h2 className="display text-2xl text-text">Быстрые клавиши</h2>
        <dl className="mt-3 grid grid-cols-2 gap-x-10 gap-y-2.5">
          {KEYS.map(([keys, what]) => (
            <div key={what} className="flex items-center justify-between gap-4">
              <dt className="text-text-muted">{what}</dt>
              <dd className="flex gap-1">{keys.split(' ').map((k) => <kbd key={k} className="kbd">{k}</kbd>)}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}
