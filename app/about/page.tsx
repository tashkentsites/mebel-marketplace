import Link from 'next/link'
import { FurniturePicture } from '@/components/furniture-picture'
import { getDictionary } from '@/lib/locale'

export const metadata = {
  title: 'О площадке',
  description:
    'Мебельщики Ташкента на одном сайте. Смотрите их работы и звоните сами. Мастеру — бесплатная страница и заявки в Telegram.',
}

export default async function AboutPage() {
  const dict = await getDictionary()
  const t = dict.about

  return (
    <div className="page py-8 sm:py-14">
      <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
        <div>
          <h1 className="display text-5xl text-text sm:text-7xl">{t.title}</h1>
          <p className="mt-5 max-w-lg text-lg text-text-muted">{t.lead}</p>
          <div className="mt-7 flex flex-wrap gap-2">
            <Link href="/catalog" prefetch={false} className="btn btn-primary btn-lg">{t.findMaster}</Link>
            <Link href="/auth" prefetch={false} className="btn btn-glass btn-lg">{t.signIn}</Link>
          </div>
        </div>
        <FurniturePicture slug="kitchens" priority className="h-auto w-full rounded-4xl" />
      </section>

      {/* Это и правда порядок действий, поэтому с номерами */}
      <section className="mt-20">
        <h2 className="display text-4xl text-text sm:text-5xl">{t.howTitle}</h2>
        <ol className="mt-8 grid gap-x-10 gap-y-8 md:grid-cols-3">
          {t.steps.map((step, index) => (
            <li key={step.title} className="border-t-2 border-accent pt-5">
              <span className="display text-5xl text-link">{index + 1}</span>
              <h3 className="display mt-3 text-2xl text-text">{step.title}</h3>
              <p className="mt-2 text-text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-20 grid grid-cols-1 gap-x-14 gap-y-8 rounded-4xl bg-accent p-6 text-white sm:p-12 lg:grid-cols-[5fr_7fr]">
        <div>
          <h2 className="display text-4xl sm:text-5xl">{t.masterTitle}</h2>
          <p className="mt-4 text-lg text-white/85">{t.masterText}</p>
          <Link href="/auth" prefetch={false} className="btn btn-light btn-lg mt-7">{t.becomeMaster}</Link>
        </div>
        <dl className="divide-y divide-white/20">
          {t.why.map((item) => (
            <div key={item.title} className="py-4 first:pt-0 last:pb-0 sm:grid sm:grid-cols-[8rem_1fr] sm:gap-6">
              <dt className="font-bold">{item.title}</dt>
              <dd className="mt-1 text-white/85 sm:mt-0">{item.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-20 max-w-3xl">
        <h2 className="display text-4xl text-text sm:text-5xl">{t.moneyTitle}</h2>
        <p className="mt-4 text-lg text-text-muted">{t.moneyText}</p>
      </section>
    </div>
  )
}
