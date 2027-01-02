import Link from 'next/link'
import { IconChevron } from '@/components/ui-icons'
import { ScreenHeader } from '@/components/settings-list'

export const metadata = { title: 'Помощь и связь' }

const FAQ = [
  {
    q: 'Как попасть в каталог?',
    a: 'Заполните мастерскую в профиле: название, телефон, район и чем занимаетесь. Администратор проверит её, обычно в течение дня, и откроет вас в каталоге.',
  },
  {
    q: 'Почему мою работу не видно?',
    a: 'Каждая новая работа проходит автоматическую проверку. Если замечаний нет, она сразу появляется в каталоге. Если в кабинете стоит «На проверке», её посмотрит администратор, обычно за день. После изменения названия, цены, описания или фото проверка проходит заново.',
  },
  {
    q: 'Кто берёт деньги за заказ?',
    a: 'Никто, кроме вас. Площадка не участвует в сделке и не берёт комиссию с заказов. Покупатель платит мастеру напрямую.',
  },
  {
    q: 'Как поднять свои работы выше?',
    a: 'В кабинете есть «Продвижение»: оплаченное поднятие ставит вашу мебель выше других на несколько часов или дней.',
  },
  {
    q: 'Забыл пароль',
    a: 'На странице входа нажмите «Забыли пароль?», придёт письмо со ссылкой. Или входите по коду из письма.',
  },
]

export default function HelpPage() {
  return (
    <div className="page max-w-3xl! py-6 sm:py-10">
      <ScreenHeader title="Помощь и связь" />

      <div className="surface rows overflow-hidden">
        {FAQ.map((item) => (
          <details key={item.q} className="group/q">
            <summary className="row row-hover min-h-14 justify-between font-semibold text-text">
              {item.q}
              <IconChevron className="size-5 shrink-0 rotate-90 text-text-muted transition-transform duration-200 group-open/q:-rotate-90" />
            </summary>
            <p className="animate-fade px-5 pb-5 text-text-muted">{item.a}</p>
          </details>
        ))}
      </div>

      <section className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="display text-2xl text-text">Не нашли ответ?</h2>
          <p className="mt-1 text-text-muted">Напишите, разберёмся.</p>
        </div>
        <Link href="/support" prefetch={false} className="btn btn-primary btn-lg">Написать в поддержку</Link>
      </section>
    </div>
  )
}
