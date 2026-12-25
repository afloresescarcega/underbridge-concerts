import { icon, type Icon } from './icons'

export function byId<T extends HTMLElement = HTMLElement>(id: string) {
  const element = document.getElementById(id)
  if (!element) throw new Error(`Element #${id} is missing`)
  return element as T
}

export function labelButton(id: string, glyph: Icon, label: string, shortcut = '') {
  const button = byId(id)
  if (button.dataset.icon !== glyph) {
    button.innerHTML = icon(glyph)
    button.dataset.icon = glyph
  }
  button.ariaLabel = label
  button.title = shortcut ? `${label} (${shortcut})` : label
}

let messageTimer: ReturnType<typeof setTimeout>
export function notify(text: string, duration = 5000) {
  const status = byId('status')
  status.textContent = text
  clearTimeout(messageTimer)
  messageTimer = setTimeout(() => { status.textContent = '' }, duration)
}

export function openPanel(id: string, trigger: string) {
  const dialog = byId<HTMLDialogElement>(id)
  const button = byId(trigger)
  dialog.showModal()
  button.ariaExpanded = 'true'
  dialog.onclose = () => { button.ariaExpanded = 'false' }
}

export function setupDialogs() {
  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.querySelector('button.close')?.addEventListener('click', () => dialog.close())
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return
      const rect = dialog.getBoundingClientRect()
      const { clientX: x, clientY: y } = event
      if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) dialog.close()
    })
  }
  byId('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href)
      byId('copy').lastElementChild!.textContent = 'Link copied'
    } catch {
      byId('xr-detail').textContent = location.href
      byId('xr-detail').classList.add('selectable')
    }
  }
}
