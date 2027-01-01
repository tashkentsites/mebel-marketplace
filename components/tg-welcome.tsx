import { Logo } from '@/components/logo'
import { TgOpenOutside } from '@/components/tg-open-outside'
import { TgSignIn } from '@/components/tg-signin'

/**
 * Первый экран мини-приложения.
 *
 * Мини-приложение — это витрина цифр для мастера, у которого уже есть
 * мастерская. Поэтому здесь только вход. Всё, что требует большого экрана
 * (регистрация, заполнение мастерской, загрузка работ), уводим браузером
 * наружу, а не подменяем окошко Telegram целым сайтом.
 */
export function TgWelcome({
  state,
  error,
}: {
  state: 'guest' | 'no-company'
  /** Вошёл через Google почтой, которой у нас нет */
  error?: string
}) {
  if (state === 'no-company') {
    return (
      <div className="px-4 py-10 text-center">
        <div className="display text-3xl text-text">Почти всё</div>
        <p className="mx-auto mt-3 max-w-xs leading-relaxed text-text-muted">
          Осталось завести мастерскую: название, телефон, чем занимаетесь.
          Это делается на сайте, там есть загрузка фото и выбор района.
        </p>
        <TgOpenOutside
          path="/profile/company"
          className="btn btn-primary btn-lg mt-6 w-full"
        >
          Заполнить на сайте
        </TgOpenOutside>
        <p className="hint mt-3">
          Откроется браузером. Закончите, и возвращайтесь сюда за цифрами.
        </p>
      </div>
    )
  }

  return (
    <div className="px-4 py-7">
      <div className="text-center">
        <Logo className="mx-auto h-8" />
        <h1 className="display mt-5 text-3xl text-text">Кабинет мастера</h1>
        <p className="mx-auto mt-2 max-w-xs text-text-muted">
          Заявки, клиенты и цифры, не выходя из Telegram
        </p>
      </div>

      {error === 'no-account' && (
        <div className="note note-error mt-6">
          <b>Этой почты у нас ещё нет.</b>
          <br />
          Зарегистрироваться можно на сайте. Или войдите другим аккаунтом Google.
        </div>
      )}

      <div className="mt-6">
        <TgSignIn />
      </div>
    </div>
  )
}
