/**
 * Логотип: кресло одной линией и название просторными буквами. Рисунок лежит
 * в app/brand и подключён через стили: на тёмном фоне сам берётся светлый вариант.
 *
 * Размер задаётся высотой, ширина подстраивается.
 */
export function Logo({ className = 'h-7' }: { className?: string }) {
  return <span role="img" aria-label="Mebel" className={`logo ${className}`} />
}
