import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react'

type ResponsiveImageProps = ImgHTMLAttributes<HTMLImageElement> & {
  avifSrcSet?: string
  sources?: { media: string; type: string; srcSet: string }[]
  defer?: boolean
}

export function ResponsiveImage({ avifSrcSet, sources, defer = true, src, srcSet, sizes, width, height, loading, decoding = 'async', ...props }: ResponsiveImageProps) {
  const image = useRef<HTMLImageElement>(null)
  const [requested, setRequested] = useState(false)
  const active = !defer || requested
  const placeholder = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + (Number(width) || 1) + '" height="' + (Number(height) || 1) + '"/>',
  )

  useEffect(() => {
    const element = image.current
    if (!defer || requested || !element) return
    if (!('IntersectionObserver' in window)) {
      const frame = requestAnimationFrame(() => setRequested(true))
      return () => cancelAnimationFrame(frame)
    }
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      setRequested(true)
      observer.disconnect()
    }, { rootMargin: '200px 0px' })
    observer.observe(element)
    return () => observer.disconnect()
  }, [defer, requested])

  return (
    <picture className="responsive-picture">
      {sources?.map((source) => <source key={source.media + source.type} media={source.media} type={source.type} srcSet={active ? source.srcSet : undefined} sizes={sizes} />)}
      {avifSrcSet && <source type="image/avif" srcSet={active ? avifSrcSet : undefined} sizes={sizes} />}
      <img {...props} ref={image} width={width} height={height} sizes={sizes} srcSet={active ? srcSet : undefined} src={active ? src : placeholder} loading={loading ?? (defer ? 'lazy' : 'eager')} decoding={decoding} data-image-requested={active} />
    </picture>
  )
}

