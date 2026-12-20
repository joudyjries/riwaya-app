import { useEffect } from 'react'

import { updateSeo, type SeoOptions } from '@/lib/seo'

export function useDocumentTitle({ title, description, image }: SeoOptions) {
  useEffect(() => {
    updateSeo({ title, description, image })
  }, [description, image, title])
}
