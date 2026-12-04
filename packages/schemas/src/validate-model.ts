import type {AssetManifest} from './assets.ts'

type Node = {name: string, mesh?: number, children?: number[]}
type Document = {nodes: Node[], meshes: {primitives: {material: number, attributes: {POSITION?: number}}[]}[], materials: {name: string}[], accessors: {count: number}[]}

export async function validateModel(asset: AssetManifest, bytes: ArrayBuffer) {
  function fail(field: string, reason: string): never {
    throw Error(asset.id + '@' + asset.version + ' ' + field + ': ' + reason)
  }
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  if (Array.from(digest, n => n.toString(16).padStart(2, '0')).join('') !== asset.sha256)
    fail('sha256', 'GLB digest mismatch')
  const view = new DataView(bytes)
  if (bytes.byteLength < 20 || view.getUint32(0,true) !== 0x46546c67 || view.getUint32(4,true) !== 2 ||
      view.getUint32(8,true) !== bytes.byteLength || view.getUint32(16,true) !== 0x4e4f534a)
    fail('model', 'invalid GLB header')
  let doc: Document
  try {
    doc = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,view.getUint32(12,true))))
  } catch { return fail('model', 'invalid GLB JSON chunk') }
  function node(name: string, field: string) {
    const matches = doc.nodes?.filter(n => n.name === name)
    if (matches?.length !== 1) return fail(field, 'unresolved node ' + name)
    return matches[0]!
  }
  function geometry(name: string, field: string) {
    const index = node(name, field).mesh
    const primitives = index === undefined ? undefined : doc.meshes?.[index]?.primitives
    if (!primitives?.length || !primitives.every(p => (doc.accessors?.[p.attributes?.POSITION ?? -1]?.count ?? 0) > 0))
      return fail(field, 'missing geometry on ' + name)
    return primitives
  }
  node('ROOT','model')
  node(asset.pivot,'pivot')
  asset.meshes.forEach((mesh,i) => {
    const primitives = geometry(mesh.node, 'meshes.' + i + '.node')
    if (!primitives.every(p => doc.materials?.[p.material]?.name === 'MAT_' + mesh.profile))
      fail('meshes.' + i + '.profile', 'invalid material on ' + mesh.node)
  })
  asset.colliders.forEach((c,i) => geometry(c.node, 'colliders.' + i + '.node'))
  asset.parts.forEach((part,i) => {
    const field = 'parts.' + i + '.'
    const moving = node(part.node, field + 'node')
    if (!node(part.pivot,field + 'pivot').children?.includes(doc.nodes.indexOf(moving)))
      fail(field + 'pivot', 'invalid joint hierarchy')
    if (!moving.children?.includes(doc.nodes.indexOf(node(part.collider,field + 'collider'))))
      fail(field + 'collider', 'invalid joint hierarchy')
  })
}
