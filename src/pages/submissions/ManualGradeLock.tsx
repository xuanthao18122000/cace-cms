import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardCheck, Lock } from 'lucide-react'
import { Card, InfoBox, LinkButton } from '@/components/ui'
import type { AiGradingView } from '@/types/ai'
import { AI_ACTIVE_STATUSES } from '@/pages/ai/aiLabels'

/**
 * Bài có job AI còn hiệu lực: ẩn khung chấm tay, chỉ dẫn sang hàng chờ duyệt AI.
 * Khi máy chủ đã tắt AI chấm thì API cho chấm tay lại: vẫn mở được khung chấm (máy chủ quyết định, trả 409 nếu chưa được).
 */
export function ManualGradeLock({ ai, children }: { ai: AiGradingView | null; children: ReactNode }) {
  const [force, setForce] = useState(false)
  const active = Boolean(ai?.staff && AI_ACTIVE_STATUSES.has(ai.staff.status))
  if (!active || force) return <>{children}</>
  return (
    <Card icon={ClipboardCheck} title="Chấm bài" subtitle="Chấm tay đang khoá">
      <InfoBox>
        Bài này do AI chấm. Muốn sửa điểm, mentor chấm lại trong <Link to="/ai-reviews">Duyệt bài AI</Link> (khi AI chuyển bài sang mentor hoặc người học khiếu nại).
      </InfoBox>
      <div className="mt16">
        <LinkButton icon={Lock} onClick={() => setForce(true)}>
          Vẫn mở khung chấm tay (chỉ dùng khi đã tắt AI chấm)
        </LinkButton>
      </div>
    </Card>
  )
}
