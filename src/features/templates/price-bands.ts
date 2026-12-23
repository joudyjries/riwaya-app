import { convertLegacyMoney } from '@/config/currency'

// Keep existing filter URLs and their original 200/500 SAR price boundaries.
export const templatePriceBands = {
  budget: convertLegacyMoney(200, 'SAR'),
  standard: convertLegacyMoney(500, 'SAR'),
}
