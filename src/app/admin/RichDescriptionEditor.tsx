'use client'

import { useState, useRef } from 'react'
import styles from './AdminPanel.module.css'
import RichContent from '@/components/RichContent/RichContent'

interface RichDescriptionEditorProps {
  value: string
  onChange: (nextValue: string) => void
}

type EditorMode = 'edit' | 'preview' | 'split'

export default function RichDescriptionEditor({
  value,
  onChange,
}: RichDescriptionEditorProps) {
  const [mode, setMode] = useState<EditorMode>('edit')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const insertAtCursor = (snippet: string, wrapEnd?: string) => {
    const el = textareaRef.current
    if (!el) {
      onChange(value ? `${value}\n${snippet}` : snippet)
      return
    }

    const start = el.selectionStart ?? value.length
    const end = el.selectionEnd ?? value.length
    const selected = value.slice(start, end)

    let replacement = snippet
    let nextCursorPos = start + snippet.length

    if (wrapEnd !== undefined) {
      const inner = selected || 'texto'
      replacement = `${snippet}${inner}${wrapEnd}`
      nextCursorPos = start + snippet.length + inner.length
    }

    const next = value.slice(0, start) + replacement + value.slice(end)
    onChange(next)

    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(nextCursorPos, nextCursorPos)
    })
  }

  const insertBlock = (block: string) => {
    const el = textareaRef.current
    const start = el?.selectionStart ?? value.length
    const prefix = start > 0 && value[start - 1] !== '\n' ? '\n\n' : ''
    const suffix = '\n'
    insertAtCursor(`${prefix}${block}${suffix}`)
  }

  return (
    <div className={styles.field} style={{ marginBottom: '1.1rem' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          flexWrap: 'wrap',
          marginBottom: '0.35rem',
        }}
      >
        <label className={styles.label}>
          Descripción extendida (se despliega debajo de la imagen; permite tablas, títulos y listas)
        </label>

        <div className={styles.filterPills}>
          <button
            type="button"
            onClick={() => setMode('edit')}
            className={`${styles.filterPill} ${
              mode === 'edit' ? styles.filterPillActive : ''
            }`}
          >
            Escribir
          </button>
          <button
            type="button"
            onClick={() => setMode('split')}
            className={`${styles.filterPill} ${
              mode === 'split' ? styles.filterPillActive : ''
            }`}
          >
            Dividido
          </button>
          <button
            type="button"
            onClick={() => setMode('preview')}
            className={`${styles.filterPill} ${
              mode === 'preview' ? styles.filterPillActive : ''
            }`}
          >
            Vista previa
          </button>
        </div>
      </div>

      {/* Barra de herramientas rápidas */}
      {mode !== 'preview' && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.4rem',
            padding: '0.5rem 0.65rem',
            background: '#fff3f7',
            border: '1.5px solid #f3b6cf',
            borderRadius: '11px',
            marginBottom: '0.4rem',
          }}
        >
          <button
            type="button"
            className={styles.filterPill}
            onClick={() => insertBlock('## Título de sección')}
            title="Insertar título"
          >
            H2 Título
          </button>
          <button
            type="button"
            className={styles.filterPill}
            onClick={() => insertBlock('### Subtítulo')}
            title="Insertar subtítulo"
          >
            H3 Subtítulo
          </button>
          <button
            type="button"
            className={styles.filterPill}
            onClick={() => insertAtCursor('**', '**')}
            title="Texto en negrita"
          >
            B Negrita
          </button>
          <button
            type="button"
            className={styles.filterPill}
            onClick={() =>
              insertBlock('- Primer punto\n- Segundo punto\n- Tercer punto')
            }
            title="Insertar lista"
          >
            • Lista
          </button>
          <button
            type="button"
            className={styles.filterPill}
            onClick={() =>
              insertBlock('1. Primer paso\n2. Segundo paso\n3. Tercer paso')
            }
            title="Insertar pasos numerados"
          >
            1. Pasos
          </button>
          <button
            type="button"
            className={styles.filterPill}
            onClick={() =>
              insertBlock(
                '| Característica | Detalle | Resultado |\n| --- | --- | --- |\n| Módulo 1 | Descripción | Completado |\n| Módulo 2 | Descripción | Optimizado |'
              )
            }
            title="Insertar tabla editable"
          >
            ⊞ Insertar Tabla
          </button>
          <button
            type="button"
            className={styles.filterPill}
            onClick={() =>
              insertAtCursor('\n| Nuevo dato | Detalle | Valor |')
            }
            title="Agregar una fila extra a una tabla"
          >
            + Fila tabla
          </button>
          <button
            type="button"
            className={styles.filterPill}
            onClick={() =>
              insertBlock('> Nota o resultado clave del proyecto.')
            }
            title="Insertar bloque destacado"
          >
            &gt; Destacado
          </button>
          <button
            type="button"
            className={styles.filterPill}
            onClick={() => insertBlock('```\n// Fragmento técnico o comando\n```')}
            title="Insertar bloque de código"
          >
            &lt;/&gt; Código
          </button>
        </div>
      )}

      {/* Área de edición y/o vista previa */}
      <div
        className={mode === 'split' ? styles.grid2 : undefined}
        style={{ alignItems: 'stretch' }}
      >
        {mode !== 'preview' && (
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            rows={10}
            placeholder="Escribí acá el desarrollo completo, arquitectura, métricas o insertá tablas con los botones de arriba..."
            className={styles.textarea}
          />
        )}

        {mode !== 'edit' && (
          <div
            style={{
              background: '#fff9f4',
              border: '1.5px solid #f3b6cf',
              borderRadius: '11px',
              padding: '1rem 1.15rem',
              minHeight: '210px',
              maxHeight: '420px',
              overflowY: 'auto',
            }}
          >
            {value.trim() ? (
              <RichContent content={value} variant="adminPreview" />
            ) : (
              <span style={{ color: '#8c4a6b' }}>
                Todavía no hay contenido extendido para previsualizar.
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

