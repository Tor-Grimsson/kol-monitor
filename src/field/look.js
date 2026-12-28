// The open field's own look (his word 2026-12-27: the field is where the idea is worked out, so its look is local and
// changes here, never by ticket). The classes every field part shares. The values are the ones KOL's outline had on
// 2026-12-27, written out so they can be changed in this file.
const TITLE = 'tracking-[var(--kol-hw-title-ls)] uppercase'

/* a module's or a unit's name */
export const NAME = `font-[family-name:var(--kol-hw-tip-font)] text-[length:var(--kol-hw-tip-text)] font-[number:var(--kol-hw-tip-weight)] leading-[var(--kol-hw-tip-text-lh)] ${TITLE} text-(--kol-fg-meta)`
/* the word beside a jack or under a control */
export const WORD = `font-[family-name:var(--kol-type-label-font,var(--kol-font-family-mono))] text-[length:var(--kol-ramp-size-u10)] font-medium leading-[var(--kol-ramp-line-height-u10)] ${TITLE} whitespace-nowrap text-(--kol-fg-meta)`
/* the 1px outline of a card */
export const OUTLINE = 'rounded-(--kol-radius-8) border border-(--kol-ui-line-strong)'
/* one of a few: the picked one is lit */
export const OPTION = 'rounded-(--kol-radius-4) border border-(--kol-ui-line-strong) aria-pressed:border-(--kol-fg-88) aria-pressed:text-(--kol-fg-strong)'
/* the dot that puts a part on a closed unit's face */
export const MARK = 'rounded-full border border-(--kol-ui-line-strong) aria-pressed:border-(--kol-fg-88) aria-pressed:bg-(--kol-fg-88)'
