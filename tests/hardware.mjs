import { openBrowser } from './browser.mjs'
import { writeFileSync } from 'node:fs'
const info = []
for (let name of ['edge', 'chrome']) {
  const { browser, gl, version } = await openBrowser(name)
  console.log(name, version, gl)
  info.push({ name, version, ...gl })
  await browser.close()
}
writeFileSync('docs/browser-hardware.json', JSON.stringify(info, null, 2))
