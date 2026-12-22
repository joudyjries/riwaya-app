import weddingSmall from '@/assets/optimized/occasions/wedding-360.webp'
import weddingSmallAvif from '@/assets/optimized/occasions/wedding-360.avif'
import wedding from '@/assets/optimized/occasions/wedding-720.webp'
import weddingAvif from '@/assets/optimized/occasions/wedding-720.avif'
import engagementSmall from '@/assets/optimized/occasions/engagement-360.webp'
import engagementSmallAvif from '@/assets/optimized/occasions/engagement-360.avif'
import engagement from '@/assets/optimized/occasions/engagement-720.webp'
import engagementAvif from '@/assets/optimized/occasions/engagement-720.avif'
import graduationSmall from '@/assets/optimized/occasions/graduation-360.webp'
import graduationSmallAvif from '@/assets/optimized/occasions/graduation-360.avif'
import graduation from '@/assets/optimized/occasions/graduation-720.webp'
import graduationAvif from '@/assets/optimized/occasions/graduation-720.avif'
import birthSmall from '@/assets/optimized/occasions/birth-360.webp'
import birthSmallAvif from '@/assets/optimized/occasions/birth-360.avif'
import birth from '@/assets/optimized/occasions/birth-720.webp'
import birthAvif from '@/assets/optimized/occasions/birth-720.avif'
import birthdaySmall from '@/assets/optimized/occasions/birthday-360.webp'
import birthdaySmallAvif from '@/assets/optimized/occasions/birthday-360.avif'
import birthday from '@/assets/optimized/occasions/birthday-720.webp'
import birthdayAvif from '@/assets/optimized/occasions/birthday-720.avif'
import openingSmall from '@/assets/optimized/occasions/opening-360.webp'
import openingSmallAvif from '@/assets/optimized/occasions/opening-360.avif'
import opening from '@/assets/optimized/occasions/opening-720.webp'
import openingAvif from '@/assets/optimized/occasions/opening-720.avif'
import conferenceSmall from '@/assets/optimized/occasions/conference-360.webp'
import conferenceSmallAvif from '@/assets/optimized/occasions/conference-360.avif'
import conference from '@/assets/optimized/occasions/conference-720.webp'
import conferenceAvif from '@/assets/optimized/occasions/conference-720.avif'
import specialSmall from '@/assets/optimized/occasions/special-360.webp'
import specialSmallAvif from '@/assets/optimized/occasions/special-360.avif'
import special from '@/assets/optimized/occasions/special-720.webp'
import specialAvif from '@/assets/optimized/occasions/special-720.avif'

export const occasionArt: Record<string, { small: string; large: string; avifSmall: string; avifLarge: string }> = {
  wedding: { small: weddingSmall, large: wedding, avifSmall: weddingSmallAvif, avifLarge: weddingAvif },
  engagement: { small: engagementSmall, large: engagement, avifSmall: engagementSmallAvif, avifLarge: engagementAvif },
  graduation: { small: graduationSmall, large: graduation, avifSmall: graduationSmallAvif, avifLarge: graduationAvif },
  birth: { small: birthSmall, large: birth, avifSmall: birthSmallAvif, avifLarge: birthAvif },
  birthday: { small: birthdaySmall, large: birthday, avifSmall: birthdaySmallAvif, avifLarge: birthdayAvif },
  opening: { small: openingSmall, large: opening, avifSmall: openingSmallAvif, avifLarge: openingAvif },
  conference: { small: conferenceSmall, large: conference, avifSmall: conferenceSmallAvif, avifLarge: conferenceAvif },
  special: { small: specialSmall, large: special, avifSmall: specialSmallAvif, avifLarge: specialAvif },
}
