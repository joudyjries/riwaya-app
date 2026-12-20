export async function shareLink({ title, url }: { title: string; url: string }) {
  if (navigator.share) {
    await navigator.share({ title, url })
    return 'shared' as const
  }

  if (navigator.clipboard) {
    await navigator.clipboard.writeText(url)
    return 'copied' as const
  }

  const textArea = document.createElement('textarea')
  textArea.value = url
  textArea.setAttribute('readonly', '')
  textArea.style.position = 'fixed'
  textArea.style.opacity = '0'
  document.body.appendChild(textArea)
  textArea.select()
  document.execCommand('copy')
  document.body.removeChild(textArea)
  return 'copied' as const
}
