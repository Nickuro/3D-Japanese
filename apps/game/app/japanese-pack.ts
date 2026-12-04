import { vocabularySchema } from '@room/schemas'
import audioVocabulary from '../../../content/audio/vocabulary.json'
import { appPath } from './app-path'

export async function loadEntry(conceptId: string, version: number, baseURL = '/') {
  const response = await fetch(appPath(baseURL, `/packs/ja-fixture-${version}.json`))
  if (!response.ok) throw new Error(`Japanese pack request failed (HTTP ${response.status})`)
  const result = vocabularySchema.safeParse(await response.json())
  if (!result.success) {
    throw new Error(result.error.issues.map(issue => `${issue.path.join('.')} · ${issue.message}`).join('\n'))
  }
  const supplemental = version === 2 && !result.data.concepts.some(c => c.id === conceptId)
  const data = supplemental ? vocabularySchema.parse(audioVocabulary) : result.data
  const pack = data.packs.find(p => p.targetLanguage === 'ja' &&
    (supplemental || (p.id === 'ja-fixture' && p.version === version)))
  const sense = pack?.senses.find(s => s.conceptId === conceptId && s.preferred)
  const lexeme = pack?.lexemes.find(l => l.id === sense?.lexemeId)
  const gloss = pack?.glosses.find(g => g.senseId === sense?.id && g.language === 'en')
  const concept = data.concepts.find(c => c.id === conceptId)
  if (!concept || !pack || !sense || !lexeme || !gloss) throw new Error(`ja-fixture@${version} is missing the Japanese entry for ${conceptId} or its English gloss.`)
  return { concept, pack: pack.id, version: pack.version, sense, lexeme, gloss: gloss.text }
}
