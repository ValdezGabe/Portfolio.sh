import type { AvatarPalette } from '../avatar/engine'

/**
 * Site themes. Each one sets the CSS color tokens (see `[data-theme]` blocks
 * in src/index.css) and the ASCII portrait palette. The first is the default.
 */
export interface Theme {
  id: string
  label: string
  avatar: AvatarPalette
}

export const themes: readonly Theme[] = [
  {
    id: 'phosphor',
    label: 'phosphor',
    avatar: { stops: ['#0e3b2c', '#17704a', '#22a05f', '#3fcf7e', '#7ff0ac'], highlight: '#d6fbe6' },
  },
  {
    id: 'amber',
    label: 'amber',
    avatar: { stops: ['#3d2508', '#7a4a0e', '#b86f14', '#eb9a26', '#ffc566'], highlight: '#fff0cc' },
  },
  {
    id: 'ice',
    label: 'ice',
    avatar: { stops: ['#0a3236', '#0f6b69', '#159c93', '#2dd4bf', '#8ff5e6'], highlight: '#dafdf8' },
  },
]
