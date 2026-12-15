// Inline Vite's bundle and both art atlases to allow direct file:// play.
import { readFile, writeFile, readdir } from 'node:fs/promises'
const dist = 'dist/'
const files = await readdir(dist + 'assets')
const read = (name) => readFile(dist + name, 'utf8')
const inline = async (name) => {
  const suffix = name.split('.').at(-1)
  const data = await readFile(dist + name)
  return 'data:' + (suffix === 'png' ? 'image/png' : 'font/woff2') + ';base64,' + data.toString('base64')
}
let html = await read('index.html')
const js = await read('assets/' + files.find((x) => x.endsWith('.js')))
let css = await read('assets/' + files.find((x) => x.endsWith('.css')))
for (const file of [
  'art/night.png',
  'art/components.png',
  ...files.filter((n) => n.endsWith('.woff2')).map((n) => 'assets/' + n),
]) {
  if (!css.includes('/' + file)) throw new Error('Asset missing in CSS ' + file)
  css = css.replaceAll('/' + file, await inline(file))
}
const credits = await Promise.all(
  ['@fontsource/fusion-pixel-12px-proportional-sc', 'react', 'react-dom', 'scheduler'].map(
    async (pkg) => pkg + '\n' + (await readFile('node_modules/' + pkg + '/LICENSE', 'utf8')),
  ),
)
const license = credits.join('\n\n')
await writeFile('dist/licenses.txt', license)
html = html
  .replace(/<script type="module"[^>]*><\/script>/, '')
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
  .replace(
    '</body>',
    () => '<script type="module">' + js.replace(/<\/script/gi, '<\\/script') + '</script>\n</body>',
  )
  .replace('</body>', () => '<script type="text/plain" id="licenses">' + license + '</script>\n</body>')
await writeFile('硅基夜班.html', html)
await writeFile('启动游戏.cmd', '@echo off\r\nchcp 65001 >nul\r\nstart "" "%~dp0硅基夜班.html"\r\n')
console.log('Built standalone game · ' + (Buffer.byteLength(html) / 1024 / 1024).toFixed(1) + ' MiB')
