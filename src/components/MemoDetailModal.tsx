'use client'

import { useEffect, useId, useState } from 'react'
import { summarizeMemoAction } from '@/app/actions/memos'
import { Memo, MEMO_CATEGORIES } from '@/types/memo'
import MarkdownContent from './MarkdownContent'

interface MemoDetailModalProps {
  memo: Memo | null
  onClose: () => void
  onEdit: (memo: Memo) => void
  onDelete: (id: string) => boolean | void | Promise<boolean | void>
}

export default function MemoDetailModal({
  memo,
  onClose,
  onEdit,
  onDelete,
}: MemoDetailModalProps) {
  const titleId = useId()
  const [summary, setSummary] = useState('')
  const [summaryError, setSummaryError] = useState('')
  const [isSummarizing, setIsSummarizing] = useState(false)

  useEffect(() => {
    if (!memo) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [memo, onClose])

  useEffect(() => {
    setSummary('')
    setSummaryError('')
    setIsSummarizing(false)
  }, [memo?.id])

  if (!memo) return null

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getCategoryColor = (category: string) => {
    const colors = {
      personal: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
      work: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
      study: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300',
      idea: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300',
      other: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
    }
    return colors[category as keyof typeof colors] || colors.other
  }

  const handleDelete = async () => {
    if (window.confirm('정말로 이 메모를 삭제하시겠습니까?')) {
      const result = await onDelete(memo.id)
      if (result !== false) {
        onClose()
      }
    }
  }

  const handleEdit = () => {
    onEdit(memo)
    onClose()
  }

  const handleSummarize = async () => {
    setIsSummarizing(true)
    setSummaryError('')
    setSummary('')

    try {
      const memoSummary = await summarizeMemoAction(memo.title, memo.content)
      setSummary(memoSummary)
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : '메모 요약 중 오류가 발생했습니다.'
      setSummaryError(message)
    } finally {
      setIsSummarizing(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg bg-white shadow-xl dark:bg-gray-800"
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="flex items-start justify-between gap-4 border-b border-gray-200 px-6 py-4 dark:border-gray-700">
          <h2
            id={titleId}
            className="text-lg font-semibold text-gray-900 dark:text-white"
          >
            메모 상세
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:text-gray-500 dark:hover:bg-gray-700 dark:hover:text-gray-300"
            aria-label="닫기"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <h3 className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
            {memo.title}
          </h3>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2 py-1 text-xs font-medium ${getCategoryColor(memo.category)}`}
            >
              {MEMO_CATEGORIES[memo.category as keyof typeof MEMO_CATEGORIES] ||
                memo.category}
            </span>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              수정 {formatDate(memo.updatedAt)}
            </span>
            <span className="text-xs text-gray-400 dark:text-gray-600">·</span>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              작성 {formatDate(memo.createdAt)}
            </span>
          </div>

          <div className="mb-5 rounded-lg border border-blue-100 bg-blue-50 p-4 dark:border-blue-900/50 dark:bg-blue-950/30">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-200">
                  AI 메모 요약
                </h4>
                <p className="mt-1 text-xs text-blue-700 dark:text-blue-300">
                  Gemini가 현재 메모의 핵심 내용을 짧게 정리합니다.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSummarize}
                disabled={isSummarizing}
                className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400 dark:disabled:bg-blue-900"
              >
                {isSummarizing ? '요약 중...' : summary ? '다시 요약하기' : '요약하기'}
              </button>
            </div>

            {summary && (
              <div className="mt-4 rounded-md bg-white p-3 text-sm leading-relaxed text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                <MarkdownContent content={summary} />
              </div>
            )}

            {summaryError && (
              <p className="mt-3 text-sm text-red-600 dark:text-red-400">
                {summaryError}
              </p>
            )}
          </div>

          <MarkdownContent content={memo.content} className="mb-6" />
          {memo.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {memo.tags.map((tag, index) => (
                <span
                  key={index}
                  className="rounded-md bg-gray-100 px-2 py-1 text-xs text-gray-600 dark:bg-gray-700 dark:text-gray-400"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-3 border-t border-gray-200 px-6 py-4 dark:border-gray-700">
          <button
            type="button"
            onClick={handleEdit}
            className="inline-flex flex-1 items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800 sm:flex-none sm:min-w-[100px]"
          >
            편집
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex flex-1 items-center justify-center rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 dark:border-red-800 dark:bg-transparent dark:text-red-400 dark:hover:bg-red-900/30 dark:focus:ring-offset-gray-800 sm:flex-none sm:min-w-[100px]"
          >
            삭제
          </button>
        </div>
      </div>
    </div>
  )
}
