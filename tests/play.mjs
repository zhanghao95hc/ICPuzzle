// End-to-end run on the actual standalone build. Pass an optional external
// directory for screenshots. No injected answers, saved data or app hooks.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { join } from 'node:path'
import { mkdir } from 'node:fs/promises'
const dir = process.argv[2]
if (dir) await mkdir(dir, { recursive: true })
const browser = await chromium.launch()
const errors = []
try {
  for (const [width, height] of [
    [1672, 941],
    [390, 844],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: width < 500,
      isMobile: width < 500,
    })
    page.setDefaultTimeout(4800)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (['error', 'warning'].includes(m.type())) errors.push(m.text().slice(-500))
    })
    page.on('request', (r) => {
      if (r.url().startsWith('http')) errors.push('network ' + r.url())
    })
    const btn = (name) => page.getByRole('button', { name, exact: true })
    const click = async (name) => {
      const el = btn(name)
      if (width < 500) await el.tap()
      else await el.click()
    }
    const status = () => page.getByRole('status').innerText()
    const snap = async (name) => {
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(210)
      if (dir) await page.screenshot({ path: join(dir, width + '-' + name + '.png') })
      const overflow = await page.evaluate(() =>
        [
          ...document.querySelectorAll(
            '.intro,footer,.terminal,.readout,.glass,.board,.sheet,.tools,.busRow,header,.cells,.rack,.checkPanel,.lab,.slackRow,.labStep,.patchLine,.encRow,.logLine,.probeRow,.marchGrid,.senses,.prober',
          ),
        ].flatMap((el) =>
          el.scrollWidth > el.clientWidth + 3 || el.scrollHeight > el.clientHeight + 4
            ? [el.className + ' ' + [el.clientWidth, el.scrollWidth, el.clientHeight, el.scrollHeight]]
            : [],
        ),
      )
      assert.deepEqual(overflow, [], width + ' ' + name + ' ' + overflow.join(', '))
    }
    const run = async (win) => {
      await click('运行检测')
      if (win) await btn('下一关').waitFor()
      else await btn('运行检测').waitFor()
    }
    const manual = async (n) => {
      await click('值班手册')
      assert.equal(await page.locator('dialog li').count(), 3)
      await snap('manual' + n)
      const dialog = page.getByRole('dialog')
      assert.ok(await dialog.evaluate((el) => el.scrollHeight <= el.clientHeight + 1), 'manual ' + n)
      await click('回到电路')
    }
    const next = async (n) => {
      await run(true)
      await snap('solved' + n)
      await click('下一关')
      await page.locator('.board' + n).waitFor()
      await snap('case' + (n + 1))
      if (n >= 6) await manual(n + 1)
    }
    await page.goto(new URL('../硅基夜班.html', import.meta.url).href)
    await btn('运行检测').waitFor()
    assert.match(await page.title(), /硅基夜班/)
    assert.equal(await page.locator('vite-error-overlay').count(), 0)
    await snap('case1')
    await click('档案')
    await snap('archive')
    assert.equal(await page.locator('dialog button:disabled').count(), 4)
    await click('关闭')
    await click('进阶篇')
    await page.getByRole('heading', { name: '多余的那扇门' }).waitFor()
    await snap('case6')
    await manual(6)
    await run(false)
    assert.match(await status(), /仍有 6 处冒险/)
    await click('补丁 P A')
    await click('撤销')
    for (const key of ['P A', 'P A', 'P D', 'P D', 'Q A', 'Q A', 'Q B', 'Q C', 'Q C'])
      await click('补丁 ' + key)
    await next(6)
    await page.reload()
    await click('档案')
    await snap('expertArchive')
    await click('夜班篇 0 / 5')
    assert.equal(await page.locator('dialog button:disabled').count(), 4)
    await click('关闭')
    await run(false)
    assert.match(await status(), /违例/)
    for (const k of ['B', 'B', 'B', 'B', 'C', 'C']) await click('时钟 ' + k + '增加')
    await click('延迟 A → B')
    await click('延迟 A → C')
    await click('延迟 C → A')
    assert.match(await status(), /最多两枚/)
    await next(7)
    await run(false)
    assert.match(await status(), /余量不足/)
    for (const key of ['均衡增加', '字线减少', '微调减少']) for (let i = 0; i < 4; i++) await click(key)
    await snap('window')
    await next(8)
    await run(false)
    assert.match(await status(), /漏检/)
    for (const key of ['1 轮方向', '2 轮方向', '1 轮前读', '1 轮后读', '2 轮前读', '4 轮前读'])
      await click('第 ' + key)
    await click('第 3 轮后读')
    assert.match(await status(), /读预算用完/)
    await click('5↓ → 2 清零 2前 @2')
    assert.match(await page.locator('.labNote').innerText(), /地址 2 · 期望 1，读到 0/)
    await snap('firstFault')
    await next(9)
    await run(false)
    assert.match(await status(), /跨域/)
    await click('前一指针')
    assert.match(await page.locator('.traceRead').innerText(), /1111\s*\+1\s*0000/)
    await click('后一指针')
    for (const key of [
      '3 权值 8',
      '3 权值 2',
      '3 权值 1',
      '2 权值 4',
      '2 权值 8',
      '1 权值 4',
      '0 权值 1',
      '0 权值 4',
      '0 权值 8',
      '2 反相',
      '0 反相',
    ])
      await click('G' + key)
    await click('运行检测')
    await click('领取早餐')
    await snap('ticket')
    await click('一起吃')
    await click('档案')
    await click('回看餐券')
    await click('一起吃')
    await click('档案')
    await click('夜班篇 0 / 5')
    await click('01 熄灯之后')
    await click('静音')
    await click('开启声音')
    if (width > 500) {
      await click('摸摸橘子')
      await page.keyboard.press('a')
      await page.keyboard.press('Control+z')
      assert.equal(await page.locator('.bulb.lit').count(), 3)
    }
    await click('值班手册')
    await snap('manual')
    await click('关闭')
    await click('提示')
    await click('查看第一条')
    await snap('hint')
    await click('关闭')
    await run(false)
    await snap('probe')
    await click('继续调试')
    await click('A')
    assert.match(await status(), /翻转/)
    await click('复位')
    await click('撤销')
    await page.reload()
    assert.equal(await page.locator('.bulb.lit').count(), 1)
    await click('C')
    await next(1)
    await run(false)
    assert.match(await status(), /上升沿/)
    for (const n of [3, 5, 7, 10]) await click('时钟 ' + n)
    await snap('clock')
    await next(2)
    await run(false)
    assert.match(await status(), /不符/)
    for (const name of ['键盘电源', '台灯右移', '喂食器左移', '喂食器左移', '门铃左移']) await click(name)
    await snap('bus')
    await next(3)
    await click('斜线 8')
    await snap('diagonal')
    await run(false)
    assert.match(await status(), /报警/)
    for (const [r, c] of [
      [1, 4],
      [3, 2],
      [4, 6],
      [6, 7],
    ])
      await click('第 ' + r + ' 行第 ' + c + ' 列')
    await next(4)
    await run(false)
    for (const name of [
      '夜灯记录片',
      '总线记录片',
      '回铃记录片',
      '夜灯记录片',
      '回铃记录片',
      '显存记录片',
      '反转总线',
      '反转显存',
      '反转回铃',
    ])
      await click(name)
    await snap('final')
    await click('运行检测')
    await btn('关闭电源').waitFor()
    await snap('armed')
    await page.reload()
    await click('关闭电源')
    await btn('收工').waitFor()
    await snap('end')
    await click('收工')
    await page.reload()
    await btn('唤醒值班台').waitFor()
    await snap('night')
    await click('档案')
    await click('回看结局')
    await click('收工')
    await click('唤醒值班台')
    await click('档案')
    await click('重新值班')
    await click('确认清除')
    assert.equal(await page.locator('.bulb.lit').count(), 3)
    console.log(
      width,
      height,
      'PASS offline file, both chapters, sound, manual, hint, undo, reload, ten boards, both endings, replay and reset',
    )
    await page.close()
  }
} finally {
  if (errors.length) console.log('browser errors', errors)
  await browser.close()
}
assert.deepEqual(errors, [])
