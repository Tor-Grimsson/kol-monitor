// _browser.mjs — the one way a check opens Chrome, always headless. Under `pnpm check` every check
// joins the single Chrome that scripts/check.mjs launched (CHROME_WS); run alone, a check launches its own.
import puppeteer from 'puppeteer-core'

export const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
export const CHROME_ARGS = ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']

export async function openBrowser() {
  if (!process.env.CHROME_WS) return puppeteer.launch({ headless: true, executablePath: CHROME, args: CHROME_ARGS })
  const browser = await puppeteer.connect({ browserWSEndpoint: process.env.CHROME_WS })
  for (const page of await browser.pages()) await page.close() // the last check's tabs
  browser.close = () => browser.disconnect()
  return browser
}
