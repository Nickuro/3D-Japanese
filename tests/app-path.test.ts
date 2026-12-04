import { expect, it } from 'vitest'
import { appPath } from '../apps/game/app/app-path'

it('keeps root deployments unchanged', () => {
  expect(appPath('/', '/fixtures/manifest.json')).toBe('/fixtures/manifest.json')
})

it('prefixes app resources with the Pages project path', () => {
  expect(appPath('/3D-Japanese/', '/fixtures/manifest.json')).toBe('/3D-Japanese/fixtures/manifest.json')
  expect(appPath('/3D-Japanese', '/pronunciation/catalog.json')).toBe('/3D-Japanese/pronunciation/catalog.json')
})
