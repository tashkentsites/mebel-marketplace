import { redirect } from 'next/navigation'
import { AuthFrame } from '@/components/auth-frame'
import { getDictionary } from '@/lib/locale'
import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/session'
import { WelcomeForm } from './welcome-form'

export const metadata = { title: 'Знакомимся' }

export default async function WelcomePage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next } = await searchParams
  const dict = await getDictionary()
  const supabase = await createClient()

  const user = await requireUser('/auth')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role, onboarded')
    .eq('id', user.id)
    .maybeSingle()

  // Уже знакомились — второй раз не спрашиваем
  if (profile?.onboarded) redirect(profile.role === 'seller' ? '/dashboard' : '/account')

  // Имя из аккаунта Google подставляем как подсказку — его можно стереть и написать своё
  const suggested =
    profile?.full_name ??
    (user.user_metadata?.full_name as string | undefined) ??
    (user.user_metadata?.name as string | undefined) ??
    ''

  const role = next?.startsWith('/dashboard') || profile?.role === 'seller' ? 'seller' : 'buyer'

  return (
    <AuthFrame title={dict.welcome.title} text={dict.welcome.subtitle}>
      <WelcomeForm suggestedName={suggested} role={role} />
      <p className="mt-5 text-center text-text-muted">{dict.welcome.note}</p>
    </AuthFrame>
  )
}
