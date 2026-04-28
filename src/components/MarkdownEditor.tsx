'use client'

import dynamic from 'next/dynamic'
import { Theme } from '@/hooks/useTheme'

const MDEditor = dynamic(() => import('@uiw/react-md-editor'), { ssr: false })

interface MarkdownEditorProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  height?: number
  theme?: Theme
}

export default function MarkdownEditor({
  value,
  onChange,
  placeholder = '마크다운으로 내용을 입력하세요',
  height = 280,
  theme = 'light',
}: MarkdownEditorProps) {
  return (
    <div data-color-mode={theme}>
      <MDEditor
        value={value}
        onChange={v => onChange(v ?? '')}
        height={height}
        preview="live"
        visibleDragbar={false}
        textareaProps={{ placeholder }}
        previewOptions={{ disallowedElements: ['style', 'script'] }}
      />
    </div>
  )
}
