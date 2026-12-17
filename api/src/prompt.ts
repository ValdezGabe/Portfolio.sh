import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Copied here at build time by scripts/copy-content.mjs.
const CONTENT_DIR = join(__dirname, '..', 'content')

let cached: string | null = null

/** The full system prompt: prompts/system.md with data/about.md inserted. */
export function systemPrompt(): string {
  if (cached) return cached
  const template = readFileSync(join(CONTENT_DIR, 'system.md'), 'utf8')
  const about = readFileSync(join(CONTENT_DIR, 'about.md'), 'utf8')
    // Template comments are for you, not the model.
    .replace(/<!--[\s\S]*?-->/g, '')
    // Unfinished entries stay unknown to the model.
    .split('\n')
    .filter((line) => !line.includes('TODO'))
    .join('\n')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  cached = template.replace('{{ABOUT}}', about).replace('{{TODAY}}', new Date().toISOString().slice(0, 10))
  return cached
}
