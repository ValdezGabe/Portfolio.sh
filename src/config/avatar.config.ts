/**
 * ASCII avatar settings. Everything visual about the portrait lives here.
 *
 * To swap the photo: drop a new image in /public and point `src` at it.
 * Tips for a good result:
 *   - Head-and-shoulders crop, face roughly centered, ~4:5 portrait.
 *   - A plain or dark background works best. Light backgrounds turn into
 *     dense characters; raise `vignette` or `cutoff` to hide them.
 *   - Open the site with `?avatar=debug` to see the `mouth` box highlighted,
 *     then nudge its numbers until it covers your mouth and jaw.
 */
export const avatarConfig = {
  /** Source photo (served from /public). */
  src: '/me.png',
  /** Used if `src` fails to load (e.g. before you add your photo). */
  fallbackSrc: '/avatar-placeholder.svg',

  /** Alt text for screen readers. */
  alt: 'ASCII-art portrait of Gabe Valdez',

  /** Characters from darkest (left) to brightest (right). First should be a space. */
  ramp: ' .:-=+*#%@',

  /**
   * Shape of the box the portrait sits in (width / height). Reserving it up
   * front prevents layout shift; set it close to your photo's aspect ratio.
   */
  frameAspect: 1,

  /** Characters across. Rows follow from the image aspect ratio. */
  cols: { large: 160, small: 40 },

  /** Height / width of one character cell. ~1.7 suits most monospace fonts. */
  charAspect: 1.7,

  /** Font used to draw glyphs (must be loaded by the page, else falls back). */
  font: { family: '"Geist Mono Variable", ui-monospace, monospace', weight: 600 },

  /** Tone mapping applied to the photo before choosing characters. */
  tone: {
    contrast: 1.25, // >1 = punchier
    gamma: 0.95, // <1 brightens mid-tones
    invert: false, // true if your photo is a dark subject on a light background
    cutoff: 0.12, // brightness below this becomes empty space
    vignette: 0.7, // 0 = off, 1 = strong oval fade toward the edges
  },

  /** Brightness → color. Low brightness uses the first stop, high the last. */
  palette: {
    stops: ['#0e3b2c', '#17704a', '#22a05f', '#3fcf7e', '#7ff0ac'],
    /** Highlight color (brightest cells, cursor glow, talking). */
    highlight: '#d6fbe6',
    /** Cells brighter than this get a permanent highlight tint. */
    highlightAbove: 0.9,
  },

  /** Normalized box (0–1 of image width/height) covering mouth + jaw. */
  mouth: { x0: 0.38, x1: 0.62, y0: 0.4, y1: 0.56 },

  /** Animation tuning. */
  motion: {
    introMs: 1500,
    glitchMs: 520,
    shimmer: 0.05, // chance per edge cell per tick to swap
    shimmerTickMs: 170,
    talkTickMs: 60,
    talkStrength: 0.55,
    /** Cursor glow radius as a fraction of the portrait width. */
    glowRadius: 0.3,
  },
} as const

export type AvatarConfig = typeof avatarConfig
