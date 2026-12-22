export const designCategories = ['wedding', 'engagement', 'opening', 'birthday', 'graduation'] as const

export type DesignCategory = typeof designCategories[number]

export interface GalleryDesign {
  id: string
  reference: string
  category: DesignCategory
  name: { ar: string; en: string }
  image: string
  width: number
  height: number
  featured: boolean
  originals: string[]
}

export const galleryDesigns: GalleryDesign[] = [
  {
    "id": "design-14",
    "reference": "RW-014",
    "category": "wedding",
    "name": {
      "ar": "بوابة الزمرد",
      "en": "Emerald Gate"
    },
    "image": "/images/gallery/v2/design-14",
    "width": 910,
    "height": 1727,
    "featured": true,
    "originals": [
      "14.png"
    ]
  },
  {
    "id": "design-22",
    "reference": "RW-022",
    "category": "engagement",
    "name": {
      "ar": "وعد وردي",
      "en": "Rose Promise"
    },
    "image": "/images/gallery/v2/design-22",
    "width": 911,
    "height": 1727,
    "featured": true,
    "originals": [
      "22.png"
    ]
  },
  {
    "id": "design-26",
    "reference": "RW-026",
    "category": "opening",
    "name": {
      "ar": "أريج ذهبي",
      "en": "Golden Areej"
    },
    "image": "/images/gallery/v2/design-26",
    "width": 910,
    "height": 1729,
    "featured": true,
    "originals": [
      "26.png"
    ]
  },
  {
    "id": "design-31",
    "reference": "RW-031",
    "category": "birthday",
    "name": {
      "ar": "كرز وشموع",
      "en": "Cherries & Candles"
    },
    "image": "/images/gallery/v2/design-31",
    "width": 863,
    "height": 1822,
    "featured": false,
    "originals": [
      "31.png"
    ]
  },
  {
    "id": "design-36",
    "reference": "RW-036",
    "category": "graduation",
    "name": {
      "ar": "مجد الزمرد",
      "en": "Emerald Honours"
    },
    "image": "/images/gallery/v2/design-36",
    "width": 863,
    "height": 1823,
    "featured": false,
    "originals": [
      "36.png"
    ]
  },
  {
    "id": "design-5",
    "reference": "RW-005",
    "category": "wedding",
    "name": {
      "ar": "عهد الزمرد",
      "en": "Emerald Vows"
    },
    "image": "/images/gallery/v2/design-5",
    "width": 932,
    "height": 1688,
    "featured": false,
    "originals": [
      "5.png"
    ]
  },
  {
    "id": "design-24",
    "reference": "RW-024",
    "category": "engagement",
    "name": {
      "ar": "أجنحة الزمرد",
      "en": "Emerald Wings"
    },
    "image": "/images/gallery/v2/design-24",
    "width": 911,
    "height": 1727,
    "featured": false,
    "originals": [
      "24.png"
    ]
  },
  {
    "id": "design-27",
    "reference": "RW-027",
    "category": "opening",
    "name": {
      "ar": "صباح مييت",
      "en": "Miette Morning"
    },
    "image": "/images/gallery/v2/design-27",
    "width": 910,
    "height": 1729,
    "featured": false,
    "originals": [
      "27.png"
    ]
  },
  {
    "id": "design-34",
    "reference": "RW-034",
    "category": "birthday",
    "name": {
      "ar": "الغابة الساحرة",
      "en": "Enchanted Forest"
    },
    "image": "/images/gallery/v2/design-34",
    "width": 863,
    "height": 1823,
    "featured": false,
    "originals": [
      "34.png"
    ]
  },
  {
    "id": "design-38",
    "reference": "RW-038",
    "category": "graduation",
    "name": {
      "ar": "حلم اللافندر",
      "en": "Lavender Dream"
    },
    "image": "/images/gallery/v2/design-38",
    "width": 863,
    "height": 1823,
    "featured": false,
    "originals": [
      "38.png"
    ]
  },
  {
    "id": "design-12",
    "reference": "RW-012",
    "category": "wedding",
    "name": {
      "ar": "ليلة قمرية",
      "en": "Moonlit Lake"
    },
    "image": "/images/gallery/v2/design-12",
    "width": 911,
    "height": 1727,
    "featured": false,
    "originals": [
      "12.png"
    ]
  },
  {
    "id": "design-25",
    "reference": "RW-025",
    "category": "engagement",
    "name": {
      "ar": "وعد الصحراء",
      "en": "Desert Promise"
    },
    "image": "/images/gallery/v2/design-25",
    "width": 911,
    "height": 1726,
    "featured": false,
    "originals": [
      "25.png"
    ]
  },
  {
    "id": "design-28",
    "reference": "RW-028",
    "category": "opening",
    "name": {
      "ar": "أتيلييه الحرير",
      "en": "Silk Atelier"
    },
    "image": "/images/gallery/v2/design-28",
    "width": 911,
    "height": 1727,
    "featured": false,
    "originals": [
      "28.png"
    ]
  },
  {
    "id": "design-32",
    "reference": "RW-032",
    "category": "birthday",
    "name": {
      "ar": "الرحلة الأولى",
      "en": "First Flight"
    },
    "image": "/images/gallery/v2/design-32",
    "width": 862,
    "height": 1825,
    "featured": false,
    "originals": [
      "32.png"
    ]
  },
  {
    "id": "design-37",
    "reference": "RW-037",
    "category": "graduation",
    "name": {
      "ar": "أفق جديد",
      "en": "A New Horizon"
    },
    "image": "/images/gallery/v2/design-37",
    "width": 863,
    "height": 1823,
    "featured": false,
    "originals": [
      "37.png"
    ]
  },
  {
    "id": "design-17",
    "reference": "RW-017",
    "category": "wedding",
    "name": {
      "ar": "ورد المخمل",
      "en": "Velvet Rose"
    },
    "image": "/images/gallery/v2/design-17",
    "width": 863,
    "height": 1823,
    "featured": false,
    "originals": [
      "17.png"
    ]
  },
  {
    "id": "design-6",
    "reference": "RW-006",
    "category": "engagement",
    "name": {
      "ar": "وعد ذهبي",
      "en": "Golden Promise"
    },
    "image": "/images/gallery/v2/design-6",
    "width": 930,
    "height": 1691,
    "featured": false,
    "originals": [
      "6.png"
    ]
  },
  {
    "id": "design-9",
    "reference": "RW-009",
    "category": "opening",
    "name": {
      "ar": "ميزون كافيه",
      "en": "Maison Café"
    },
    "image": "/images/gallery/v2/design-9",
    "width": 899,
    "height": 1750,
    "featured": false,
    "originals": [
      "9.png"
    ]
  },
  {
    "id": "design-35",
    "reference": "RW-035",
    "category": "birthday",
    "name": {
      "ar": "صيف الثامنة عشرة",
      "en": "Summer Eighteen"
    },
    "image": "/images/gallery/v2/design-35",
    "width": 863,
    "height": 1823,
    "featured": false,
    "originals": [
      "35.png"
    ]
  },
  {
    "id": "design-7",
    "reference": "RW-007",
    "category": "graduation",
    "name": {
      "ar": "بجعة الأحلام",
      "en": "Dream Swan"
    },
    "image": "/images/gallery/v2/design-7",
    "width": 975,
    "height": 1614,
    "featured": false,
    "originals": [
      "7.png"
    ]
  },
  {
    "id": "design-18",
    "reference": "RW-018",
    "category": "wedding",
    "name": {
      "ar": "بتلات عاجية",
      "en": "Ivory Petals"
    },
    "image": "/images/gallery/v2/design-18",
    "width": 863,
    "height": 1823,
    "featured": false,
    "originals": [
      "18.png"
    ]
  },
  {
    "id": "design-23",
    "reference": "RW-023",
    "category": "engagement",
    "name": {
      "ar": "حكاية بالأبيض والأسود",
      "en": "Monochrome Love"
    },
    "image": "/images/gallery/v2/design-23",
    "width": 911,
    "height": 1726,
    "featured": false,
    "originals": [
      "23.png"
    ]
  },
  {
    "id": "design-30",
    "reference": "RW-030",
    "category": "opening",
    "name": {
      "ar": "ملاذ الغابة",
      "en": "Forest Retreat"
    },
    "image": "/images/gallery/v2/design-30",
    "width": 910,
    "height": 1727,
    "featured": false,
    "originals": [
      "30.png"
    ]
  },
  {
    "id": "design-33",
    "reference": "RW-033",
    "category": "birthday",
    "name": {
      "ar": "بريق الثلاثين",
      "en": "Disco Thirty"
    },
    "image": "/images/gallery/v2/design-33",
    "width": 862,
    "height": 1825,
    "featured": false,
    "originals": [
      "33.png"
    ]
  },
  {
    "id": "design-39",
    "reference": "RW-039",
    "category": "graduation",
    "name": {
      "ar": "دفعة المستقبل",
      "en": "Class of Tomorrow"
    },
    "image": "/images/gallery/v2/design-39",
    "width": 862,
    "height": 1825,
    "featured": false,
    "originals": [
      "39.png"
    ]
  },
  {
    "id": "design-10",
    "reference": "RW-010",
    "category": "wedding",
    "name": {
      "ar": "قصر الغروب",
      "en": "Sunset Palace"
    },
    "image": "/images/gallery/v2/design-10",
    "width": 863,
    "height": 1823,
    "featured": false,
    "originals": [
      "10.png",
      "15.png"
    ]
  },
  {
    "id": "design-11",
    "reference": "RW-011",
    "category": "wedding",
    "name": {
      "ar": "لؤلؤ ودانتيل",
      "en": "Pearl & Lace"
    },
    "image": "/images/gallery/v2/design-11",
    "width": 852,
    "height": 1847,
    "featured": false,
    "originals": [
      "11.png"
    ]
  },
  {
    "id": "design-16",
    "reference": "RW-016",
    "category": "wedding",
    "name": {
      "ar": "نسيم البحر",
      "en": "Sea Breeze"
    },
    "image": "/images/gallery/v2/design-16",
    "width": 863,
    "height": 1823,
    "featured": false,
    "originals": [
      "16.png"
    ]
  },
  {
    "id": "design-20",
    "reference": "RW-020",
    "category": "wedding",
    "name": {
      "ar": "ليلة الثريّا",
      "en": "Chandelier Night"
    },
    "image": "/images/gallery/v2/design-20",
    "width": 862,
    "height": 1825,
    "featured": false,
    "originals": [
      "20.png"
    ]
  },
  {
    "id": "design-21",
    "reference": "RW-021",
    "category": "wedding",
    "name": {
      "ar": "فوق الغيم",
      "en": "Above the Clouds"
    },
    "image": "/images/gallery/v2/design-21",
    "width": 863,
    "height": 1822,
    "featured": false,
    "originals": [
      "21.png"
    ]
  },
  {
    "id": "design-3",
    "reference": "RW-003",
    "category": "wedding",
    "name": {
      "ar": "حرير وردي",
      "en": "Blush Silk"
    },
    "image": "/images/gallery/v2/design-3",
    "width": 941,
    "height": 1672,
    "featured": false,
    "originals": [
      "3.png"
    ]
  },
  {
    "id": "design-4",
    "reference": "RW-004",
    "category": "wedding",
    "name": {
      "ar": "غروب الريفييرا",
      "en": "Riviera Sunset"
    },
    "image": "/images/gallery/v2/design-4",
    "width": 933,
    "height": 1686,
    "featured": false,
    "originals": [
      "4.png"
    ]
  },
  {
    "id": "design-19",
    "reference": "RW-019",
    "category": "wedding",
    "name": {
      "ar": "رقصة وردية",
      "en": "A Blush Waltz"
    },
    "image": "/images/gallery/v2/design-19",
    "width": 863,
    "height": 1823,
    "featured": false,
    "originals": [
      "19.png"
    ]
  },
  {
    "id": "design-8",
    "reference": "RW-008",
    "category": "wedding",
    "name": {
      "ar": "ميثاق مخملي",
      "en": "Velvet Vow"
    },
    "image": "/images/gallery/v2/design-8",
    "width": 917,
    "height": 1716,
    "featured": false,
    "originals": [
      "8.png"
    ]
  },
  {
    "id": "design-2",
    "reference": "RW-002",
    "category": "wedding",
    "name": {
      "ar": "ورد وسكر",
      "en": "Rose & Ribbon"
    },
    "image": "/images/gallery/v2/design-2",
    "width": 941,
    "height": 1672,
    "featured": false,
    "originals": [
      "2.png"
    ]
  },
  {
    "id": "design-40",
    "reference": "RW-040",
    "category": "wedding",
    "name": {
      "ar": "رقصة الضوء",
      "en": "Waltz of Light"
    },
    "image": "/images/gallery/v2/design-40",
    "width": 928,
    "height": 1694,
    "featured": false,
    "originals": [
      "Untitled.png"
    ]
  }
]

export const featuredDesigns = galleryDesigns.filter((design) => design.featured)

export function designHref(design: GalleryDesign) {
  return '/templates?' + new URLSearchParams({ category: design.category, design: design.id }).toString()
}
