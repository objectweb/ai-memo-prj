'use server'

import { GoogleGenAI } from '@google/genai'
import { revalidatePath } from 'next/cache'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { mapMemoRowToMemo } from '@/lib/memos'
import type { Memo, MemoFormData } from '@/types/memo'
import type { TablesInsert, TablesUpdate } from '@/types/database.types'

const MODEL_NAME = 'gemini-2.5-flash-lite'

const normalizeMemoFormData = (formData: MemoFormData): MemoFormData => ({
  title: formData.title.trim(),
  content: formData.content.trim(),
  category: formData.category,
  tags: formData.tags
    .map(tag => tag.trim())
    .filter((tag, index, tags) => tag && tags.indexOf(tag) === index),
})

const validateMemoFormData = (formData: MemoFormData) => {
  if (!formData.title || !formData.content) {
    throw new Error('제목과 내용을 모두 입력해주세요.')
  }
}

const createPrompt = (title: string, content: string) => `다음 메모를 한국어로 요약해주세요.

요약 기준:
- 3줄 이내로 핵심만 요약
- 핵심 할 일이나 결정사항이 있으면 마지막 줄에 "할 일/결정:"으로 추가
- 원문에 없는 사실은 추가하지 않음
- 마크다운 문법은 의미 중심으로 해석

제목:
${title}

내용:
${content}`

export const getMemosAction = async (): Promise<Memo[]> => {
  const supabase = createSupabaseServerClient()
  const { data, error } = await supabase
    .from('memos')
    .select('*')
    .order('updated_at', { ascending: false })

  if (error) {
    throw new Error(`메모를 불러오지 못했습니다: ${error.message}`)
  }

  return data.map(mapMemoRowToMemo)
}

export const createMemoAction = async (
  formData: MemoFormData
): Promise<Memo> => {
  const normalizedFormData = normalizeMemoFormData(formData)
  validateMemoFormData(normalizedFormData)

  const memoInsert: TablesInsert<'memos'> = {
    title: normalizedFormData.title,
    content: normalizedFormData.content,
    category: normalizedFormData.category,
    tags: normalizedFormData.tags,
  }

  const supabase = createSupabaseServerClient()
  const { data, error } = await supabase
    .from('memos')
    .insert(memoInsert)
    .select()
    .single()

  if (error) {
    throw new Error(`메모를 생성하지 못했습니다: ${error.message}`)
  }

  revalidatePath('/')
  return mapMemoRowToMemo(data)
}

export const updateMemoAction = async (
  id: string,
  formData: MemoFormData
): Promise<Memo> => {
  const normalizedFormData = normalizeMemoFormData(formData)
  validateMemoFormData(normalizedFormData)

  const memoUpdate: TablesUpdate<'memos'> = {
    title: normalizedFormData.title,
    content: normalizedFormData.content,
    category: normalizedFormData.category,
    tags: normalizedFormData.tags,
  }

  const supabase = createSupabaseServerClient()
  const { data, error } = await supabase
    .from('memos')
    .update(memoUpdate)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw new Error(`메모를 수정하지 못했습니다: ${error.message}`)
  }

  revalidatePath('/')
  return mapMemoRowToMemo(data)
}

export const deleteMemoAction = async (id: string): Promise<void> => {
  const supabase = createSupabaseServerClient()
  const { error } = await supabase.from('memos').delete().eq('id', id)

  if (error) {
    throw new Error(`메모를 삭제하지 못했습니다: ${error.message}`)
  }

  revalidatePath('/')
}

export const clearMemosAction = async (): Promise<void> => {
  const supabase = createSupabaseServerClient()
  const { error } = await supabase.from('memos').delete().not('id', 'is', null)

  if (error) {
    throw new Error(`메모를 모두 삭제하지 못했습니다: ${error.message}`)
  }

  revalidatePath('/')
}

export const summarizeMemoAction = async (
  title: string,
  content: string
): Promise<string> => {
  const apiKey = process.env.GEMINI_API_KEY

  if (!apiKey) {
    throw new Error('GEMINI_API_KEY 환경 변수가 설정되어 있지 않습니다.')
  }

  const trimmedTitle = title.trim()
  const trimmedContent = content.trim()

  if (!trimmedTitle || !trimmedContent) {
    throw new Error('요약할 메모 제목과 내용이 필요합니다.')
  }

  const ai = new GoogleGenAI({ apiKey })
  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: createPrompt(trimmedTitle, trimmedContent),
  })

  const summary = response.text?.trim()

  if (!summary) {
    throw new Error('Gemini가 요약 결과를 반환하지 않았습니다.')
  }

  return summary
}
