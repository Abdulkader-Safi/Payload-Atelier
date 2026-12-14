/**
 * AI crawlers and opt-out tokens a site can block in robots.txt (FR-AIO-02).
 * Tokens as their owners publish them, checked 2026-12-14. Hosts add more
 * through `options.aiCrawlers`.
 */
export type AiCrawler = { label: string; token: string }

export const AI_CRAWLERS: AiCrawler[] = [
  { label: 'OpenAI training (GPTBot)', token: 'GPTBot' },
  { label: 'ChatGPT search (OAI-SearchBot)', token: 'OAI-SearchBot' },
  { label: 'ChatGPT user fetches (ChatGPT-User)', token: 'ChatGPT-User' },
  { label: 'Anthropic training (ClaudeBot)', token: 'ClaudeBot' },
  { label: 'Claude search (Claude-SearchBot)', token: 'Claude-SearchBot' },
  { label: 'Claude user fetches (Claude-User)', token: 'Claude-User' },
  { label: 'Perplexity search (PerplexityBot)', token: 'PerplexityBot' },
  { label: 'Perplexity user fetches (Perplexity-User)', token: 'Perplexity-User' },
  { label: 'Google AI training (Google-Extended)', token: 'Google-Extended' },
  { label: 'Apple AI training (Applebot-Extended)', token: 'Applebot-Extended' },
  { label: 'Common Crawl (CCBot)', token: 'CCBot' },
  { label: 'Meta AI (meta-externalagent)', token: 'meta-externalagent' },
  { label: 'ByteDance (Bytespider)', token: 'Bytespider' },
  { label: 'Amazon (Amazonbot)', token: 'Amazonbot' },
]

/** The built-in list plus the host's own, deduplicated by token. */
export const aiCrawlers = (extra: AiCrawler[] = []) => {
  const seen = new Set<string>()
  return [...AI_CRAWLERS, ...extra].filter((c) => !seen.has(c.token) && seen.add(c.token))
}

/** robots.txt groups for the blocked tokens, one `Disallow: /` each. */
export const aiRobotsGroups = (blocked: string[], known: AiCrawler[]) =>
  known
    .filter((c) => blocked.includes(c.token))
    .map((c) => `User-agent: ${c.token}\nDisallow: /\n`)
    .join('\n')
