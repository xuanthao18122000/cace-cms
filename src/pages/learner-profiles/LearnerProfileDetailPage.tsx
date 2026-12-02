import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, BadgeCheck, CircleX, GitPullRequestArrow, Quote, SearchX, UserRound } from 'lucide-react'
import { approvalApi, errorMessage, learnerProfileApi, skillApi } from '@/api'
import { HistoryButton } from '@/components/history/HistoryButton'
import { Badge, Button, Card, Dialog, EmptyHero, ErrorState, Field, KeyValueGrid, Loading, PageHeader, Textarea } from '@/components/ui'
import { useAuth } from '@/contexts/auth'
import { useToast } from '@/contexts/toast'
import { isAdmin } from '@/hooks/useIsAdmin'
import { queryKeys } from '@/lib/queryClient'
import type { AdminLearnerProfile } from '@/types'
import { formatDateTime } from '@/utils/format'
import { ApprovalProgress } from '../competitions/CompetitionProposalCard'
import { RoleChips } from '../team-posts/teamPostBits'
import { slotLabel } from '../team-posts/teamPostLabels'
import { GOAL_LABEL, LEARNER_TYPE_LABEL, REVIEW_LABEL, REVIEW_TONE } from './learnerLabels'

/** Chi tiết + duyệt một hồ sơ rèn luyện (`/learner-profiles/:id`, id = người học). */
export function LearnerProfileDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const query = { page: 1, pageSize: 1, status: '' as const, user: id }
  const detail = useQuery({ queryKey: queryKeys.learnerProfileList(query), queryFn: ({ signal }) => learnerProfileApi.list(query, signal) })
  if (detail.isPending) return <Loading />
  const item = detail.data?.items[0]
  if (!item)
    return (
      <Card>
        {detail.isError ? (
          <ErrorState error={detail.error} onRetry={() => detail.refetch()} />
        ) : (
          <EmptyHero
            icon={SearchX}
            tone="gray"
            title="Không tìm thấy hồ sơ"
            message="Người học có thể đã xoá hồ sơ."
            actions={
              <Button icon={ArrowLeft} onClick={() => navigate('/learner-profiles')}>
                Về danh sách hồ sơ
              </Button>
            }
          />
        )}
      </Card>
    )
  return <ProfileDetail key={item.user.id + item.reviewStatus} item={item} />
}

