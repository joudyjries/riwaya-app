import weddingSmall from '@/assets/occasions/wedding-360.webp'
import wedding from '@/assets/occasions/wedding-720.webp'
import engagementSmall from '@/assets/occasions/engagement-360.webp'
import engagement from '@/assets/occasions/engagement-720.webp'
import graduationSmall from '@/assets/occasions/graduation-360.webp'
import graduation from '@/assets/occasions/graduation-720.webp'
import birthSmall from '@/assets/occasions/birth-360.webp'
import birth from '@/assets/occasions/birth-720.webp'
import birthdaySmall from '@/assets/occasions/birthday-360.webp'
import birthday from '@/assets/occasions/birthday-720.webp'
import openingSmall from '@/assets/occasions/opening-360.webp'
import opening from '@/assets/occasions/opening-720.webp'
import conferenceSmall from '@/assets/occasions/conference-360.webp'
import conference from '@/assets/occasions/conference-720.webp'
import specialSmall from '@/assets/occasions/special-360.webp'
import special from '@/assets/occasions/special-720.webp'

export const occasionArt: Record<string, { small: string; large: string }> = {
  wedding: { small: weddingSmall, large: wedding },
  engagement: { small: engagementSmall, large: engagement },
  graduation: { small: graduationSmall, large: graduation },
  birth: { small: birthSmall, large: birth },
  birthday: { small: birthdaySmall, large: birthday },
  opening: { small: openingSmall, large: opening },
  conference: { small: conferenceSmall, large: conference },
  special: { small: specialSmall, large: special },
}
