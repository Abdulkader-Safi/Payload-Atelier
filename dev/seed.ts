import type { Payload, Where } from 'payload'

import { devUser, editorUser } from './helpers/credentials.js'

/** A Lexical document with one paragraph per string. */
const lexical = (...paragraphs: string[]) => ({
  root: {
    type: 'root',
    children: paragraphs.map((text) => ({
      type: 'paragraph',
      children: [{ type: 'text', detail: 0, format: 0, mode: 'normal', style: '', text, version: 1 }],
      direction: null,
      format: '',
      indent: 0,
      textFormat: 0,
      version: 1,
    })),
    direction: null,
    format: '' as const,
    indent: 0,
    version: 1,
  },
})

type Seed = {
  ar: { body: string; heading: string; slug: string; title: string }
  en: { body: string; heading: string; title: string }
  isHome?: boolean
  publish: boolean
}

const pages: Seed[] = [
  {
    ar: { slug: 'الرئيسية', body: 'هذه صفحة تجريبية لمحرر أتيليه.', heading: 'مرحبا بكم', title: 'الرئيسية' },
    en: { body: 'A sample page for the Atelier editor.', heading: 'Welcome', title: 'Home' },
    isHome: true,
    publish: true,
  },
  {
    ar: { slug: 'من-نحن', body: 'نصنع مواقع سريعة بلغتين.', heading: 'من نحن', title: 'من نحن' },
    en: { body: 'We build fast sites in two languages.', heading: 'About us', title: 'About' },
    publish: true,
  },
  {
    ar: { slug: 'اتصل-بنا', body: 'هذه المسودة لم تنشر بعد.', heading: 'اتصل بنا', title: 'اتصل بنا' },
    en: { body: 'This draft has not been published yet.', heading: 'Contact us', title: 'Contact' },
    publish: false,
  },
]

export const seed = async (payload: Payload) => {
  const { totalDocs } = await payload.count({ collection: 'users', where: { email: { equals: devUser.email } } })
  if (!totalDocs) {
    await payload.create({ collection: 'users', data: devUser })
  }
  if (!(await payload.count({ collection: 'users', where: { email: { equals: editorUser.email } } })).totalDocs) {
    await payload.create({ collection: 'users', data: { ...editorUser, role: 'editor' } })
  }

  // Each seed page only when missing, so restarts and test runs don't duplicate them.
  const exists = async (where: Where) => (await payload.count({ collection: 'atelier-pages', locale: 'en', where })).totalDocs > 0
  for (const seed of pages) {
    const slug = seed.en.title.toLowerCase()
    if ((await exists({ slug: { equals: slug } })) || (seed.isHome && (await exists({ isHome: { equals: true } })))) {
      continue
    }
    const _status = seed.publish ? 'published' : 'draft'
    const page = await payload.create({
      collection: 'atelier-pages',
      data: {
        _status,
        isHome: seed.isHome ?? false,
        sections: [
          { blockType: 'hero', ctaLabel: 'Get in touch', ctaUrl: '/about', heading: seed.en.heading },
          { blockType: 'richText', body: lexical(seed.en.body), heading: seed.en.title },
        ],
        title: seed.en.title,
      } as never, // slug, path and layout come from hooks and defaults
      locale: 'en',
    })
    // Same rows, Arabic text: sections are shared, so ids must be kept.
    const [heroRow, textRow] = page.sections as { id: string }[]
    await payload.update({
      id: page.id,
      collection: 'atelier-pages',
      data: {
        slug: seed.ar.slug,
        _status,
        sections: [
          { ...heroRow, blockType: 'hero', ctaLabel: 'تواصل معنا', heading: seed.ar.heading },
          { ...textRow, blockType: 'richText', body: lexical(seed.ar.body), heading: seed.ar.title },
        ],
        title: seed.ar.title,
      } as never,
      locale: 'ar',
    })
  }
}
