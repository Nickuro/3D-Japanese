import type { loadEntry } from './japanese-pack'

interface ReadingSetting { showReading: boolean }
interface StudyNote { senseId: string; packId: string; packVersion: number; text: string }
interface StudyChanges { setting?: ReadingSetting; note?: StudyNote }

function openGuestDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('room-guest', 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('settings')
      request.result.createObjectStore('learning')
    }
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
  })
}

function completion(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error ?? new Error('Local transaction aborted'))
  })
}

export async function readStudy(senseId: string) {
  const db = await openGuestDatabase()
  try {
    const tx = db.transaction(['settings', 'learning'])
    const setting = tx.objectStore('settings').get('reading')
    const note = tx.objectStore('learning').get(senseId)
    await completion(tx)
    return { setting: setting.result as ReadingSetting | undefined, note: note.result as StudyNote | undefined }
  } finally { db.close() }
}

export async function saveStudy(changes: StudyChanges) {
  const db = await openGuestDatabase()
  try {
    const tx = db.transaction(['settings', 'learning'], 'readwrite')
    if (changes.setting) tx.objectStore('settings').put(changes.setting, 'reading')
    if (changes.note) tx.objectStore('learning').put(changes.note, changes.note.senseId)
    await completion(tx)
  } finally { db.close() }
}
type VocabularyEntry = Awaited<ReturnType<typeof loadEntry>>
export interface Discovery {
  schemaVersion: 1
  discoveredAt: string
  entry: VocabularyEntry
}

// Study notes have string keys. Tuple keys isolate discoveries in the v1 learning store.
export async function readDiscoveries(): Promise<Discovery[]> {
  const db = await openGuestDatabase()
  try {
    const tx = db.transaction('learning')
    const range = IDBKeyRange.bound(['discovery'], ['discovery', []], false, true)
    const records = tx.objectStore('learning').getAll(range)
    await completion(tx)
    return (records.result as Discovery[]).sort((a,b) => a.discoveredAt.localeCompare(b.discoveredAt))
  } finally { db.close() }
}

export async function saveDiscovery(record: Discovery): Promise<Discovery> {
  const db = await openGuestDatabase()
  try {
    const tx = db.transaction('learning', 'readwrite')
    const store = tx.objectStore('learning')
    const { language, id } = record.entry.lexeme
    const key = ['discovery', language, id]
    const previous = store.get(key)
    previous.onsuccess = () => {
      if (!previous.result) store.add(record, key)
    }
    await completion(tx)
    return previous.result ?? record
  } finally { db.close() }
}
