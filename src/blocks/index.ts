import { cta } from './cta.js'
import { faq } from './faq.js'
import { features } from './features.js'
import { gallery } from './gallery.js'
import { hero } from './hero.js'
import { image } from './image.js'
import { logoWall } from './logoWall.js'
import { richText } from './richText.js'
import { testimonials } from './testimonials.js'

/** The bundled blocks (FR-LIB-01). Header, footer, contact form, raw HTML and collection arrive later in M5 and M6. */
export const defaultBlocks = [hero, features, logoWall, testimonials, cta, faq, richText, image, gallery]
