import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const allowed = {
  schemas: [], world: ['schemas'], physics: ['schemas'], rendering: ['schemas'],
  interaction: ['schemas', 'physics'], runtime: ['schemas', 'world', 'rendering', 'physics', 'interaction']
}
const failures = []
for (const owner of Object.keys(allowed)) {
  const root = path.resolve('packages', owner)
  const src = path.join(root, 'src')
  for (const name of fs.readdirSync(src, { recursive: true }).filter(n => n.endsWith('.ts'))) {
    const file = path.join(src, name)
    const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true)
    function visit(node) {
      const moduleCall = ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
      const arg = node.moduleSpecifier ?? (moduleCall && node.arguments[0])
      if (arg && ts.isStringLiteral(arg)) {
        const spec = arg.text
        const cross = spec.startsWith('@room/') && !allowed[owner].includes(spec.slice(6))
        const escaped = spec.startsWith('.') && !path.resolve(path.dirname(file), spec).startsWith(root + path.sep)
        if (cross || escaped || /^(vue|nuxt|@supabase)(\/|$)/.test(spec) || (['schemas','world'].includes(owner) && spec.startsWith('@babylonjs/'))) failures.push(file + ' imports ' + spec)
      }
      ts.forEachChild(node, visit)
    }
    visit(source)
  }
}
if (failures.length) { console.error(failures.join('\n')); process.exitCode = 1 }
