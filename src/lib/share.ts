import { rupees, type Fields, type Listing } from './types'

export function shareText(listing: Listing, fields: Fields): string {
  const price = fields.price.value != null ? rupees(fields.price.value) : ''
  return [
    `*${listing.title_hi}*`,
    listing.description_hi,
    '',
    `*${listing.title_en}*`,
    listing.description_en,
    '',
    price ? `दाम / Price: ${price}` : '',
  ]
    .join('\n')
    .trim()
}

/**
 * Open the phone share sheet with the photo and the text, so the weaver
 * picks WhatsApp. On a computer, fall back to a WhatsApp link with the text.
 * Returns false when the user closed the sheet without sharing.
 */
export async function shareToWhatsApp(photo: Blob, text: string): Promise<boolean> {
  const file = new File([photo], 'listing.jpg', { type: photo.type || 'image/jpeg' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text })
      return true
    } catch (err) {
      if ((err as DOMException).name === 'AbortError') return false
    }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  return true
}
