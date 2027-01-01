'use client'

import { ErrorScreen, type ErrorProps } from '@/components/ui/error-screen'

/** Сбой внутри раздела: меню кабинета остаётся на месте. */
export default function SectionError(props: ErrorProps) {
  return <ErrorScreen {...props} home="/admin" homeLabel="К сводке" />
}