function ProfileDetail({ item }: { item: AdminLearnerProfile }) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const skills = useQuery({ queryKey: queryKeys.skills, queryFn: skillApi.list })
  const progress = useQuery({
    queryKey: queryKeys.approvalProgress('learner_profile', item.user.id),
    queryFn: () => approvalApi.progress('learner_profile', item.user.id),
  })
  const flow = progress.data && progress.data.status !== 'cancelled' ? progress.data : null
  const pendingFlow = flow?.status === 'pending' ? flow : null
  const blocked = Boolean(pendingFlow && !pendingFlow.canAct)
  const lastLevel = pendingFlow ? pendingFlow.currentLevel >= pendingFlow.totalLevels : true

  const done = (msg: string) => {
    queryClient.invalidateQueries({ queryKey: queryKeys.learnerProfiles })
    queryClient.invalidateQueries({ queryKey: queryKeys.approvalProgress('learner_profile', item.user.id) })
    toast.success(msg)
  }
  const approve = useMutation({
    mutationFn: () => learnerProfileApi.approve(item.user.id),
    onSuccess: (saved) => done(saved.reviewStatus === 'approved' ? `Đã duyệt hồ sơ ${saved.user.fullName}` : 'Đã duyệt cấp hiện tại, chuyển cấp tiếp theo'),
    onError: (err) => toast.error(errorMessage(err)),
  })
  const reject = useMutation({
    mutationFn: () => learnerProfileApi.reject(item.user.id, reason.trim()),
    onSuccess: () => {
      setRejecting(false)
      done('Đã từ chối hồ sơ')
    },
    onError: (err) => toast.error(errorMessage(err)),
  })

  const skillName = (code: string) => skills.data?.find((s) => s.code === code)?.name ?? code
  const busy = approve.isPending || reject.isPending

  const canDecide = item.reviewStatus === 'pending' || item.reviewStatus === 'rejected'

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Nội dung' }, { label: 'Hồ sơ rèn luyện', to: '/learner-profiles' }]}
        title={
          <>
            {item.user.fullName} <Badge tone={REVIEW_TONE[item.reviewStatus]}>{REVIEW_LABEL[item.reviewStatus]}</Badge>
          </>
        }
        subtitle={item.email}
        actions={
          <>
            <Button icon={ArrowLeft} onClick={() => navigate('/learner-profiles')}>
              Danh sách
            </Button>
            <HistoryButton entityType="learner_profile" entityId={item.user.id} label={item.user.fullName} />
            {item.reviewStatus === 'pending' && (
              <Button variant="danger-outline" icon={CircleX} disabled={busy || blocked} onClick={() => setRejecting(true)}>
                Từ chối
              </Button>
            )}
            {canDecide && (
              <Button variant="primary" icon={BadgeCheck} loading={approve.isPending} disabled={busy || blocked} onClick={() => approve.mutate()}>
                {pendingFlow && !lastLevel ? `Duyệt cấp ${pendingFlow.currentLevel}` : 'Duyệt hồ sơ'}
              </Button>
            )}
          </>
        }
      />
      {blocked && pendingFlow && (
        <div className="field-hint">
          Đang chờ cấp {pendingFlow.currentLevel} ({pendingFlow.steps.find((s) => s.level === pendingFlow.currentLevel)?.name}). Bạn không nằm trong
          cấp duyệt này.
        </div>
      )}
      <div className="stack">
        <Card
          icon={UserRound}
          title="Thông tin hồ sơ"
          actions={isAdmin(user) && <Link to={`/users/${item.user.id}`}>Xem tài khoản</Link>}
        >
      <KeyValueGrid
        columns={2}
        items={[
          { label: 'Email', value: <a href={`mailto:${item.email}`}>{item.email}</a> },
          { label: 'Trường', value: item.user.school ?? '-' },
          { label: 'Mục tiêu', value: item.goals.map((g) => GOAL_LABEL[g] ?? g).join(', ') || '-' },
          { label: 'Bạn đang là', value: item.learnerType ? LEARNER_TYPE_LABEL[item.learnerType] : '-' },
          { label: 'Ngành học', value: item.major ?? '-' },
          { label: 'Level', value: `Lv ${item.level} · ${item.casesSolved} case đã giải` },
          { label: 'Lĩnh vực quan tâm', value: item.interests.join(', ') || '-' },
          { label: 'Kỹ năng muốn tập trung', value: item.focusSkills.map(skillName).join(', ') || '-' },
          { label: 'Vai trò mạnh', value: item.roles.length ? <RoleChips roles={item.roles} /> : '-' },
          { label: 'Lịch rảnh', value: item.slots.map(slotLabel).join(', ') || '-' },
          ...(item.mentorScore !== null ? [{ label: 'Điểm chấm trung bình', value: String(item.mentorScore) }] : []),
          { label: 'Gửi lúc', value: item.submittedAt ? formatDateTime(item.submittedAt) : '-' },
          ...(item.reviewedAt ? [{ label: 'Duyệt / từ chối lúc', value: formatDateTime(item.reviewedAt) }] : []),
          ...(item.reviewNote ? [{ label: 'Lý do từ chối', value: item.reviewNote, state: 'bad' as const }] : []),
        ]}
      />
        </Card>
        {item.bio && (
          <Card icon={Quote} title="Giới thiệu">
            <p className="proposal-note" style={{ whiteSpace: 'pre-wrap' }}>
              {item.bio}
            </p>
          </Card>
        )}
        {flow && (
          <Card icon={GitPullRequestArrow} title="Tiến độ duyệt">
            <ApprovalProgress request={flow} />
          </Card>
        )}
      </div>

      <Dialog
        open={rejecting}
        title="Từ chối hồ sơ"
        description="Người học nhận thông báo kèm lý do và có thể sửa rồi gửi lại."
        onClose={() => setRejecting(false)}
        onSubmit={() => reason.trim().length >= 5 && reject.mutate()}
        submitLabel="Từ chối"
        danger
        busy={reject.isPending}
      >
        <Field label="Lý do" htmlFor="lp-reason" required hint="Tối thiểu 5 ký tự">
          <Textarea id="lp-reason" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
      </Dialog>
    </>
  )
}
