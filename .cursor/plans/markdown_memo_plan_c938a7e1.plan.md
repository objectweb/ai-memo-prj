---
name: markdown memo plan
overview: 메모 작성/편집 폼에 마크다운 편집기를 도입하고, 저장된 content 문자열을 상세 보기에서 마크다운으로 렌더링하는 계획입니다. 기존 LocalStorage 데이터 구조는 유지해 마이그레이션 없이 진행합니다.
todos:
  - id: add-markdown-deps
    content: 마크다운 편집/렌더링 라이브러리 의존성 추가
    status: completed
  - id: create-markdown-components
    content: 동적 로드 MarkdownEditor와 MarkdownContent 컴포넌트 설계
    status: completed
  - id: replace-form-textarea
    content: MemoForm 내용 입력을 마크다운 편집기로 교체
    status: completed
  - id: render-detail-markdown
    content: MemoDetailModal 상세 내용을 마크다운으로 렌더링
    status: completed
  - id: verify-markdown-feature
    content: lint/build 및 주요 마크다운 문법 수동 검증
    status: completed
isProject: false
---

# 메모 마크다운 기능 도입 계획

## 라이브러리 선택

권장 조합은 `@uiw/react-md-editor` + 필요 시 `react-markdown`/`remark-gfm`입니다.

- `@uiw/react-md-editor`: Context7 문서 기준 Next.js에서는 `dynamic(..., { ssr: false })`로 로드하며, `value`, `onChange`, `preview="live"`, `height`, `textareaProps`, `previewOptions` 등을 제공해 현재 `MemoForm`의 `textarea`를 대체하기 좋습니다.
- `remark-gfm`: 표, 체크박스, 취소선, 자동 링크 같은 GitHub Flavored Markdown을 지원합니다. Context7의 `react-markdown` 문서에서도 `remarkPlugins={[remarkGfm]}` 방식이 공식 예시로 제시됩니다.
- `react-markdown`: 상세 보기 렌더링을 더 작고 통제 가능하게 만들고 싶을 때 사용합니다. 기본적으로 raw HTML을 직접 렌더링하지 않는 방향이므로 사용자 입력 렌더링에 보수적입니다.

이 프로젝트에서는 편집기에 `@uiw/react-md-editor`를 사용하고, 상세 보기에는 `react-markdown` + `remark-gfm`을 쓰는 구성을 추천합니다. 편집기는 UX가 풍부하고, 상세 렌더링은 보안과 스타일 제어가 단순해집니다.

## 구현 범위

- [`package.json`](package.json)에 `@uiw/react-md-editor`, `react-markdown`, `remark-gfm` 의존성을 추가합니다.
- [`src/app/layout.tsx`](src/app/layout.tsx) 또는 전역 스타일 진입점에서 `@uiw/react-md-editor/markdown-editor.css`, `@uiw/react-markdown-preview/markdown.css`를 로드합니다.
- [`src/components/MemoForm.tsx`](src/components/MemoForm.tsx)의 내용 입력 `textarea`를 동적 import한 `MDEditor`로 교체합니다.
- [`src/components/MemoDetailModal.tsx`](src/components/MemoDetailModal.tsx)의 `memo.content` 일반 텍스트 출력부를 마크다운 렌더러 컴포넌트로 교체합니다.
- 선택적으로 [`src/components/MemoItem.tsx`](src/components/MemoItem.tsx)는 카드 미리보기를 기존처럼 plain text로 유지합니다. 카드에서 마크다운까지 렌더링하면 목록 성능과 레이아웃 예측성이 떨어질 수 있습니다.

## 구현 방식

1. `MarkdownEditor` 또는 `MarkdownContent` 같은 작은 컴포넌트를 분리합니다.
   - `MarkdownEditor`: `@uiw/react-md-editor`를 `next/dynamic`으로 불러오고 `value`, `onChange`를 감싼 컴포넌트입니다.
   - `MarkdownContent`: `react-markdown`과 `remark-gfm`으로 저장된 문자열을 렌더링합니다.

2. `MemoForm`의 상태 구조는 유지합니다.
   - 현재 `MemoFormData.content`는 `string`이므로 DB/LocalStorage 마이그레이션 없이 그대로 마크다운 원문을 저장합니다.
   - `onChange`에서 `value ?? ''`를 사용해 `undefined` 가능성을 제거합니다.

3. 상세 모달 렌더링을 교체합니다.
   - 현재 `whitespace-pre-wrap` 텍스트 블록을 `MarkdownContent`로 바꿉니다.
   - 링크는 새 탭으로 열고 `rel="noopener noreferrer"`를 적용합니다.
   - raw HTML 렌더링은 기본 비활성으로 둡니다. 필요해지기 전에는 `rehype-raw`를 넣지 않습니다.

4. 스타일을 Tailwind와 최소 CSS로 정리합니다.
   - 에디터 컨테이너는 `data-color-mode="light"`를 지정해 현재 밝은 UI와 맞춥니다.
   - 마크다운 본문은 `prose` 플러그인이 없으므로 `components` 옵션으로 `h1`, `h2`, `p`, `ul`, `code`, `pre`, `a`, `table` 정도만 Tailwind 클래스를 부여합니다.

5. 검증합니다.
   - `npm run lint`
   - `npm run build`
   - 수동 확인: 새 메모 작성, 기존 메모 편집, 상세 보기에서 제목/목록/체크박스/표/링크/코드블록 렌더링 확인

## 주요 설계 결정

- 저장 데이터는 HTML이 아니라 마크다운 원문입니다. 이렇게 해야 검색, 편집, 기존 LocalStorage 데이터 호환이 단순합니다.
- 상세 보기에서 raw HTML은 렌더링하지 않습니다. 메모가 사용자 입력이므로 기본 보안 모델을 보수적으로 유지합니다.
- 이미지 업로드, Mermaid, KaTeX 같은 확장은 이번 단계에 포함하지 않습니다. 메모 앱의 현재 규모에서는 텍스트 중심 GFM이 적절합니다.