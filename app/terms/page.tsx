import Link from 'next/link'
import { getDictionary } from '@/lib/locale'

export const metadata = {
  title: 'Условия использования',
  description:
    'Как работает площадка Mebel: что делает площадка, за что отвечает мастер, за что отвечает покупатель.',
}

export default async function TermsPage() {
  const dict = await getDictionary()

  return (
    <div className="page max-w-3xl! py-8 sm:py-14">
      <h1 className="display text-5xl text-text sm:text-6xl">{dict.terms.title}</h1>
      <p className="mt-4 text-lg text-text-muted">{dict.terms.lead}</p>

      <div className="mt-10 space-y-9">
        {dict.terms.sections.map((section) => (
          <section key={section.title}>
            <h2 className="display text-2xl text-text">{section.title}</h2>
            <div className="mt-3 space-y-3">
              {section.body.map((paragraph) => <p key={paragraph} className="text-text">{paragraph}</p>)}
            </div>
          </section>
        ))}
      </div>

      <p className="note mt-12">
            {dict.terms.footerStart}{' '}
            <Link href="/companies" className="link">
              {dict.terms.footerLink}
            </Link>{' '}
            {dict.terms.footerEnd}
      </p>
    </div>
  )
}
