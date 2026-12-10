import React from 'react'
import styles from './RichContent.module.css'

interface RichContentProps {
  content: string
  variant?: 'theme' | 'adminPreview'
}

// Renderiza formato inline seguro (**negrita**, *cursiva*, `código`, [texto](url)) sin dangerouslySetInnerHTML
function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const tokenRegex =
    /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\((?:https?:\/\/|\/)[^)]+\)|\*[^*]+\*)/g
  const parts = text.split(tokenRegex)

  return parts.map((part, idx) => {
    const key = `${keyPrefix}-in-${idx}`
    if (!part) return null

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={key} className={styles.strong}>
          {part.slice(2, -2)}
        </strong>
      )
    }

    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={key} className={styles.inlineCode}>
          {part.slice(1, -1)}
        </code>
      )
    }

    if (part.startsWith('[') && part.includes('](') && part.endsWith(')')) {
      const closeBracket = part.indexOf('](')
      const label = part.slice(1, closeBracket)
      const url = part.slice(closeBracket + 2, -1)
      return (
        <a
          key={key}
          href={url}
          target={url.startsWith('http') ? '_blank' : undefined}
          rel={url.startsWith('http') ? 'noopener noreferrer' : undefined}
          className={styles.link}
        >
          {label}
        </a>
      )
    }

    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={key} className={styles.em}>
          {part.slice(1, -1)}
        </em>
      )
    }

    return <React.Fragment key={key}>{part}</React.Fragment>
  })
}

function splitTableCells(row: string): string[] {
  const trimmed = row.trim().replace(/^\|/, '').replace(/\|$/, '')
  return trimmed.split('|').map((cell) => cell.trim())
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim()
  if (!trimmed.includes('|') || !trimmed.includes('-')) return false
  const cells = splitTableCells(trimmed)
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c))
}

export default function RichContent({
  content,
  variant = 'theme',
}: RichContentProps) {
  const lines = content.replace(/\r\n/g, '\n').split('\n')
  const elements: React.ReactNode[] = []
  let i = 0

  while (i < lines.length) {
    const rawLine = lines[i]
    const trimmed = rawLine.trim()

    // Línea vacía
    if (!trimmed) {
      i++
      continue
    }

    // 1. Bloque de código ```
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i])
        i++
      }
      if (i < lines.length) i++ // saltar cierre ```
      elements.push(
        <pre key={`code-${i}`} className={styles.codeBlock}>
          <code>{codeLines.join('\n')}</code>
        </pre>
      )
      continue
    }

    // 2. Tabla Markdown (fila de cabecera + fila separadora |---|---|)
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = splitTableCells(trimmed)
      i += 2
      const bodyRows: string[][] = []

      while (i < lines.length && lines[i].trim().includes('|')) {
        bodyRows.push(splitTableCells(lines[i]))
        i++
      }

      elements.push(
        <div key={`tbl-${i}`} className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                {headers.map((h, hIdx) => (
                  <th key={`th-${hIdx}`}>
                    {renderInline(h, `th-${i}-${hIdx}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bodyRows.map((row, rIdx) => (
                <tr key={`tr-${rIdx}`}>
                  {headers.map((_, cIdx) => (
                    <td key={`td-${rIdx}-${cIdx}`}>
                      {renderInline(row[cIdx] || '', `td-${i}-${rIdx}-${cIdx}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
      continue
    }

    // 3. Separador horizontal ---
    if (/^-{3,}$/.test(trimmed)) {
      elements.push(<hr key={`hr-${i}`} className={styles.divider} />)
      i++
      continue
    }

    // 4. Encabezados ## y ###
    if (trimmed.startsWith('### ')) {
      elements.push(
        <h4 key={`h3-${i}`} className={styles.subheading}>
          {renderInline(trimmed.slice(4), `h3-${i}`)}
        </h4>
      )
      i++
      continue
    }

    if (trimmed.startsWith('## ')) {
      elements.push(
        <h3 key={`h2-${i}`} className={styles.heading}>
          {renderInline(trimmed.slice(3), `h2-${i}`)}
        </h3>
      )
      i++
      continue
    }

    // 5. Nota destacada / cita (> texto)
    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2))
        i++
      }
      elements.push(
        <blockquote key={`bq-${i}`} className={styles.callout}>
          {renderInline(quoteLines.join(' '), `bq-${i}`)}
        </blockquote>
      )
      continue
    }

    // 6. Lista con viñetas (- o *)
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''))
        i++
      }
      elements.push(
        <ul key={`ul-${i}`} className={styles.bulletList}>
          {items.map((item, idx) => (
            <li key={`uli-${idx}`}>
              {renderInline(item, `uli-${i}-${idx}`)}
            </li>
          ))}
        </ul>
      )
      continue
    }

    // 7. Lista numerada (1. texto)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''))
        i++
      }
      elements.push(
        <ol key={`ol-${i}`} className={styles.orderedList}>
          {items.map((item, idx) => (
            <li key={`oli-${idx}`}>
              {renderInline(item, `oli-${i}-${idx}`)}
            </li>
          ))}
        </ol>
      )
      continue
    }

    // 8. Párrafo estándar
    elements.push(
      <p key={`p-${i}`} className={styles.paragraph}>
        {renderInline(trimmed, `p-${i}`)}
      </p>
    )
    i++
  }

  return (
    <div
      className={`${styles.richRoot} ${
        variant === 'adminPreview' ? styles.adminPreview : ''
      }`}
    >
      {elements}
    </div>
  )
}

