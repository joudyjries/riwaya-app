export type MarketingIcon = 'heart' | 'ring' | 'graduation' | 'gift' | 'cake' | 'store' | 'users' | 'sparkles'

export type FaqCategory = 'general' | 'templates' | 'experience' | 'orders'

export interface MarketingOccasion {
  id: string
  icon: MarketingIcon
  labelKey: string
  category: string
}

export interface MarketingFeature {
  id: string
  icon: MarketingIcon
  titleKey: string
  descriptionKey: string
}

export interface MarketingStep {
  id: string
  number: string
  titleKey: string
  descriptionKey: string
}

export interface MarketingPlan {
  id: string
  titleKey: string
  descriptionKey: string
  price: string
  currencyKey: string
  cadenceKey: string
  featureKeys: string[]
  featured?: boolean
  actionKey: string
  actionHref: string
}

export interface MarketingFaq {
  id: string
  category: FaqCategory
  questionKey: string
  answerKey: string
}

export interface MarketingContent {
  tagline?: { ar: string; en: string }
  occasions: MarketingOccasion[]
  features: MarketingFeature[]
  experienceSteps: MarketingStep[]
  journeySteps: MarketingStep[]
  plans: MarketingPlan[]
  faqs: MarketingFaq[]
}
