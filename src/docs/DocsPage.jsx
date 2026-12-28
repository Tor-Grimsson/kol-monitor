/* Docs (plan 25): a screen of the app, as kol-ds-ui's chess app has it (`apps/chess/src/screens/Docs.jsx`, law in
 * its `10-products/08-docs/01-overview.md`). One part draws the page: kol-shell's DocsArticle, the rail of pages and
 * chapters, the breadcrumb, the text and On this page; the text is kol-framework's MarkdownBody. Monitor keeps the
 * files, their addresses (content.js) and three live blocks: a module, a group's modules as cards, and a patch, drawn
 * from the app's own data. */
import { useEffect } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { MarkdownBody, headingId } from '@kolkrabbi/kol-framework'
import { DocsArticle } from '@kolkrabbi/kol-shell'
import { useFrame } from '../chassis/AppFrame.jsx'
import { useRailsOpen } from '../chassis/useRailsOpen.js'
import { GROUPS, RAIL, SECTIONS, groupOf, labelOf, pageAt, resolve as routeOf, resolverOf, textOf } from './content.js'
import ModuleBlock from './ModuleBlock.jsx'
import ModuleCards from './ModuleCards.jsx'
import PatchBlock from './PatchBlock.jsx'

/* what a ```block module, a ```block modules and a ```block patch fence draw */
const BLOCKS = { module: ModuleBlock, modules: ModuleCards, patch: PatchBlock }
const LINK = 'text-accent-primary underline decoration-1 underline-offset-2 hover:decoration-2'

/* a module's picture stands at the height of a 3U row, so a narrow one is not a page tall */
const PICTURE = '[&_.kol-figure-image]:max-h-[416px] [&_.kol-figure-image]:w-auto'

/* the rail: a group of one page is that page, a group of several is a folder with its pages under its name */
const row = (page, label, icon) => ({ at: page.route, href: page.route, label, icon })
const folderOf = (g) => (g.pages.length === 1 ? row(g.pages[0], g.title, g.icon)
  : { at: `folder:${g.slug}`, label: g.title, icon: g.icon, pages: g.pages.map((p) => row(p, labelOf(p, g), 'file-text')) })
/* a phone's rail draws one level of folders, so it takes the groups; the desk's draws each section as a folder of its
 * groups, and a section of one group is that group */
const FOLDERS = GROUPS.map(folderOf)
const PAGES = SECTIONS.map(([section]) => {
  const groups = GROUPS.filter((g) => g.section === section)
  return groups.length === 1 ? { ...folderOf(groups[0]), label: section } : { at: `section:${section}`, label: section, pages: groups.map(folderOf) }
})

export default function DocsPage() {
  const { phone } = useFrame()
  const rails = useRailsOpen(true)
  const navigate = useNavigate()
  const { pathname, hash, key } = useLocation()
  const page = pageAt(pathname)
  /* the rail stays as he left it across pages, so the text column goes to the heading, or to its top, by hand */
  useEffect(() => {
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ block: 'start' })
    else document.querySelector('[data-reader-text]')?.scrollTo(0, 0)
  }, [hash, key])
  useEffect(() => { if (page) document.title = `${page.title} | Monitor docs` }, [page])
  if (!page) return <Navigate to={RAIL[0].route} replace />
  const group = groupOf(page)
  const folder = group && group.pages.length > 1
  /* a link that stays in the app moves without a reload; one to a markdown file goes to that doc's page */
  const renderLink = ({ href, children }) => {
    const to = /\.md(#.*)?$/.test(href) ? routeOf(href, page.file) : href
    if (to === null) return <span>{children}</span>
    return to.startsWith('/') ? <Link to={to} className={LINK}>{children}</Link> : undefined
  }
  return (
    <DocsArticle current={page.route} file="Monitor" pages={phone ? FOLDERS : PAGES} onNavigate={(href) => navigate(href)} phone={phone}
      leftOpen={rails.left} onLeftOpenChange={rails.setLeft} rightOpen={rails.right} onRightOpenChange={rails.setRight} foldersOpen="current"
      title={page.title} lede={(!page.module && page.description) || undefined}
      crumbs={[{ label: 'Monitor', onPress: () => navigate('/') }, 'Docs', folder && group.title, folder ? labelOf(page, group) : page.title].filter(Boolean)}>
      <MarkdownBody key={page.route} variant="article" className={page.module ? PICTURE : ''} source={textOf(page)} resolve={resolverOf(page, headingId)} blocks={BLOCKS} renderLink={renderLink} />
    </DocsArticle>
  )
}
