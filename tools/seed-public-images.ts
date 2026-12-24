import { existsSync, readdirSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { getPlatformProxy } from 'wrangler'
import { seedTemplateIfMissing, type SeedTemplateInput } from '../apps/api/src/modules/templates/seed-helper'
import type { D1DatabaseBinding } from '../apps/api/src/types/env'

interface ImageTemplateSpec {
  id: string
  slug: string
  categoryId: 'wedding' | 'engagement' | 'graduation' | 'birth' | 'birthday' | 'opening' | 'conference' | 'special'
  nameAr: string
  nameEn: string
  descriptionAr: string
  descriptionEn: string
  isFeatured: boolean
  sortOrder: number
}

const duplicateImageFiles = new Set(['15.png'])

const imageTemplateCatalog: Record<string, ImageTemplateSpec> = {
  '14.png': {
    id: 'design-14',
    slug: 'design-14',
    categoryId: 'wedding',
    nameAr: 'بوابة الزمرد / زفاف',
    nameEn: 'Emerald Gate / Wedding',
    descriptionAr: 'دعوة زفاف ملكية بتصميم بوابة قصر زمردية محفورة بزخارف ذهبية ومطرقة أسد فاخرة مع عبارة «اطرق الباب».',
    descriptionEn: 'Royal wedding invitation featuring a carved emerald palace door, golden baroque ornaments, and a lion knocker.',
    isFeatured: true,
    sortOrder: 1,
  },
  '22.png': {
    id: 'design-22',
    slug: 'design-22',
    categoryId: 'engagement',
    nameAr: 'وعد وردي / خطوبة',
    nameEn: 'Rose Promise / Engagement',
    descriptionAr: 'دعوة خطوبة ناعمة بخاتم ألماس بيضوي داخل علبة مخملية وردية مع انعكاسات ضوئية راقية.',
    descriptionEn: 'Soft engagement invitation centered on an oval diamond ring in a blush velvet hexagonal box with sunlit prism highlights.',
    isFeatured: true,
    sortOrder: 2,
  },
  '26.png': {
    id: 'design-26',
    slug: 'design-26',
    categoryId: 'opening',
    nameAr: 'أريج العطور / افتتاح',
    nameEn: 'Golden Areej / Opening',
    descriptionAr: 'دعوة افتتاح فاخرة لدار عطور بزجاجة عطر عنبرية وغطاء أرجواني وأزهار أوركيد بيضاء ودخان بخور ذهبي.',
    descriptionEn: 'Luxury perfume house grand opening invitation with a fluted amber bottle, amethyst cap, white orchids, and golden incense mist.',
    isFeatured: true,
    sortOrder: 3,
  },
  '31.png': {
    id: 'design-31',
    slug: 'design-31',
    categoryId: 'birthday',
    nameAr: 'كرز وشموع / عيد ميلاد',
    nameEn: 'Cherries & Candles / Birthday',
    descriptionAr: 'دعوة عيد ميلاد أنيقة بقالب حلوى وردي مزين بشرائط مخملية عنابية وحبات كرز وشموع مضاءة على خلفية ساتان.',
    descriptionEn: 'Chic birthday invitation featuring a pink vintage frosted cake adorned with burgundy velvet ribbons, cherries, and lit candles.',
    isFeatured: false,
    sortOrder: 4,
  },
  '36.png': {
    id: 'design-36',
    slug: 'design-36',
    categoryId: 'graduation',
    nameAr: 'مجد الزمرد / تخرج',
    nameEn: 'Emerald Honours / Graduation',
    descriptionAr: 'دعوة حفل تخرج فاخرة بقبعة ووشاح تخرج مخملي أخضر زمردي وتفاصيل تطريز ذهبية لامعة.',
    descriptionEn: 'Prestigious graduation invitation featuring a deep emerald velvet mortarboard, gold tassel, and embroidered laurel leaves.',
    isFeatured: false,
    sortOrder: 5,
  },
  '5.png': {
    id: 'design-5',
    slug: 'design-5',
    categoryId: 'wedding',
    nameAr: 'عهد الزمرد / زفاف',
    nameEn: 'Emerald Vows / Wedding',
    descriptionAr: 'دعوة زفاف كلاسيكية بخلفية خضراء داكنة وإطار ذهبي مزخرف يضم ثلاث صور للعروسين تحيط به ورود عاجية وفوانيس مضاءة.',
    descriptionEn: 'Classic wedding invitation set against deep emerald green with an ornate gold triple portrait frame, ivory roses, and glowing lanterns.',
    isFeatured: false,
    sortOrder: 6,
  },
  '24.png': {
    id: 'design-24',
    slug: 'design-24',
    categoryId: 'engagement',
    nameAr: 'أجنحة الزمرد / خطوبة',
    nameEn: 'Emerald Wings / Engagement',
    descriptionAr: 'دعوة خطوبة شاعرية بفراشات كريستالية شفافة بإطار ذهبي وانعكاسات ضوئية خضراء هادئة.',
    descriptionEn: 'Poetic engagement invitation showcasing translucent emerald-and-gold glass butterflies over shimmering sage light caustics.',
    isFeatured: false,
    sortOrder: 7,
  },
  '27.png': {
    id: 'design-27',
    slug: 'design-27',
    categoryId: 'opening',
    nameAr: 'مخبز مييت / افتتاح',
    nameEn: 'Miette Bakery / Opening',
    descriptionAr: 'دعوة افتتاح لمخبز أو مقهى بأسلوب رسم مائي لواجهة فرنسية زرقاء ومظلة مخططة وكرواسون ودراجة مزينة بالورد.',
    descriptionEn: 'Charming French bakery opening invitation illustrated in watercolor with a blue storefront, striped awning, croissant, and floral bicycle.',
    isFeatured: false,
    sortOrder: 8,
  },
  '34.png': {
    id: 'design-34',
    slug: 'design-34',
    categoryId: 'birthday',
    nameAr: 'الغابة الساحرة / عيد ميلاد',
    nameEn: 'Enchanted Forest / Birthday',
    descriptionAr: 'دعوة عيد ميلاد للأطفال بمشهد غابة خيالية دافئة وغزال صغير متوّج بالورود وباب شجرة مضاء بفانوس وفراشة ذهبية.',
    descriptionEn: 'Whimsical children’s birthday invitation featuring an enchanted woodland fawn, flower crown, glowing fairy tree door, and golden butterfly.',
    isFeatured: false,
    sortOrder: 9,
  },
  '38.png': {
    id: 'design-38',
    slug: 'design-38',
    categoryId: 'graduation',
    nameAr: 'حلم اللافندر / تخرج طب',
    nameEn: 'Lavender Dream / Medical Graduation',
    descriptionAr: 'دعوة حفل تخرج لكلية الطب بتكوين ناعم يجمع معطف الطبيب الأبيض وسماعة طبية بلون لافندر وشهادة ملفوفة بشريط بنفسجي.',
    descriptionEn: 'Soft medical graduation invitation composed with a white lab coat, lavender stethoscope, sweet pea blossoms, and a ribboned diploma.',
    isFeatured: false,
    sortOrder: 10,
  },
  '12.png': {
    id: 'design-12',
    slug: 'design-12',
    categoryId: 'wedding',
    nameAr: 'ليلة قمرية / زفاف',
    nameEn: 'Moonlit Lake / Wedding',
    descriptionAr: 'دعوة زفاف حالمة تحت ضوء القمر المكتمل أمام قصر مضاء وبجعتين تشكلان قلباً على البحيرة مع أزهار ويستريا بنفسجية.',
    descriptionEn: 'Dreamy wedding invitation beneath a full moon with an illuminated lakeside chateau, two swans forming a heart, and lavender wisteria.',
    isFeatured: false,
    sortOrder: 11,
  },
  '25.png': {
    id: 'design-25',
    slug: 'design-25',
    categoryId: 'engagement',
    nameAr: 'وعد الصحراء / خطوبة',
    nameEn: 'Desert Promise / Engagement',
    descriptionAr: 'دعوة حفل خطوبة بأجواء صحراوية فاخرة بخيمة مضاءة وسط الكثبان والجبال الوردية تحت هلال ذهبي وسماء مرصعة بالنجوم.',
    descriptionEn: 'Atmospheric desert engagement invitation showing a warm lantern-lit camp tent among terracotta dunes beneath a golden crescent moon.',
    isFeatured: false,
    sortOrder: 12,
  },
  '28.png': {
    id: 'design-28',
    slug: 'design-28',
    categoryId: 'opening',
    nameAr: 'دار الأزياء سُوا / افتتاح',
    nameEn: 'Soie Fashion Atelier / Opening',
    descriptionAr: 'دعوة افتتاح راقية لدار أزياء بفستان حريري وردي مطوي بانسيابية على مجسم خياطة وشريط قياس في إضاءة ناعمة.',
    descriptionEn: 'Editorial fashion house opening invitation featuring a sculpted pleated blush silk couture gown on a dress form in sunlit minimalism.',
    isFeatured: false,
    sortOrder: 13,
  },
  '32.png': {
    id: 'design-32',
    slug: 'design-32',
    categoryId: 'birthday',
    nameAr: 'الرحلة الأولى / عيد ميلاد أول',
    nameEn: 'First Flight / First Birthday',
    descriptionAr: 'دعوة عيد الميلاد الأول بدبدوب طيار لطيف يحلّق بطائرة قماشية كلاسيكية بين الغيوم القطنية ونجمة ذهبية.',
    descriptionEn: 'Sweet first birthday invitation starring a plush aviator teddy bear flying a vintage linen biplane across fluffy clouds.',
    isFeatured: false,
    sortOrder: 14,
  },
  '37.png': {
    id: 'design-37',
    slug: 'design-37',
    categoryId: 'graduation',
    nameAr: 'أفق جديد / تخرج هندسة',
    nameEn: 'A New Horizon / Architecture Graduation',
    descriptionAr: 'دعوة تخرج فنية بتصميم معماري دافئ بألوان الطيني والعاجي لخريجة تصعد درجات نحو أقواس عالية وشمس غروب.',
    descriptionEn: 'Architectural watercolor graduation invitation depicting a graduate ascending sunlit stone arches toward a warm terracotta sun.',
    isFeatured: false,
    sortOrder: 15,
  },
  '17.png': {
    id: 'design-17',
    slug: 'design-17',
    categoryId: 'wedding',
    nameAr: 'ورد المخمل / زفاف',
    nameEn: 'Velvet Rose / Wedding',
    descriptionAr: 'دعوة زفاف شاعرية بخلفية مخملية بنفسجية داكنة وبتلات وردية ناعمة مضاءة بأشعة شمس دافئة.',
    descriptionEn: 'Intimate wedding invitation with sunlit translucent blush petals emerging against a deep plum velvet backdrop.',
    isFeatured: false,
    sortOrder: 16,
  },
  '6.png': {
    id: 'design-6',
    slug: 'design-6',
    categoryId: 'engagement',
    nameAr: 'وعد بين مسافتين / خطوبة',
    nameEn: 'Across Distances / Engagement',
    descriptionAr: 'دعوة خطوبة رومانسية بحرير شامبانيا ذهبي يجمع خريطتين بقلب كريستالي مضيء وطائرة ترمز للقاء بعد المسافات.',
    descriptionEn: 'Romantic long-distance engagement invitation on golden champagne satin uniting two countries with a luminous crystal heart and airplane.',
    isFeatured: false,
    sortOrder: 17,
  },
  '9.png': {
    id: 'design-9',
    slug: 'design-9',
    categoryId: 'opening',
    nameAr: 'ميزون كافيه / افتتاح',
    nameEn: 'Maison Café / Grand Opening',
    descriptionAr: 'دعوة افتتاح لمقهى أو مطعم بواجهة باريسية خشبية دافئة وأضواء ذهبية وطاولة قهوة مزينة بأزهار بيضاء.',
    descriptionEn: 'Warm Parisian café grand opening invitation featuring golden-hour bistro windows, marble table coffee service, and olive branches.',
    isFeatured: false,
    sortOrder: 18,
  },
  '35.png': {
    id: 'design-35',
    slug: 'design-35',
    categoryId: 'birthday',
    nameAr: 'صيف الثامنة عشرة / عيد ميلاد',
    nameEn: 'Summer Eighteen / Birthday',
    descriptionAr: 'دعوة عيد ميلاد صيفية منعشة ببالونات أرقام ذهبية تطفو على مياه مسبح فيروزية مع مظلة مخططة وليمون طازج.',
    descriptionEn: 'Vibrant summer birthday invitation with golden foil number balloons floating on sunlit turquoise pool water beside a striped umbrella.',
    isFeatured: false,
    sortOrder: 19,
  },
  '7.png': {
    id: 'design-7',
    slug: 'design-7',
    categoryId: 'graduation',
    nameAr: 'بجعة الأحلام / تخرج',
    nameEn: 'Dream Swan / Graduation',
    descriptionAr: 'دعوة تخرج أنثوية حالمة ببجعة بيضاء ترتدي قبعة تخرج وردية مزينة بأزهار الكرز فوق مياه متلألئة.',
    descriptionEn: 'Graceful floral graduation invitation featuring a white swan wearing a cherry-blossom graduation cap on rose-gold water.',
    isFeatured: false,
    sortOrder: 20,
  },
  '18.png': {
    id: 'design-18',
    slug: 'design-18',
    categoryId: 'wedding',
    nameAr: 'بتلات عاجية / زفاف',
    nameEn: 'Ivory Petals / Wedding',
    descriptionAr: 'دعوة زفاف هادئة على ورق كتان عاجي فاخر مع أزهار الكالا البيضاء بحواف ذهبية وخاتمي زفاف متشابكين.',
    descriptionEn: 'Minimalist wedding invitation on textured ivory linen featuring gold-edged white calla lilies and delicate interlocking rings.',
    isFeatured: false,
    sortOrder: 21,
  },
  '23.png': {
    id: 'design-23',
    slug: 'design-23',
    categoryId: 'engagement',
    nameAr: 'حكاية بالأبيض والأسود / خطوبة',
    nameEn: 'Monochrome Cinema / Engagement',
    descriptionAr: 'دعوة خطوبة سينمائية بصورة بالأبيض والأسود لثنائي مبتسم داخل صالة سينما كلاسيكية مع قلب أحمر مرسوم.',
    descriptionEn: 'Cinematic black-and-white engagement invitation capturing a smiling couple inside a vintage movie theater accented with a red heart.',
    isFeatured: false,
    sortOrder: 22,
  },
  '30.png': {
    id: 'design-30',
    slug: 'design-30',
    categoryId: 'opening',
    nameAr: 'فندق غيم / افتتاح',
    nameEn: 'Ghaym Retreat / Opening',
    descriptionAr: 'دعوة افتتاح لفندق أو منتجع طبيعي بتصميم معماري خشبي وزجاجي مضاء ينعكس على بحيرة وسط غابات الصنوبر والجبال.',
    descriptionEn: 'Serene boutique hotel opening invitation showing a warm glass-and-timber mountain lodge reflected across an alpine pine lake.',
    isFeatured: false,
    sortOrder: 23,
  },
  '33.png': {
    id: 'design-33',
    slug: 'design-33',
    categoryId: 'birthday',
    nameAr: 'بريق الثلاثين / عيد ميلاد',
    nameEn: 'Disco Thirty / Birthday',
    descriptionAr: 'دعوة عيد ميلاد عصرية جريئة بكرة ديسكو فضية متلألئة وانعكاسات ضوئية على ستائر مخملية داكنة بالأبيض والأسود.',
    descriptionEn: 'Glamorous monochrome birthday invitation spotlighting a sparkling silver disco ball casting light reflections across dark velvet drapes.',
    isFeatured: false,
    sortOrder: 24,
  },
  '39.png': {
    id: 'design-39',
    slug: 'design-39',
    categoryId: 'graduation',
    nameAr: 'دفعة المستقبل / تخرج',
    nameEn: 'Class of Tomorrow / Graduation',
    descriptionAr: 'دعوة حفل تخرج شبابية بتصوير تحريري بالأبيض والأسود لخريجات يرمين قبعات التخرج في الهواء مع عنوان بارز بالأسود والأحمر.',
    descriptionEn: 'Bold editorial black-and-white graduation invitation capturing graduates tossing mortarboards beneath oversized typography and a red script accent.',
    isFeatured: false,
    sortOrder: 25,
  },
  '10.png': {
    id: 'design-10',
    slug: 'design-10',
    categoryId: 'wedding',
    nameAr: 'قصر الغروب / زفاف',
    nameEn: 'Sunset Palace / Wedding',
    descriptionAr: 'دعوة زفاف ملكية بمشهد عروس بطرحة دانتيل طويلة وعريس يصعدان درجات قصر كلاسيكي نحو أفق الغروب الذهبي.',
    descriptionEn: 'Grand palace wedding invitation featuring a bride with a sweeping lace veil and groom ascending classical steps toward a golden sunset.',
    isFeatured: false,
    sortOrder: 26,
  },
  '11.png': {
    id: 'design-11',
    slug: 'design-11',
    categoryId: 'wedding',
    nameAr: 'لؤلؤ ودانتيل / زفاف',
    nameEn: 'Pearl & Lace / Wedding',
    descriptionAr: 'دعوة زفاف فخمة بتفاصيل مقربة لتاج عروس مرصع باللؤلؤ والكريستال فوق قماش الساتان العاجي والدانتيل المطرز بالزهور.',
    descriptionEn: 'Refined bridal wedding invitation showcasing a pearl-and-crystal tiara resting on ivory satin and embroidered floral lace.',
    isFeatured: false,
    sortOrder: 27,
  },
  '16.png': {
    id: 'design-16',
    slug: 'design-16',
    categoryId: 'wedding',
    nameAr: 'نسيم البحر / زفاف',
    nameEn: 'Sea Breeze / Wedding',
    descriptionAr: 'دعوة زفاف ساحلية مشرقة من على متن قارب شراعي خشبي يطل على بحر أزرق متلألئ وباقة ياسمين أبيض بشريط حريري.',
    descriptionEn: 'Sunlit coastal wedding invitation framed from a wooden sailboat deck overlooking sparkling blue waters and a white jasmine ribbon bouquet.',
    isFeatured: false,
    sortOrder: 28,
  },
  '20.png': {
    id: 'design-20',
    slug: 'design-20',
    categoryId: 'wedding',
    nameAr: 'ليلة الثريّا / زفاف',
    nameEn: 'Chandelier Night / Wedding',
    descriptionAr: 'دعوة زفاف مسائية فخمة بثريا كريستال ذهبية متدرجة تتوهج بدفء أمام خلفية داكنة كلاسيكية.',
    descriptionEn: 'Opulent evening wedding invitation illuminating a cascading golden crystal chandelier against a rich dark black-tie backdrop.',
    isFeatured: false,
    sortOrder: 29,
  },
  '21.png': {
    id: 'design-21',
    slug: 'design-21',
    categoryId: 'wedding',
    nameAr: 'فوق الغيم / زفاف',
    nameEn: 'Above the Clouds / Wedding',
    descriptionAr: 'دعوة زفاف رومانسية بمناطيد هوائية تحلّق فوق بحر من الغيوم والوديان تحت سماء شروق بنفسجية وذهبية.',
    descriptionEn: 'Romantic destination wedding invitation with hot air balloons drifting above misty valleys beneath a pastel lavender-and-gold sunrise.',
    isFeatured: false,
    sortOrder: 30,
  },
  '3.png': {
    id: 'design-3',
    slug: 'design-3',
    categoryId: 'wedding',
    nameAr: 'حرير وردي / زفاف',
    nameEn: 'Blush Silk / Wedding',
    descriptionAr: 'دعوة زفاف رومانسية لثنائي يرقص على منصة دائرية ذهبية فوق طيات ساتان وردي ناعم أمام قوس كلاسيكي مزين بالورود.',
    descriptionEn: 'Romantic wedding invitation featuring a dancing couple on a gilded pedestal over flowing blush silk folds inside a sculpted floral arch.',
    isFeatured: false,
    sortOrder: 31,
  },
  '4.png': {
    id: 'design-4',
    slug: 'design-4',
    categoryId: 'wedding',
    nameAr: 'غروب الريفييرا / زفاف',
    nameEn: 'Riviera Sunset / Wedding',
    descriptionAr: 'دعوة زفاف صيفية ساحرة بإطلالة غروب على البحر والجبال تؤطرها أزهار الجهنمية الفوشيا والورود الوردية.',
    descriptionEn: 'Mediterranean summer wedding invitation overlooking a coastal sunset framed by vibrant fuchsia bougainvillea and soft roses.',
    isFeatured: false,
    sortOrder: 32,
  },
  '19.png': {
    id: 'design-19',
    slug: 'design-19',
    categoryId: 'wedding',
    nameAr: 'رقصة وردية / زفاف',
    nameEn: 'A Blush Waltz / Wedding',
    descriptionAr: 'دعوة زفاف فنية برسم مائي أنيق لعروس بفستان وردي انسيابي وعريس ببدلة رسمية سوداء على خلفية عاجية نظيفة.',
    descriptionEn: 'Artistic wedding invitation illustrated in delicate watercolor showing a bride in a flowing blush gown waltzing with her groom.',
    isFeatured: false,
    sortOrder: 33,
  },
  '8.png': {
    id: 'design-8',
    slug: 'design-8',
    categoryId: 'wedding',
    nameAr: 'ميثاق مخملي / عقد قران',
    nameEn: 'Velvet Vow / Marriage Contract',
    descriptionAr: 'دعوة عقد قران وزفاف فاخرة بإطار كلاسيكي عنابي داكن محاط بخلفية ساتان وردي وبنفسجي متموجة بلمعان ناعم.',
    descriptionEn: 'Refined marriage contract and wedding invitation set in a deep burgundy frame surrounded by luminous swirling rose-plum silk.',
    isFeatured: false,
    sortOrder: 34,
  },
  '2.png': {
    id: 'design-2',
    slug: 'design-2',
    categoryId: 'birth',
    nameAr: 'بشارة مسك / مولود جديد',
    nameEn: 'Rose & Ribbon / New Baby',
    descriptionAr: 'دعوة وبشارة مولودة جديدة بتصميم وردي حنون يجمع فيونكة ساتان وأغصان زهور ناعمة وعصافير وفراشات داخل إطار ذهبي.',
    descriptionEn: 'Tender new baby announcement invitation framed by a golden arch, blush roses, pink satin bow, songbirds, and delicate butterflies.',
    isFeatured: false,
    sortOrder: 35,
  },
  'Untitled.png': {
    id: 'design-40',
    slug: 'design-40',
    categoryId: 'wedding',
    nameAr: 'رقصة الضوء / زفاف',
    nameEn: 'Waltz of Light / Wedding',
    descriptionAr: 'دعوة زفاف درامية فخمة لثنائي يرقص على منصة مضيئة وسط ستائر قرمزية مخملية وشرارات ضوء ذهبية سينمائية.',
    descriptionEn: 'Cinematic wedding invitation portraying a couple dancing on a luminous golden stage framed by crimson silk drapes and warm sparkles.',
    isFeatured: false,
    sortOrder: 36,
  },
}

const allowedImageExtensions = new Set(['.png', '.jpg', '.jpeg', '.webp'])

function toFallbackSlug(filename: string): string {
  const base = path.parse(filename).name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  return base ? `image-${base}` : `image-${Date.now()}`
}

function resolvePreviewPath(filename: string, spec?: ImageTemplateSpec): string {
  if (spec) {
    const optimizedRelative = `/images/gallery/v2/${spec.id}-720.webp`
    if (existsSync(path.resolve('public', optimizedRelative.slice(1)))) {
      return optimizedRelative
    }
  }
  return `/images/${filename}`
}

const imagesDirectory = path.resolve('public/images')
const discoveredFiles = readdirSync(imagesDirectory, { withFileTypes: true })
  .filter((entry) => entry.isFile() && allowedImageExtensions.has(path.extname(entry.name).toLowerCase()))
  .map((entry) => entry.name)
  .sort((first, second) => first.localeCompare(second, undefined, { numeric: true }))

const records: SeedTemplateInput[] = []
const duplicatesSkipped: string[] = []
let fallbackSortOrder = 100
const timestamp = new Date().toISOString()

for (const filename of discoveredFiles) {
  if (duplicateImageFiles.has(filename)) {
    duplicatesSkipped.push(filename)
    continue
  }
  const spec = imageTemplateCatalog[filename]
  if (spec) {
    records.push({
      id: spec.id,
      nameAr: spec.nameAr,
      nameEn: spec.nameEn,
      slug: spec.slug,
      categoryId: spec.categoryId,
      descriptionAr: spec.descriptionAr,
      descriptionEn: spec.descriptionEn,
      previewImage: resolvePreviewPath(filename, spec),
      demoUrl: null,
      price: null,
      currency: 'SYP',
      status: 'coming_soon',
      isPublished: true,
      isFeatured: spec.isFeatured,
      sortOrder: spec.sortOrder,
      createdAt: timestamp,
      updatedAt: timestamp,
    })
  } else {
    const slug = toFallbackSlug(filename)
    const label = path.parse(filename).name
    records.push({
      id: slug,
      nameAr: `تصميم ${label}`,
      nameEn: `Design ${label}`,
      slug,
      categoryId: 'special',
      descriptionAr: `تصميم دعوة رقمية من صور رِواية (${filename})، جاهز لإضافة الرابط وتخصيص التفاصيل.`,
      descriptionEn: `Digital invitation design imported from public/images (${filename}), ready for demo link and customization.`,
      previewImage: `/images/${filename}`,
      demoUrl: null,
      price: null,
      currency: 'SYP',
      status: 'coming_soon',
      isPublished: true,
      isFeatured: false,
      sortOrder: fallbackSortOrder++,
      createdAt: timestamp,
      updatedAt: timestamp,
    })
  }
}

records.sort((first, second) => first.sortOrder - second.sortOrder)

const proxy = await getPlatformProxy<{ DB: D1DatabaseBinding }>({
  configPath: path.resolve('apps/api/wrangler.jsonc'),
  persist: { path: path.resolve('apps/api/.wrangler/state/v3') },
})

try {
  const db = proxy.env.DB
  const tables = (await db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all<{ name: string }>()).results.map((row) => row.name)
  if (!tables.includes('templates') || !tables.includes('template_categories')) {
    throw new Error('The templates tables do not exist in local D1 yet. Run npm.cmd run db:migrate:local first.')
  }

  let imported = 0
  let skipped = 0
  const errors: Array<{ id: string; slug: string; reason: string }> = []
  const byCategory: Record<string, number> = {}

  for (const item of records) {
    byCategory[item.categoryId] = (byCategory[item.categoryId] ?? 0) + 1
    try {
      const outcome = await seedTemplateIfMissing(db, item)
      if (outcome === 'imported') imported += 1
      else skipped += 1
    } catch (error) {
      errors.push({
        id: item.id,
        slug: item.slug,
        reason: error instanceof Error ? error.message : 'Unknown seed error.',
      })
    }
  }

  const dbSummary = await db
    .prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'ready' THEN 1 ELSE 0 END) AS ready,
        SUM(CASE WHEN status = 'coming_soon' THEN 1 ELSE 0 END) AS comingSoon,
        SUM(CASE WHEN is_published = 1 THEN 1 ELSE 0 END) AS published,
        SUM(CASE WHEN is_published = 0 THEN 1 ELSE 0 END) AS hidden
      FROM templates
    `)
    .first<Record<string, number>>()

  console.log(
    JSON.stringify(
      {
        sourceDirectory: 'public/images',
        totalFilesFound: discoveredFiles.length,
        duplicatesSkipped,
        preparedTemplates: records.length,
        imported,
        skipped,
        errorsCount: errors.length,
        errors,
        byCategory,
        databaseSummary: dbSummary,
      },
      null,
      2,
    ),
  )

  if (errors.length > 0) process.exitCode = 1
} finally {
  await proxy.dispose()
}
