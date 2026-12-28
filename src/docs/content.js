/* The docs' content (plan 23, W6): every markdown file under docs/documentation, read as it stands, on kol-fxr's
 * pattern (kol-fxr/src/docs/content.js). Frontmatter by KOL's reader; the text drawn by KOL's MarkdownBody.
 *
 * Addresses: a folder's name without its number, by FOLDERS below, then the file's name: 02-components/control.md is
 * /docs/modules/control, a folder's INDEX is /docs/modules, the vault's own INDEX is /docs/index.
 *
 * A module is a page (plan 28, 5.7): 02-components/<group>/<type>.md is /docs/modules/<type>, and its group's page is
 * the cards of its modules. A ```block module fence, its key on the line inside, is drawn from the registry, a
 * ```block modules fence is a group's cards, and a ```block patch fence is drawn from patches.js. MarkdownBody draws
 * them (plan 25). */
import { splitFrontmatter } from '@kolkrabbi/kol-markdown'
import { MODULE_DEFS } from '../modules/registry'

const RAW = import.meta.glob('/docs/documentation/**/*.md', { eager: true, query: '?raw', import: 'default' })
export const PICTURES = Object.fromEntries(Object.entries(import.meta.glob('/docs/documentation/**/_assets/*.{png,jpg,jpeg,webp,gif,svg}', { eager: true, query: '?url', import: 'default' })).map(([k, v]) => [k.split('/').pop(), v]))

/* a folder's address */
const FOLDERS = { '00-overview': 'overview', '01-architecture': 'architecture', '02-components': 'modules', '03-research': 'research', '04-open-field': 'open-field', '05-patches': 'patches' }

/* the rail: a group is [slug, title, icon (kol-icons), docs]; a doc is its path under docs/documentation without .md,
 * a path ending in "/" is the whole folder. The files stay in their folders; only the rail groups them. A section is a
 * folder of its groups (plan 28, 5.8). */
export const SECTIONS = [
  ['Modules', [
    ['control', 'Control', 'clock', ['02-components/control', '02-components/control/']],
    ['math', 'Math', 'curve-exponential', ['02-components/math', '02-components/math/']],
    ['generators', 'Generators', 'generator-wave', ['02-components/generators', '02-components/generators/']],
    ['display', 'Display', 'monitor-circle', ['02-components/display', '02-components/display/']],
    ['utility', 'Utility', 'settings-sliders', ['02-components/utility', '02-components/utility/']],
    ['raster', 'Raster', 'image', ['02-components/raster', '02-components/raster/']],
    ['case', 'Case', 'frame', ['02-components/case', '02-components/INDEX']],
  ]],
  ['Patches', [
    ['patches', 'Patches', 'nav-rack', ['05-patches/']],
  ]],
  ['Guide', [
    ['overview', 'Overview', 'book-open', ['00-overview/INDEX', '00-overview/base-architecture', '00-overview/project-descriptions', 'INDEX']],
    ['signal-flow', 'Signal flow', 'equalizer-line-knobs', ['03-research/signal-flow']],
    ['cookbook', 'Cookbook', 'notebook-pen', ['03-research/cookbook']],
    ['open-field', 'The open field', 'layers', ['04-open-field/']],
  ]],
  ['Research', [
    ['research', 'Research', 'history', ['03-research/INDEX', '03-research/key-modules', '03-research/modulation-operators', '03-research/module-audit', '03-research/module-reference', '03-research/architecture-plan', '03-research/war-book', '00-overview/video-synth-mixer-plan', '00-overview/writing-guidelines']],
    ['architecture', 'Build history', 'drafting-compass', ['01-architecture/']],
  ]],
]

const ROOT = '/docs/documentation/'
const unquote = (v) => (typeof v === 'string' ? v.replace(/^"(.*)"$/, '$1') : v)

