import { AuthFrame } from '@/components/auth-frame'
import { RequestResetForm } from './reset-forms'

export const metadata = { title: 'Восстановление пароля' }

export default function ResetPage() {
  return (
    <AuthFrame title="Забыли пароль" text="Пришлём на почту ссылку, по ней зададите новый." picture="office">
      <RequestResetForm />
    </AuthFrame>
  )
}
