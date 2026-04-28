import type { Memo } from '@/types/memo'
import type { Tables } from '@/types/database.types'

export type MemoRow = Tables<'memos'>

export const mapMemoRowToMemo = (row: MemoRow): Memo => ({
  id: row.id,
  title: row.title,
  content: row.content,
  category: row.category,
  tags: row.tags,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})
