'use client'

/**
 * Самый крайний случай: упал общий каркас сайта, поэтому ни шапки,
 * ни нижнего меню тут нет — страницу приходится рисовать целиком.
 * Стили вписаны прямо сюда: файл globals.css в этот момент может быть
 * ещё не загружен.
 */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="ru">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#eef0f3',
          color: '#141c33',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          textAlign: 'center',
          padding: '24px',
        }}
      >
        <div>
          <div style={{ fontSize: '24px', fontWeight: 700, marginBottom: '12px' }}>
            Mebel
          </div>
          <p style={{ color: '#545d74', lineHeight: 1.6, maxWidth: '380px', margin: '0 auto 24px' }}>
            Сайт не смог загрузиться. Обновите страницу, обычно это помогает.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              background: '#21409a',
              color: '#fff',
              border: 0,
              borderRadius: '999px',
              padding: '12px 28px',
              fontSize: '15px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Обновить
          </button>
        </div>
      </body>
    </html>
  )
}
