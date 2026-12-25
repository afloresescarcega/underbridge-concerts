const shapes = {
  headset: '<path d="M2 12.6c.3-3.7 1-5 3.2-5.9C6.8 6 9.3 6 12 6s5.2 0 6.8.7c2.2.9 2.9 2.2 3.2 5.9.2 3.3-1.2 5.6-4 5.6-2.5 0-3.9-2.8-6-2.8s-3.5 2.8-6 2.8c-2.8 0-4.2-2.3-4-5.6Z"/>',
  gallery: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  shrink: '<path d="M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4"/>',
  previous: '<path fill="currentColor" stroke="none" d="M5 5.75a1.25 1.25 0 0 1 2.5 0v12.5a1.25 1.25 0 0 1-2.5 0zm4.1 7.49a1.49 1.49 0 0 1 0-2.48l8.7-5.63c1-.66 2.3.05 2.3 1.25v11.24c0 1.2-1.3 1.91-2.3 1.25z"/>',
  next: '<path fill="currentColor" stroke="none" d="M19 5.75a1.25 1.25 0 0 0-2.5 0v12.5a1.25 1.25 0 0 0 2.5 0zm-4.1 7.49a1.49 1.49 0 0 0 0-2.48L6.2 5.13c-1-.66-2.3.05-2.3 1.25v11.24c0 1.2 1.3 1.91 2.3 1.25z"/>',
  play: '<path fill="currentColor" stroke="none" d="M6 4.85C6 3.4 7.57 2.5 8.83 3.25l11.58 7.14c1.2.74 1.2 2.48 0 3.22L8.83 20.75C7.57 21.5 6 20.6 6 19.15z"/>',
  pause: '<g fill="currentColor" stroke="none"><rect x="5.5" y="4" width="4.5" height="16" rx="1.3"/><rect x="14" y="4" width="4.5" height="16" rx="1.3"/></g>',
  volume: '<path d="M11.4 4.8 6.5 9H3v6h3.5l4.9 4.2zm4.2 4.4a4.1 4.1 0 0 1 0 5.6M18.7 6a8.5 8.5 0 0 1 0 12"/>',
  muted: '<path d="M11.4 4.8 6.5 9H3v6h3.5l4.9 4.2zM16 9.5l5 5m0-5-5 5"/>',
  sliders: '<path d="M3 6h5m4.5 0H21M3 12h10.5m4.5 0h3M3 18h3m4.5 0H21"/><circle cx="10" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-3 5-5 3 3-5z"/>',
  check: '<path d="m5 12 4.5 4.5L19.5 7"/>',
  link: '<path d="m9 15 6-6M11 5l1.6-1.6a5.6 5.6 0 0 1 8 8L19 13M5 11l-1.6 1.6a5.6 5.6 0 1 0 8 8L13 19"/>',
  loading: '<path d="M12 3a9 9 0 1 1-9 9"/>',
}

export type Icon = keyof typeof shapes

export function icon(name: Icon) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${shapes[name]}</svg>`
}

export function paintIcons() {
  for (const node of document.querySelectorAll<HTMLElement>('[data-icon]')) {
    node.innerHTML = icon(node.dataset.icon as Icon)
  }
}
