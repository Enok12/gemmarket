/**
 * Custom Next.js Image loader that routes Cloudinary assets directly through
 * Cloudinary's delivery CDN (`f_auto, q_auto:good, c_limit, w_*`) instead of
 * Vercel's `/_next/image` optimization proxy.
 *
 * Non-Cloudinary URLs (e.g. local static assets, data/blob URLs) are returned
 * as-is.
 */
export default function cloudinaryLoader({ src, width, quality }) {
  if (!src) return ''

  const marker = '/image/upload/'
  if (src.includes('res.cloudinary.com/') && src.includes(marker)) {
    const idx    = src.indexOf(marker)
    const prefix = src.slice(0, idx)
    const rest   = src.slice(idx + marker.length)
    const q      = quality ? `q_${quality}` : 'q_auto:good'
    const params = ['f_auto', q, 'c_limit', `w_${width}`].join(',')
    return `${prefix}${marker}${params}/${rest}`
  }

  return src
}
