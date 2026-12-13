import type { Config } from 'payload'

export type AtelierOptions = {
  /**
   * Turn the plugin off without dropping its collections or fields, so the
   * database schema and migrations stay stable (FR-INSTALL-05).
   */
  enabled?: boolean
}

// ponytail: empty skeleton. Collections, globals and views arrive in M1.
export const atelier =
  (options: AtelierOptions = {}) =>
  (config: Config): Config => {
    if (options.enabled === false) {
      return config
    }

    return config
  }
