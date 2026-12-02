import { ArrowDown, ArrowUp, ExternalLink, FileText, Trash2 } from 'lucide-react'
import { Icon, IconButton } from '@/components/ui'
import type { CaseDocument } from '@/types'
import { formatBytes } from '@/utils/format'
import { DOCUMENTS_MAX } from './caseForm'
import { PdfUpload } from './PdfUpload'

interface Props {
  value: CaseDocument[]
  onChange(value: CaseDocument[]): void
  /** Thêm vào bản mới nhất của danh sách (tệp có thể tải xong sau khi danh sách đã đổi) */
  onAdd(doc: CaseDocument): void
  disabled?: boolean
}

/** Danh sách PDF đính kèm của case: thêm, gỡ, đổi thứ tự */
export function CaseDocuments({ value, onChange, onAdd, disabled }: Props) {
  const move = (from: number, to: number) => {
    const next = [...value]
    const [doc] = next.splice(from, 1)
    if (!doc) return
    next.splice(to, 0, doc)
    onChange(next)
  }

  return (
    <div className="pdf-upload">
      {value.map((d, i) => (
        <div key={d.url} className="file-row">
          <span className="file-icon">
            <Icon icon={FileText} />
          </span>
          <div className="min-w-0 grow">
            <a className="file-name" href={d.url} target="_blank" rel="noreferrer" title={d.name}>
              {d.name}
            </a>
            <div className="mo">PDF · {formatBytes(d.size)}</div>
          </div>
          <IconButton icon={ArrowUp} label="Chuyển lên" plain disabled={disabled || i === 0} onClick={() => move(i, i - 1)} />
          <IconButton icon={ArrowDown} label="Chuyển xuống" plain disabled={disabled || i === value.length - 1} onClick={() => move(i, i + 1)} />
          <a className="icon-btn plain" href={d.url} target="_blank" rel="noreferrer" aria-label={`Mở ${d.name}`} title="Mở tệp PDF">
            <Icon icon={ExternalLink} />
          </a>
          <IconButton icon={Trash2} label={`Gỡ ${d.name}`} plain danger disabled={disabled} onClick={() => onChange(value.filter((_, j) => j !== i))} />
        </div>
      ))}
      {value.length < DOCUMENTS_MAX ? (
        <PdfUpload
          value={null}
          onChange={(v) => v && onAdd({ url: v.url, name: v.name.slice(0, 255), size: v.size ?? 0 })}
          disabled={disabled}
          label="Thêm tài liệu PDF"
          hint={`Không bắt buộc. Tối đa ${DOCUMENTS_MAX} tệp, mỗi tệp 20 MB (${value.length}/${DOCUMENTS_MAX}).`}
        />
      ) : (
        <div className="field-hint">Đã đủ {DOCUMENTS_MAX} tài liệu. Gỡ bớt để thêm tệp khác.</div>
      )}
    </div>
  )
}
