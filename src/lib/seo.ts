export interface SeoOptions {
  title: string
  description: string
  image?: string
}

export function updateSeo({ title, description, image }: SeoOptions) {
  document.title = title
  document.documentElement.querySelector('meta[name="description"]')?.setAttribute('content', description)
  document.documentElement.querySelector('meta[property="og:title"]')?.setAttribute('content', title)
  document.documentElement.querySelector('meta[property="og:description"]')?.setAttribute('content', description)
  document.documentElement.querySelector('meta[name="twitter:title"]')?.setAttribute('content', title)
  document.documentElement.querySelector('meta[name="twitter:description"]')?.setAttribute('content', description)
  document.documentElement.querySelector('meta[property="og:url"]')?.setAttribute('content', window.location.href)
  document.documentElement.querySelector('link[rel="canonical"]')?.setAttribute('href', window.location.href)

  if (image) {
    document.documentElement
      .querySelector('meta[property="og:image"]')
      ?.setAttribute('content', image)
    document.documentElement
      .querySelector('meta[name="twitter:image"]')
      ?.setAttribute('content', image)
  }
}
