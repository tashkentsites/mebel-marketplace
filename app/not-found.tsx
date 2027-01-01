import Link from 'next/link'
import { FurniturePicture } from '@/components/furniture-picture'

/** Страница не нашлась: обычная страница сайта, с которой есть куда уйти. */
export default function NotFound() {
  return (
    <div className="page flex flex-col items-center py-14 text-center sm:py-20">
      <FurniturePicture slug="bedroom-living" className="h-auto w-full max-w-md rounded-4xl" />
      <h1 className="display mt-9 text-5xl text-text">Такой страницы нет</h1>
      <p className="mt-3 max-w-md text-lg text-text-muted">
        Мастер мог снять объявление, или в ссылке опечатка. Вся мебель, которая есть сейчас, лежит в каталоге.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-2">
        <Link href="/catalog" prefetch={false} className="btn btn-primary btn-lg">Открыть каталог</Link>
        <Link href="/" prefetch={false} className="btn btn-glass btn-lg">На главную</Link>
      </div>
    </div>
  )
}
