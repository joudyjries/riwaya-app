# Image delivery

Run `npm run optimize:images` with Node.js 22.18 or newer after adding or replacing original artwork. The script uses the gallery metadata in `src/features/templates/gallery-designs.ts`; source PNGs and the original brand artwork remain untouched.

Generated AVIF and WebP files include small card images, medium previews and full images for the enlargement dialog. The homepage, logo crops, occasion artwork and shared satin background also have optimized versions. Fonts are served locally with their OFL licenses in `public/fonts`.

`ResponsiveImage` requests noncritical images when they approach the viewport. Keep the hero eager with high fetch priority. Gallery cards use images up to 480 pixels wide; full images are requested when visitors open a preview. The mobile wizard mounts its preview only when that tab is opened.

Gallery assets under `public/images/gallery/v2` have immutable caching in `public/_headers`. When changing published gallery artwork, generate into a new versioned directory and update the gallery paths and cache rule together. Vite fingerprints the other generated image and font assets automatically.

## Measured result

Cold-cache Chrome measurements on 2026-12-22, using a 404 × 852 mobile viewport at DPR 3, before scrolling. Figures are transferred KiB from the local production preview, including HTTP overhead; images below the viewport load as visitors approach them.

| Page | Initial images before | Initial images after | Total transfer reduction |
| --- | ---: | ---: | ---: |
| Home | 1,245 KiB | 68 KiB | 71.4% |
| Templates | 1,506 KiB | 137 KiB | 76.8% |
| Create invitation | 1,818 KiB | 21 KiB | 81.8% |

Validation covered all 36 gallery designs and five filters, the three scroll timelines, on-demand wizard preview and enlargement, Arabic/English layouts, 320-pixel mobile and landscape screens, desktop, WebP fallback with AVIF disabled, and dashboard/invitation route loading. All 360 gallery variants were checked for dimensions and preserved aspect ratios. Route-based automatic bundling also keeps chart code out of the public homepage's initial requests.
