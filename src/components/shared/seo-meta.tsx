import { useEffect } from 'react'

import { useDocumentTitle } from '@/hooks/use-document-title'
import { siteConfig } from '@/config/site'

interface SeoMetaProps {
  title: string
  description: string
  image?: string
}

export function SeoMeta({ title, description, image }: SeoMetaProps) {
  useDocumentTitle({ title: `${title} | ${siteConfig.name}`, description, image })

  useEffect(() => {
    const url = `${siteConfig.url}${window.location.pathname}`
    const scriptId = 'riwaya-structured-data'
    const existingScript = document.getElementById(scriptId)
    const script = existingScript instanceof HTMLScriptElement ? existingScript : document.createElement('script')
    script.id = scriptId
    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': window.location.pathname.startsWith('/templates/') ? 'CreativeWork' : window.location.pathname === '/' ? 'WebSite' : 'WebPage',
      name: `${title} | ${siteConfig.name}`,
      description,
      url,
      ...(image ? { image } : {}),
      isPartOf: { '@type': 'WebSite', name: siteConfig.name, url: siteConfig.url },
      publisher: { '@type': 'Organization', name: siteConfig.name, url: siteConfig.url },
    })
    if (!existingScript) document.head.appendChild(script)

    const canonical = document.querySelector('link[rel="canonical"]')
    canonical?.setAttribute('href', url)
  }, [description, image, title])

  return null
}
