'use client'
import { useTranslations } from 'next-intl'
import { PageError } from '@/components/ui/page-error'
export default function EvaluationsError({
  reset,
}: {
  error: Error
  reset: () => void
}) {
  const t = useTranslations('Common')
  return (
    <PageError
      message={t('genericError')}
      retryLabel={t('retry')}
      reset={reset}
    />
  )
}
