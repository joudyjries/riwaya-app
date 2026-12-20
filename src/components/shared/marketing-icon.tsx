import { Cake, Gift, GraduationCap, Heart, Medal, PartyPopper, Sparkles, Store, UsersRound } from 'lucide-react'
import type { MarketingIcon } from '@/types/marketing'

interface MarketingIconProps {
  name: MarketingIcon
  size?: number
  className?: string
}

export function MarketingIcon({ name, size = 19, className }: MarketingIconProps) {
  const icons = {
    heart: Heart,
    ring: Medal,
    graduation: GraduationCap,
    gift: Gift,
    cake: Cake,
    store: Store,
    users: UsersRound,
    sparkles: Sparkles,
    party: PartyPopper,
  } as const
  const Icon = icons[name]

  return <Icon aria-hidden="true" className={className} size={size} />
}
