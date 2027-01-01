import { CodeForm } from './code-form'

export const metadata = { title: 'Вход по коду' }

export default async function CodePage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const { role: roleParam } = await searchParams
  const role = roleParam === 'buyer' ? 'buyer' : 'seller'

  return <CodeForm role={role} />
}
