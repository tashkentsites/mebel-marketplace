import { ScreenTitle } from '@/components/ui/states'
import { markNoBot } from '@/lib/admin-signals'
import { requireAdmin } from '@/lib/session'
import { CompaniesView, type CompanyStats } from '../companies-view'

export const metadata = { title: 'Мастерские' }

/** Все мастерские площадки с их цифрами. */
export default async function AdminCompaniesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams
  const { supabase } = await requireAdmin()

  const [{ data }, { data: pictures }, { data: silent }] = await Promise.all([
    supabase.rpc('admin_company_stats'),
    supabase.from('companies').select('id, logo_url').not('logo_url', 'is', null),
    supabase.from('companies_private').select('id').eq('status', 'active').is('telegram_chat_id', null),
  ])

  return (
    <>
      <ScreenTitle title="Мастерские" text="Нажмите на мастерскую, чтобы увидеть её работы, заявки и отзывы." />
      <CompaniesView
        companies={markNoBot((data ?? []) as CompanyStats[], silent)}
        logos={Object.fromEntries((pictures ?? []).map((c) => [c.id as number, c.logo_url as string]))}
        start={status ?? ''}
      />
    </>
  )
}
