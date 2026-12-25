export const scenes = [
  { name: 'Afterglow', id: 'afterglow', location: 'Lake Como', east: 0.215, shore: 0.091, span: 0.87, sky: '#594468', water: '#281c2c', stone: '#785150', light: '#ffb35c' },
  { name: 'Midnight Rain', id: 'nocturne', location: 'Hudson River', east: 0.182, shore: 0.122, span: 0.385, sky: '#070e2b', water: '#0d1a31', stone: '#36476e', light: '#ffba77' },
  { name: 'Northern Lights', id: 'boreal', location: 'Lofoten', east: 0.206, shore: 0.122, span: 0.67, sky: '#081227', water: '#071c28', stone: '#24525e', light: '#ffb66e' },
  { name: 'First Bloom', id: 'sakura', location: 'Lake Kawaguchi', east: 0.205, shore: 0.116, span: 0.512, sky: '#658bcd', water: '#28334b', stone: '#94798d', light: '#ffc488' },
] as const

export function wrapIndex(index: number) {
  return ((index % scenes.length) + scenes.length) % scenes.length
}

export function sceneImage(index: number, east = false) {
  return `./horizons/${scenes[index].id}${east ? '-east' : ''}.webp`
}
