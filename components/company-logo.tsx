'use client'

import { useState } from 'react'

/**
 * Логотип мастерской. Нет картинки или она не открылась — первая буква
 * названия: пустой или битый квадрат рядом с работой выглядит как поломка.
 * Размер и скругление задаёт место, где логотип стоит.
 */
export function CompanyLogo({ name, url, className = '' }: { name: string; url: string | null; className?: string }) {
  const [broken, setBroken] = useState<string | null>(null)

  return (
    <span className={`avatar display ${className}`}>
      {url && broken !== url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          // Картинка могла не открыться ещё до того, как ожила страница: тогда onError уже не придёт
          ref={(img) => {
            if (img?.complete && img.naturalWidth === 0) setBroken(url)
          }}
          src={url}
          alt=""
          onError={() => setBroken(url)}
        />
      ) : (
        name.charAt(0).toUpperCase()
      )}
    </span>
  )
}
