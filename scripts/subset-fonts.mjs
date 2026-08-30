import { execFile } from 'node:child_process'
import { access, mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { promisify } from 'node:util'
import { resolve } from 'node:path'

const execFileAsync = promisify(execFile)
const root = resolve(import.meta.dirname, '..')
const hbSubset = process.env.HB_SUBSET_PATH || 'hb-subset'
const fontToolsPython = process.env.FONTTOOLS_PYTHON || 'python3'
const unicodeRanges = await productUnicodeSet()

const fonts = [
  ['DMSans-VariableFont_opsz,wght.ttf', 'DMSans-VariableFont_opsz,wght.woff2'],
  ['LondrinaSolid-Regular.ttf', 'LondrinaSolid-Regular.woff2'],
  ['LondrinaSolid-Black.ttf', 'LondrinaSolid-Black.woff2'],
  ['Teachers-VariableFont_wght.ttf', 'Teachers-VariableFont_wght.woff2'],
  ['Teachers-Italic-VariableFont_wght.ttf', 'Teachers-Italic-VariableFont_wght.woff2'],
]

for (const [source, output] of fonts) {
  const sourcePath = resolve(root, 'assets/font-sources', source)
  const outputPath = resolve(root, 'public/fonts', output)
  await access(sourcePath)
  const workingDirectory = await mkdtemp(resolve(tmpdir(), 'minasguess-font-'))
  const subsetPath = resolve(workingDirectory, 'subset.ttf')
  try {
    await execFileAsync(hbSubset, [
      sourcePath,
      `--output-file=${subsetPath}`,
      `--unicodes=${unicodeRanges}`,
      '--layout-features=*',
      '--name-IDs=*',
      '--name-legacy',
      '--name-languages=*',
      '--notdef-outline',
    ])
    await execFileAsync(fontToolsPython, ['-m', 'fontTools.ttLib.woff2', 'compress', subsetPath, '-o', outputPath])
  } finally {
    await rm(workingDirectory, { recursive: true, force: true })
  }
  console.log(`FONT_SUBSET_OK ${output}`)
}

async function productUnicodeSet() {
  const codepoints = new Set(Array.from({ length: 0x7f - 0x20 }, (_, index) => index + 0x20))
  codepoints.add(0x00a0)
  codepoints.add(0xfffd)
  const files = [
    ...await textFiles(resolve(root, 'src')),
    ...await textFiles(resolve(root, 'source/files')),
    resolve(root, 'index.html'),
  ]
  for (const file of files) {
    const text = await readFile(file, 'utf8')
    for (const character of text) codepoints.add(character.codePointAt(0))
  }
  return [...codepoints].filter((value) => value !== undefined).sort((a, b) => a - b).map((value) => `U+${value.toString(16).toUpperCase()}`).join(',')
}

async function textFiles(directory) {
  const files = []
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name)
    if (entry.isDirectory()) files.push(...await textFiles(path))
    else if (/\.(?:css|html|json|md|ts|tsx)$/.test(entry.name)) files.push(path)
  }
  return files
}
