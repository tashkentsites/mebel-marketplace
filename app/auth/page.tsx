import { redirect } from 'next/navigation'
import { AuthFrame } from '@/components/auth-frame'
import { getDictionary } from '@/lib/locale'
import { safePath } from '@/lib/safe-path'
import { currentUser } from '@/lib/supabase/server'
import { AuthForm } from './auth-form'

export const metadata = {
  title: 'Вход и регистрация',
  description: 'Кабинет мебельщика и личный кабинет покупателя на площадке Mebel.',
}

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; role?: string; error?: string }>
}) {
  const { next: nextParam, role: roleParam, error } = await searchParams
  const dict = await getDictionary()
  const role = roleParam === 'buyer' ? 'buyer' : 'seller'

  const next = safePath(nextParam, role === 'buyer' ? '/account' : '/dashboard')

  // Уже вошёл — сразу в кабинет. Если база недоступна, показываем форму.
  let signedIn = false
  try {
    const user = await currentUser()
    signedIn = Boolean(user)
  } catch {
    signedIn = false
  }

  if (signedIn) redirect(next)

  const heading = role === 'buyer' ? dict.auth.buyerTitle : dict.auth.sellerTitle
  const subtitle = role === 'buyer' ? dict.auth.buyerSubtitle : dict.auth.sellerSubtitle

  const buyer = role === 'buyer'

  return (
    <AuthFrame title={heading} text={subtitle} picture={buyer ? 'bedroom-living' : 'kitchens'}>
      {error === 'link' && <p className="note mb-4">{dict.auth.linkExpired}</p>}

      <AuthForm next={next} role={role} />

      <p className="mt-6 text-center text-text-muted">
        {buyer ? dict.auth.orSeller : dict.auth.orBuyer}{' '}
        <a href={buyer ? '/auth' : '/auth?role=buyer'} className="link">{buyer ? dict.auth.orSellerLink : dict.auth.orBuyerLink}</a>
      </p>
    </AuthFrame>
  )
}
