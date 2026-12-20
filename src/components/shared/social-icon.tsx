interface SocialIconProps {
  name: 'facebook' | 'instagram' | 'whatsapp'
  size?: number
}

export function SocialIcon({ name, size = 21 }: SocialIconProps) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      {name === 'facebook' ? (
        <path d="M14.4 22v-8.8h3l.5-3.5h-3.5V7.4c0-1 .4-1.6 1.8-1.6H18V2.6a25 25 0 0 0-2.7-.2c-2.8 0-4.7 1.7-4.7 4.8v2.5H7.5v3.5h3.1V22h3.8Z" fill="currentColor" />
      ) : name === 'instagram' ? (
        <g stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.4" cy="6.6" r="0.8" fill="currentColor" stroke="none" /></g>
      ) : (
        <>
          <path d="M20.7 11.6a8.6 8.6 0 0 1-12.8 7.5L3 20.5l1.5-4.7a8.6 8.6 0 1 1 16.2-4.2Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M8.2 7.7c.2-.3.4-.3.6-.3h.4c.2 0 .4.1.5.4l.8 1.8c.1.3.1.5-.1.7l-.6.7c-.2.2-.2.4-.1.6.7 1.2 1.6 2.1 2.8 2.7.3.1.5.1.7-.1l.8-.9c.2-.2.4-.3.7-.2l1.7.8c.3.1.4.3.4.5 0 .5-.2 1.3-.7 1.6-.5.4-1.2.5-1.8.3-3.2-.9-5.7-3.4-6.5-6.2-.2-.9 0-1.8.5-2.4Z" fill="currentColor" />
        </>
      )}
    </svg>
  )
}

