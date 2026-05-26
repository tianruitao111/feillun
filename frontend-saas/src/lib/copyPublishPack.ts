import type { SaasNote } from '@/lib/types'
import { parseNoteTopics } from '@/components/XhsNotePreview'

export function buildPublishPackText(note: SaasNote): string {
  const topics = parseNoteTopics(note.topics)
  const topicLine = topics.map(t => `#${t}`).join(' ')
  const imageLines = (note.pages || [])
    .filter(p => p.imageUrl)
    .map((p, i) => `配图${i + 1}: ${p.imageUrl}`)
  return [
    `【标题】${note.title}`,
    '',
    '【正文】',
    note.content,
    '',
    topicLine ? `【话题】${topicLine}` : '',
    imageLines.length ? ['', '【配图链接】', ...imageLines].join('\n') : '',
  ].filter(Boolean).join('\n')
}

export async function copyPublishPack(note: SaasNote): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(buildPublishPackText(note))
    return true
  } catch {
    return false
  }
}
