import { AuthFrame } from '@/components/auth-frame'
import { NewPasswordForm } from '../reset/reset-forms'

export const metadata = { title: 'Новый пароль' }

export default function NewPasswordPage() {
  return (
    <AuthFrame title="Новый пароль" text="С ним будете входить в кабинет." picture="office">
      <NewPasswordForm />
    </AuthFrame>
  )
}
