'use client'
import { createContext } from 'react'

import type { Device } from '../lib/responsive.js'

/** The device the editor's preview shows, for responsive fields (FR-RESP-03). Null outside the editor. */
export const DeviceContext = createContext<Device | null>(null)
