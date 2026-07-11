import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/ui/page-loading'
export default async function Loading() {
  const t = await getTranslations('Common')
  return <PageLoading label={t('loading')} />
}
