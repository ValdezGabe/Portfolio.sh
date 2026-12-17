// Copies the editable persona files into the Function app so they ship with it.
//   data/about.md      → api/content/about.md
//   prompts/system.md  → api/content/system.md
import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'api', 'content')
mkdirSync(out, { recursive: true })

for (const [src, dest] of [
  ['data/about.md', 'about.md'],
  ['prompts/system.md', 'system.md'],
]) {
  const from = join(root, src)
  if (!existsSync(from)) {
    console.error(`missing ${src}`)
    process.exit(1)
  }
  copyFileSync(from, join(out, dest))
  console.log(`copied ${src} → api/content/${dest}`)
}
