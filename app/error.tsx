'use client'

import { ErrorScreen, type ErrorProps } from '@/components/ui/error-screen'

export default function PageError(props: ErrorProps) {
  return <ErrorScreen {...props} />
}
