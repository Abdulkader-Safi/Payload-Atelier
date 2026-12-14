/** Editor UI preferences kept per browser under `atelier:prefs`. */
type Prefs = { width?: number }

const KEY = 'atelier:prefs'

export const readPrefs = (): Prefs => {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? '{}') as Prefs) ?? {}
  } catch {
    return {}
  }
}

export const writePrefs = (patch: Prefs) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...readPrefs(), ...patch }))
  } catch {
    // storage full or disabled: the choice just isn't remembered
  }
}