export const ALL = Object.entries(RAW).map(([file, raw]) => {
  const parts = file.slice(ROOT.length).replace(/\.md$/, '').split('/')
  const name = parts.pop(), folder = parts[0] || ''
  const { fields, body } = splitFrontmatter(raw)
  const f = (k) => unquote(fields.find(([key]) => key === k)?.[1])
  const at = FOLDERS[folder] ?? folder.replace(/^\d+-/, '')
  const route = !folder ? '/docs/index' : name === 'INDEX' ? `/docs/${at}` : `/docs/${at}/${name.replace(/^\d+-/, '')}`
  /* the title is the page head's, so a leading `# Title` is not drawn twice */
  const text = body.replace(/^\s*# .*\n/, '')
  const module = folder === '02-components' && parts.length > 1 && Object.hasOwn(MODULE_DEFS, name) ? name : null
  return { file, folder, name, route, module, title: f('title') || name, description: f('description') || '', body: text, isIndex: name === 'INDEX' }
})
const BY_FILE = Object.fromEntries(ALL.map((p) => [p.file, p]))
/* a wikilink here is often a bare name (`[[control|control]]`): the doc of that name, when only one has it */
const BY_NAME = {}
for (const p of ALL) (BY_NAME[p.name] ??= []).push(p)

const key = (p) => p.file.slice(ROOT.length).replace(/\.md$/, '')
/* a folder's pages: its index first, its modules in the registry's order, then the rest by name */
const TYPES = Object.keys(MODULE_DEFS)
const rank = (p) => (p.isIndex ? -1 : p.module ? TYPES.indexOf(p.module) : TYPES.length)
const inFolder = (folder) => ALL.filter((p) => key(p).startsWith(folder)).sort((a, b) => (rank(a) - rank(b)) || a.name.localeCompare(b.name))
export const GROUPS = SECTIONS.flatMap(([section, gs]) => gs.map(([slug, title, icon, docs]) => {
  const pages = docs.flatMap((d) => (d.endsWith('/') ? inFolder(d) : ALL.filter((p) => key(p) === d)))
  return { slug, section, icon, title, description: pages[0]?.description || '', pages }
})).filter((g) => g.pages.length)
export const RAIL = GROUPS.flatMap((g) => g.pages)
export const pageAt = (path) => ALL.find((p) => p.route === path.replace(/\/$/, ''))
export const groupOf = (page) => GROUPS.find((g) => g.pages.includes(page))

/* a page's name in its group: the page the others stand under (the folder's index, or the group's own page) is its Overview */
export const labelOf = (page, group) => (page === group.pages[0] && (page.isIndex || group.pages[1]?.file.startsWith(page.file.replace(/\.md$/, '/'))) ? 'Overview' : page.title)

/* a link in a doc, relative to the doc's folder, is the route of the doc it names; one off the site is null */
export function resolve(url, from) {
  if (/^[a-z]+:/i.test(url) || url.startsWith('#')) return url
  const [path, hash] = url.replace(/\\$/, '').split('#')
  if (!/\.md$/.test(path)) return url
  const at = decodeURIComponent(new URL(path, 'http://x' + from).pathname)
  const named = BY_NAME[path.replace(/\.md$/, '').split('/').pop()]
  const page = BY_FILE[at] ?? BY_FILE[at.replace(/\.md$/, '/INDEX.md')] ?? (named?.length === 1 && !path.startsWith('..') ? named[0] : null)
  return page ? page.route + (hash ? '#' + hash : '') : null
}

/* a `[[link]]` to a file outside docs/documentation (the vault's root, operations) has no page here: its label
 * stands as plain words. Every other link is MarkdownBody's to draw, and one that names nothing shows as unresolved. */
const OUTSIDE = /(?<!!)\[\[((?:\.\.\/)+[^\]|#\\]*)(?:#[^\]|\\]*)?\\?(?:\|([^\]]*))?\]\]/g
export const textOf = (page) => page.body.replace(OUTSIDE, (all, path, label) => (
  decodeURIComponent(new URL(path, 'http://x' + page.file).pathname).startsWith(ROOT) ? all : (label || path.split('/').pop())
))

/* what MarkdownBody asks for a `[[page#heading]]` or a `![[picture.png]]` on this page: the route, or the picture's
 * address. A name is a path from the page's folder, or a bare name when only one doc has it. */
export const resolverOf = (page, headingId) => ({ name, heading, embed }) => {
  if (embed) return PICTURES[name.split('/').pop()]
  if (!name) return heading ? `${page.route}#${headingId(heading)}` : null
  const to = resolve(`${/\.md$/.test(name) ? name : `${name}.md`}`, page.file)
  return to ? `${to}${heading ? `#${headingId(heading)}` : ''}` : null
}

/* where a module is documented: its page */
export const moduleDoc = (type) => pageAt(`/docs/modules/${type}`)?.route ?? null
/* where a patch is documented: the page its block is on, and the heading above it */
export function patchDoc(id, headingId) {
  for (const page of ALL) {
    const lines = page.body.split('\n'), i = lines.findIndex((l, n) => l.trim() === '```block patch' && lines[n + 1]?.trim() === id)
    if (i < 0) continue
    for (let k = i - 1; k >= 0; k--) { const h = /^#{1,4}\s+(.*)$/.exec(lines[k]); if (h) return `${page.route}#${headingId(h[1])}` }
    return page.route
  }
  return null
}
/* what the app's search lists (KOL's docs law, step 9): every page, a module's by its key too, and every patch by the
 * heading its block stands under. Read only when the search opens, so no doc loads with the first screen. */
export function searchRows(headingId) {
  const pages = RAIL.map((p) => ({ id: `doc:${p.route}`, label: p.title, hint: groupOf(p)?.title, keywords: p.module ? `${p.module} ${p.description}` : p.description, to: p.route }))
  const chapters = ALL.flatMap((page) => {
    const lines = page.body.split('\n')
    return lines.flatMap((l, n) => {
      if (!/^```block patch\s*$/.test(l.trim())) return []
      for (let k = n - 1; k >= 0; k--) { const h = /^#{1,4}\s+(.*)$/.exec(lines[k]); if (h) return [{ id: `doc:${page.route}#${headingId(h[1])}`, label: h[1].trim(), hint: page.title, keywords: lines[n + 1].trim(), to: `${page.route}#${headingId(h[1])}` }] }
      return []
    })
  })
  return [...pages, ...chapters]
}
