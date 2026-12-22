import sharp from 'sharp'
import { mkdir, writeFile, stat, copyFile } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { galleryDesigns } from '../src/features/templates/gallery-designs.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const output = resolve(root, 'src/assets/optimized')
const gallery = resolve(root, 'public/images/gallery/v2')
const report = []
sharp.concurrency(1)
await Promise.all([mkdir(output, { recursive: true }), mkdir(gallery, { recursive: true })])

async function encode(input, base, widths, quality = {}) {
  const metadata = await sharp(input).metadata()
  await mkdir(dirname(base), { recursive: true })
  let bytes = 0
  for (const width of widths) {
    const targetWidth = width === 'full' ? metadata.width : width
    for (const format of ['webp', 'avif']) {
      const file = base + '-' + width + '.' + format
      const image = sharp(input).rotate().resize({ width: targetWidth, withoutEnlargement: true })
      const full = width === 'full'
      const settings = format === 'avif'
        ? { quality: full ? 65 : targetWidth >= 720 ? 55 : 48, effort: 4, chromaSubsampling: '4:4:4' }
        : { quality: full ? 82 : targetWidth >= 720 ? 74 : 68, effort: 5, smartSubsample: true }
      await image[format]({ ...settings, ...(quality[format] ?? {}) }).toFile(file)
      bytes += (await stat(file)).size
    }
  }
  report.push({ source: input.replace(root + '\\', ''), output: base.replace(root + '\\', ''), sourceBytes: (await stat(input)).size, outputBytes: bytes })
}

await encode(resolve(root, 'src/assets/riwaya-moonlight-1402.webp'), resolve(output, 'hero'), [480, 800, 1402])
await sharp(resolve(root, 'src/assets/riwaya-silk.webp')).resize({ width: 720 }).webp({ quality: 62, effort: 6 }).toFile(resolve(output, 'satin.webp'))

// These rectangles are the exact artwork windows previously shown with CSS.
const identity = resolve(root, 'src/assets/riwaya-identity-full.webp')
const metadata = await sharp(identity).metadata()
const sourceWidth = metadata.width
const sourceHeight = metadata.height
const crestWidth = sourceWidth / 2.92
const textWidth = sourceWidth / 2.404
const crops = [
  { name: 'crest', left: Math.round((sourceWidth - crestWidth) * 0.583), top: 0, width: Math.round(crestWidth), height: Math.round(crestWidth), sizes: [160, 320] },
  { name: 'wordmark', left: Math.round((sourceWidth - textWidth) * 0.5587), top: Math.round((sourceHeight - textWidth * 135 / 510) * 0.6804), width: Math.round(textWidth), height: Math.round(textWidth * 135 / 510), sizes: [320, 510] },
]
for (const crop of crops) {
  const { name, sizes, ...region } = crop
  const buffer = await sharp(identity).extract(region).toBuffer()
  for (const width of sizes) {
    await sharp(buffer).resize({ width, withoutEnlargement: true }).webp({ quality: 84, effort: 6 }).toFile(resolve(output, name + '-' + width + '.webp'))
    await sharp(buffer).resize({ width, withoutEnlargement: true }).avif({ quality: 66, effort: 5, chromaSubsampling: '4:4:4' }).toFile(resolve(output, name + '-' + width + '.avif'))
  }
}
console.log('Optimized hero, satin and original identity windows')

for (const group of ['occasions', 'experience', 'features']) {
  const names = group === 'occasions' ? ['wedding', 'engagement', 'graduation', 'birth', 'birthday', 'opening', 'conference', 'special']
    : group === 'experience' ? ['experience-envelope', 'experience-invitation']
    : ['features-stationery', 'features-music', 'features-hourglass']
  for (const name of names) {
    await encode(resolve(root, 'src/assets', group, name + '-720.webp'), resolve(output, group, name), [360, 720])
  }
  console.log('Optimized ' + group)
}

let next = 0
async function worker() {
  while (next < galleryDesigns.length) {
    const design = galleryDesigns[next++]
    await encode(resolve(root, 'public/images', design.originals[0]), resolve(gallery, design.id), [240, 360, 480, 720, 'full'])
    console.log('Optimized ' + design.id)
  }
}
await Promise.all([worker(), worker()])
const fontDir = resolve(root, 'public/fonts')
await mkdir(fontDir, { recursive: true })
for (const font of ['marhey', 'jost', 'cormorant-garamond']) {
  await copyFile(resolve(root, 'node_modules/@fontsource-variable', font, 'LICENSE'), resolve(fontDir, font + '-OFL.txt'))
}
await writeFile(resolve(output, 'image-report.json'), JSON.stringify(report, null, 2) + '\n')
console.log('Image optimisation complete. Original artwork preserved.')

