import { NoCompany } from '@/app/dashboard/no-company'
import { getSellerContext } from '@/lib/session'
import { ClientsView, type ClientRow } from './clients-view'

export const metadata = { title: 'Клиенты' }

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  const { supabase, company } = await getSellerContext()
  if (!company) return <NoCompany title="Клиенты" text="Клиенты собираются из заявок, а заявки приходят на страницу мастерской." />

  const { data } = await supabase
    .from('clients')
    .select('*, orders (id, status)')
    .eq('company_id', company.id)
    .order('created_at', { ascending: false })
    .limit(300)

  return <ClientsView key={q} clients={(data ?? []) as unknown as ClientRow[]} start={typeof q === 'string' ? q : ''} />
}
