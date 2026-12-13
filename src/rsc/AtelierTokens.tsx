import type { SanitizedConfig } from 'payload'

import type { Tokens } from '../options.js'

import { getAtelier } from '../index.js'

/**
 * Tokens as CSS custom properties. Ported from Filament's Tokens::css(). The
 * RTL font keys on `dir`, not a locale code, so any RTL locale gets it (FR-TOKEN-04).
 */
export const tokensCss = (tokens: Tokens): string => {
  const lines = Object.entries(tokens).flatMap(([group, values]) =>
    // values come from the developer's config; still keep them from closing the style tag
    Object.entries(values).map(([name, value]) => `--atelier-${group}-${name}:${value.replace(/[<>]/g, '')}`),
  )
  return `:root{${lines.join(';')}}[dir="rtl"]{--atelier-font-sans:var(--atelier-font-arabic)}`
}

/** One `<style>` tag, rendered by the public page and the preview alike (FR-TOKEN-02). */
export const AtelierTokens = ({ config }: { config: SanitizedConfig }) => {
  const atelier = getAtelier(config)
  return atelier ? <style dangerouslySetInnerHTML={{ __html: tokensCss(atelier.tokens) }} /> : null
}
