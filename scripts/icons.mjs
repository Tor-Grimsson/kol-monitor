/**
 * icons — Monitor's identity set comes from kol-identity (kol-icon-set-identity/monitor); nothing is drawn here.
 * A new or changed mark is drawn with /app-icon, ticketed to kol-ds-ui, and arrives on the next bump.
 * Runs on postinstall, so a bump carries it.
 */
import { cpSync, mkdirSync } from 'node:fs'
const ID = 'monitor'
const SET = `node_modules/@kolkrabbi/kol-identity/src/kol-icon-set-identity/${ID}`
for (const d of ['public/touch-icons', 'public/svg', 'public/og']) mkdirSync(d, { recursive: true })
for (const f of ['apple-touch-icon-dark.png', 'icon-192.png', 'icon-512.png', 'icon-512-maskable.png']) cpSync(`${SET}/${f}`, `public/touch-icons/${f}`)
cpSync(`${SET}/${ID}-tile.svg`, 'public/touch-icons/apple-touch-icon-dark.svg') // the manifest's "sizes: any" entry
cpSync(`${SET}/${ID}-favicon.svg`, 'public/svg/favicon.svg')
cpSync(`${SET}/og.png`, `public/og/${ID}-wordmark.png`) // the share tags link this name
