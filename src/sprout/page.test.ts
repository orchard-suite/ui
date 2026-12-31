import { expect, test } from 'bun:test'
import { pageRefOf } from './page'

test('a page says which addresses it opens, in words, and names the app\'s own pages', () => {
  const decl = { things: [], acts: ['open' as const], opens: '/items/<id> an item' }
  const acts = (places?: string[]) => pageRefOf('/', 'Home', { ...decl, ...(places ? { places } : {}) }, '', null).acts
  expect(acts()).toEqual([{ act: 'open', says: '/items/<id> an item' }])
  expect(acts(['/reports', '/map'])).toEqual([{ act: 'open', says: '/items/<id> an item', targets: ['/reports', '/map'] }])
})
