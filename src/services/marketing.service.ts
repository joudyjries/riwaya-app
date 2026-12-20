import { marketingContent } from '@/features/marketing/data'
import { getMarketingContentSnapshot } from '@/stores/admin.store'
import type { MarketingContent } from '@/types/marketing'

export async function getMarketingContent(): Promise<MarketingContent> {
  return getMarketingContentSnapshot() ?? marketingContent
}
