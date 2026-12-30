import { labels, roster, type Player } from '../game/characters/roster'
export const el = (id: string) => document.getElementById(id)!
function portrait({ skin, hair, color, name }: Player) {
  const curls = name === 'Sam' || name === 'Wolfgang'
  return `<svg class="portrait" viewBox="0 0 94 88" aria-hidden="true">
 <path fill="${color}" opacity=".28" d="M4 88 43 0h46L56 88Z"/>
 <path fill="#161821" d="M3 88 9 71 36 59h23l26 11 8 18"/>
 <path fill="${skin}" d="M3 88 9 71l18-8-7 25m73 0-8-18-15-6 6 24M34 45l2 14-8 5 19 13 19-13-7-5-1-18"/>
 <path fill="#311719" opacity=".52" d="M35 53l2 9 18 7 7-7-4-10Z"/>
 <path stroke="${color}" stroke-width="3" fill="none" d="M22 66 16 88m58-22 6 22M29 63q17 27 37 0"/>
 <path fill="${skin}" d="m29 34-3 1 3 10 4 1 4 9 10 6 9-2 9-11 5-24-11-9-24 3Z"/>
 <path fill="#451920" opacity=".37" d="m29 33 11-2 3 12 4 8-1 6 7 4-8-1-12-14-4-2Z"/>
 <path fill="${hair}" d="m28 34-4-12 5-11 8-1 3-6 14 2 10-1 8 11-3 12-25-3-7 3-2 10Z"/>
 ${curls ? Array.from({ length: 7 }, (_, i) => `<circle cx="${30 + i * 6}" cy="${10 + (i % 2) * 4}" r="8" fill="${hair}"/>`).join('') : ''}
 ${name === 'Paul' ? '' : `<path fill="${color}" d="M26 23q18-5 44 0v7q-20-4-42 0Z"/>`}
 <path fill="#24191b" d="m41 33 12 2v3l-11-2zm17 2 8-2-1 3-7 2zm-6 10 4-6 1 7zm-4 6 11-1-2 2h-8Z"/>
 <path fill="#fff" d="m44 38 7 1-3 1zm15 1 5-2-2 3Z"/>
 ${name === 'Tim' ? `<path fill="${hair}" d="M35 47 50 55l13-5-6 11-11 2-9-8Z"/>` : ''}</svg>`
}
export function menu(select: (p: Player) => void) {
  const buttons = roster.map((p, i) => {
    const b = document.createElement('button')
    b.innerHTML = portrait(p) + '<strong>' + p.name + '</strong><span>' + p.position + '</span>'
    b.style.setProperty('--tone', p.color)
    b.onclick = () => {
      document.body.style.setProperty('--accent', p.color)
      for (const button of buttons) button.setAttribute('aria-pressed', String(b === button))
      el('name').textContent = p.name
      el('name').style.fontSize = i === 1 ? 'var(--long-name)' : ''
      el('role').innerHTML = '<b>' + p.position + '</b>' + p.role
      el('alias').textContent = p.title
      el('ovr').innerHTML = p.ovr + '<small>OVR</small>'
      el('stats').innerHTML = labels
        .map(
          (label, k) =>
            `<div>${label}<span><i style="width:${p.stats[k]}%"></i></span><b>${p.stats[k]}</b></div>`,
        )
        .join('')
      select(p)
    }
    el('list').append(b)
    return b
  })
  buttons[0].click()
}
// A seeded, dry-brush screen print. Draw once per selection or resize.
export function paint(canvas: HTMLCanvasElement, color: string) {
  const w = (canvas.width = 1600),
    h = (canvas.height = 1000)
  const ctx = canvas.getContext('2d')!
  let seed = 5
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const g = ctx.createRadialGradient(800, 500, 40, 800, 540, 810)
  g.addColorStop(0, '#38383d')
  g.addColorStop(0.58, '#191a1d')
  g.addColorStop(1, '#0c0d0f')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#08090c'
  for (let i = 0; i < 120; i++) {
    const x = rand() * w,
      y = 550 + rand() * 245
    ctx.globalAlpha = 0.22
    ctx.fillRect(x, y, rand() * 85, 870 - y)
    if (i % 3 === 0) ctx.fillRect(x + 8, y - 44, 3, 44)
  }
  ctx.save()
  ctx.translate(764, 490)
  ctx.transform(0.9, -0.28, -0.42, 1, 0, 0)
  ctx.fillStyle = color
  for (let i = 0; i < 350; i++) {
    const x = rand() * 425 - 212,
      y = -390 + rand() * 150
    ctx.globalAlpha = 0.36 + rand() * 0.63
    ctx.fillRect(x, y, rand() * 22, 520 + rand() * 233)
  }
  for (let i = 0; i < 2400; i++) {
    const x = (rand() - 0.5) * 600
    ctx.globalAlpha = rand() * 0.85
    ctx.fillRect(x, -490 + rand() * 900, rand() * 4, rand() * rand() * 108)
  }
  for (let i = 0; i < 6400; i++) {
    ctx.fillStyle = i % 4 ? '#131416' : color
    ctx.globalAlpha = rand() * 0.82
    ctx.fillRect(rand() * 720 - 360, rand() * 920 - 450, rand() * 3, rand() * rand() * 43)
  }
  ctx.restore()
  ctx.fillStyle = '#0c0d0f'
  for (let i = 0; i < 12000; i++) {
    const x = rand() * 820 + 365,
      y = rand() * 720 + 110
    ctx.globalAlpha = rand() * 0.9
    ctx.beginPath()
    ctx.arc(x, y, rand() ** 7 * 3 + 0.25, 0, 7)
    ctx.fill()
  }
  ctx.globalAlpha = 1
  const fade = ctx.createLinearGradient(0, 730, 0, 960)
  fade.addColorStop(0, '#10111400')
  fade.addColorStop(0.55, '#151518ed')
  fade.addColorStop(1, '#0e0e10')
  ctx.fillStyle = fade
  ctx.fillRect(0, 730, w, 270)
  for (let i = 0; i < 155000; i++) {
    ctx.fillStyle = i % 2 ? '#ffffff0d' : '#00000026'
    ctx.fillRect(rand() * w, rand() * h, rand() * 2, rand() * 2)
  }
}
