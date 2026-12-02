import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import clsx from 'clsx'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowDown, ArrowLeft, ArrowUp, Check, ChevronDown, CloudDownload, ListChecks, Plus, Scale, SearchX, Trash2 } from 'lucide-react'
import { aiApi, ApiError, errorMessage } from '@/api'
import { HistoryButton } from '@/components/history/HistoryButton'
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyHero,
  ErrorBox,
  ErrorState,
  Field,
  IconButton,
  Icon,
  InfoBox,
  Input,
  LeaveGuard,
  Loading,
  PageHeader,
  SaveBar,
  Textarea,
} from '@/components/ui'
import { useToast } from '@/contexts/toast'
import { queryKeys } from '@/lib/queryClient'
import type { CaseFieldCode } from '@/types'
import type { AiLang, AiRubric } from '@/types/ai'
import { formatDateTime, formatRelative } from '@/utils/format'
import { AiDisabledState, SyncBadge } from './aiBits'
import { AI_FIELD_LABEL, AI_FIELDS } from './aiLabels'
import {
  emptyDraft,
  errorsOf,
  evenWeights,
  formatWeightInput,
  keyFromName,
  LANG_LABEL,
  LANGS,
  RUBRIC_MAX,
  serverErrors,
  STEPS_MAX,
  STEPS_MIN,
  sumWeights,
  toDrafts,
  toPayload,
  validateDrafts,
  weightsOk,
  type CriterionDraft,
  type RubricErrors,
} from './rubricForm'

const crumbs = [{ label: 'AI chấm bài' }, { label: 'Rubric chấm AI', to: '/ai-rubrics' }]

export function AiRubricEditorPage() {
  const { field = '' } = useParams()
  const navigate = useNavigate()
  const known = (AI_FIELDS as string[]).includes(field)
  const query = useQuery({ queryKey: queryKeys.aiRubric(field), queryFn: () => aiApi.rubric(field), enabled: known })
  const status = useQuery({ queryKey: queryKeys.aiStatus, queryFn: aiApi.status })
  const back = (
    <Button icon={ArrowLeft} onClick={() => navigate('/ai-rubrics')}>
      Danh sách
    </Button>
  )

  if (!known)
    return (
      <>
        <PageHeader crumbs={crumbs} title="Rubric chấm AI" actions={back} />
        <Card>
          <EmptyHero icon={SearchX} tone="gray" title="Không có lĩnh vực này" message="AI chỉ có 5 lĩnh vực: business, finance, hr, innovation, marketing." actions={back} />
        </Card>
      </>
    )
  if (query.isPending) return <Loading />
  if (!query.data)
    return (
      <>
        <PageHeader crumbs={crumbs} title="Rubric chấm AI" actions={back} />
        <Card>
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        </Card>
      </>
    )
  // Lưu xong máy chủ trả bản mới: nạp lại form theo phiên bản
  return <RubricEditor key={`${query.data.updatedAt ?? 'new'}`} rubric={query.data} configured={status.data?.configured ?? true} back={back} />
}

/** Bản so sánh để biết có thay đổi chưa lưu (bỏ thuộc tính chỉ dùng cho giao diện) */
const snapshot = (list: CriterionDraft[]) => JSON.stringify(list.map(({ key, name, weight, bands, steps }) => ({ key, name, weight, bands, steps })))

function RubricEditor({ rubric, configured, back }: { rubric: AiRubric; configured: boolean; back: ReactNode }) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const field = rubric.field as CaseFieldCode
  const fieldName = rubric.fieldName ?? AI_FIELD_LABEL[field]
  const initial = useMemo(() => toDrafts(rubric.criteria ?? []), [rubric.criteria])
  const [drafts, setDrafts] = useState<CriterionDraft[]>(initial)
  const [base, setBase] = useState(() => snapshot(initial))
  const [showErrors, setShowErrors] = useState(false)
  const [server, setServer] = useState<RubricErrors>({})
  const [serverMessage, setServerMessage] = useState<string | null>(null)
  const [open, setOpen] = useState<Set<string>>(() => new Set(initial.length <= 2 ? initial.map((d) => d.uid) : []))
  const [confirmPull, setConfirmPull] = useState(false)
  const [removing, setRemoving] = useState<number | null>(null)
  const [started, setStarted] = useState(initial.length > 0)
  const allowLeave = useRef(false)

  const dirty = snapshot(drafts) !== base
  const local = useMemo(() => validateDrafts(drafts), [drafts])
  const errors: RubricErrors = showErrors ? { ...server, ...local } : server
  const total = sumWeights(drafts)
  const totalOk = weightsOk(drafts)

  const loadRubric = (r: AiRubric) => {
    queryClient.setQueryData(queryKeys.aiRubric(field), r)
    queryClient.invalidateQueries({ queryKey: queryKeys.aiRubrics })
    queryClient.invalidateQueries({ queryKey: queryKeys.aiStatus })
    const next = toDrafts(r.criteria ?? [])
    setDrafts(next)
    setBase(snapshot(next))
    setServer({})
    setServerMessage(null)
    setShowErrors(false)
    setStarted(next.length > 0)
  }

  const save = useMutation({
    mutationFn: () => aiApi.saveRubric(field, toPayload(drafts)),
    onSuccess: (r) => {
      loadRubric(r)
      if (r.syncStatus === 'pending') toast.success('Đã lưu. AI tạm thời không gọi được - hệ thống sẽ tự gửi lại.')
      else toast.success('Đã lưu và đồng bộ rubric sang AI')
    },
    onError: (err) => {
      if (err instanceof ApiError && (err.code === 'CACE_VALIDATION_FAILED' || err.code === 'CACE_AI_REJECTED' || err.status === 400 || err.status === 422)) {
        const mapped = serverErrors(err.details)
        setServer(mapped)
        setShowErrors(true)
        const known = Object.keys(mapped).filter((k) => k === 'criteria' || k.startsWith('criteria['))
        const other = Object.entries(mapped).filter(([k]) => !known.includes(k))
        setServerMessage(
          (err.code === 'CACE_AI_REJECTED' ? 'AI từ chối bản sửa - AI vẫn dùng bản cũ. ' : '') +
            (other.length ? other.map(([k, m]) => `${k}: ${m}`).join('; ') : known.length ? 'Sửa các ô được đánh dấu đỏ rồi lưu lại.' : errorMessage(err)),
        )
        openWithErrors(mapped)
        return toast.error(errorMessage(err))
      }
      toast.error(errorMessage(err))
    },
  })

  const pull = useMutation({
    mutationFn: () => aiApi.pullRubric(field),
    onSuccess: (r) => {
      setConfirmPull(false)
      loadRubric(r)
      setOpen(new Set())
      toast.success(`Đã lấy rubric ${fieldName} từ AI (${r.criteria.length} tiêu chí)`)
    },
    onError: (err) => {
      setConfirmPull(false)
      if (err instanceof ApiError && err.status === 404) return toast.error('AI chưa có rubric cho lĩnh vực này - hãy soạn mới.')
      toast.error(errorMessage(err))
    },
  })

  const openWithErrors = (errs: RubricErrors) => {
    setOpen((s) => {
      const next = new Set(s)
      drafts.forEach((d, i) => errorsOf(errs, i).length && next.add(d.uid))
      return next
    })
  }

  const submit = () => {
    if (save.isPending) return
    setShowErrors(true)
    setServer({})
    setServerMessage(null)
    if (Object.keys(local).length) {
      openWithErrors(local)
      return toast.error(local.criteria ?? 'Kiểm tra lại các ô được đánh dấu đỏ')
    }
    save.mutate()
  }

  // Ctrl/Cmd + S để lưu
  const submitRef = useRef(submit)
  useEffect(() => {
    submitRef.current = submit
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        submitRef.current()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const update = (i: number, patch: (d: CriterionDraft) => CriterionDraft) => {
    setDrafts((list) => list.map((d, j) => (j === i ? patch(d) : d)))
    // Sửa ô nào thì bỏ lỗi máy chủ của tiêu chí đó
    setServer((s) => Object.fromEntries(Object.entries(s).filter(([k]) => !k.startsWith(`criteria[${i}]`) && k !== 'criteria')))
  }
  const add = () => {
    const d = emptyDraft()
    setDrafts((list) => [...list, d])
    setOpen((s) => new Set(s).add(d.uid))
    setStarted(true)
  }
  const move = (i: number, to: number) => {
    setDrafts((list) => {
      const next = [...list]
      const [x] = next.splice(i, 1)
      next.splice(to, 0, x)
      return next
    })
    setServer({})
  }
  const spread = () => {
    const w = evenWeights(drafts.length)
    setDrafts((list) => list.map((d, i) => ({ ...d, weight: w[i] })))
  }
  const toggle = (uid: string) =>
    setOpen((s) => {
      const next = new Set(s)
      if (next.has(uid)) next.delete(uid)
      else next.add(uid)
      return next
    })

  const disabled = !configured || save.isPending
  const listError = errors.criteria

  return (
    <>
      <PageHeader
        crumbs={crumbs}
        title={
          <>
            Rubric {fieldName} <SyncBadge status={rubric.syncStatus} />
          </>
        }
        subtitle={
          <>
            Mã lĩnh vực <span className="mono">{field}</span> · thang 1–5 · AI chấm mọi case của lĩnh vực theo rubric này
          </>
        }
        actions={
          <>
            {back}
            <HistoryButton entityType="ai_rubric" entityId={field} label={`Rubric ${fieldName}`} />
            {started && (
              <Button icon={CloudDownload} disabled={!configured} loading={pull.isPending} onClick={() => setConfirmPull(true)}>
                Lấy lại từ AI
              </Button>
            )}
          </>
        }
      />

      {!configured && (
        <Card className="mb16">
          <AiDisabledState message="Máy chủ chưa cấu hình CACE AI nên chưa lưu hay lấy rubric từ AI được. Rubric đã lưu vẫn xem được bên dưới." />
        </Card>
      )}

      {!started ? (
        <Card>
          <EmptyHero
            icon={Scale}
            title="Lĩnh vực chưa có rubric"
            message="Lần đầu nên lấy rubric AI đang dùng về để chỉnh, hoặc soạn mới từ đầu. Case thuộc lĩnh vực này chỉ gửi AI được khi đã có rubric."
            actions={
              <>
                <Button variant="primary" icon={CloudDownload} disabled={!configured} loading={pull.isPending} onClick={() => pull.mutate()}>
                  Lấy rubric từ AI
                </Button>
                <Button icon={Plus} disabled={!configured} onClick={add}>
                  Soạn mới
                </Button>
              </>
            }
          />
        </Card>
      ) : (
        <form
          className="case-editor"
          noValidate
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault()
            if (e.target === e.currentTarget) submit()
          }}
        >
          <div className="case-main">
            {serverMessage && <ErrorBox>{serverMessage}</ErrorBox>}
            <Card
              icon={ListChecks}
              title="Tiêu chí"
              subtitle={`${drafts.length}/${RUBRIC_MAX} tiêu chí · mỗi tiêu chí 5 mức điểm, đủ tiếng Việt và tiếng Anh`}
              actions={
                <span className={clsx('weight-total', !totalOk && 'bad')} title="Tổng trọng số phải bằng 1" aria-live="polite">
                  Tổng {formatWeightInput(total).replace('.', ',')}
                </span>
              }
            >
              {listError && (
                <div className="mb16">
                  <ErrorBox>{listError}</ErrorBox>
                </div>
              )}
              <div className="criteria-list">
                {drafts.map((d, i) => (
                  <CriterionCard
                    key={d.uid}
                    d={d}
                    i={i}
                    count={drafts.length}
                    errors={errors}
                    open={open.has(d.uid)}
                    disabled={disabled}
                    onToggle={() => toggle(d.uid)}
                    onChange={(patch) => update(i, patch)}
                    onMove={(to) => move(i, to)}
                    onRemove={() => setRemoving(i)}
                  />
                ))}
              </div>
              <div className="criteria-actions">
                <Button icon={Plus} disabled={disabled || drafts.length >= RUBRIC_MAX} onClick={add}>
                  Thêm tiêu chí
                </Button>
                <Button icon={Scale} disabled={disabled || drafts.length === 0} onClick={spread}>
                  Chia đều trọng số
                </Button>
              </div>
            </Card>
          </div>

          <aside className="case-side">
            <Card title="Đồng bộ với AI">
              <dl className="meta-list ai-meta">
                <div>
                  <dt>Trạng thái</dt>
                  <dd>
                    <SyncBadge status={rubric.syncStatus} />
                  </dd>
                </div>
                <div>
                  <dt>Phiên bản AI</dt>
                  <dd className="mono" title={rubric.version ?? undefined}>
                    {rubric.version ? rubric.version.slice(0, 16) : '-'}
                  </dd>
                </div>
                <div>
                  <dt>Đồng bộ lúc</dt>
                  <dd>{formatDateTime(rubric.syncedAt)}</dd>
                </div>
                <div>
                  <dt>Sửa lần cuối</dt>
                  <dd title={formatDateTime(rubric.updatedAt)}>
                    {rubric.updatedAt ? formatRelative(rubric.updatedAt) : '-'}
                    {rubric.updatedBy && ` · ${rubric.updatedBy.fullName}`}
                  </dd>
                </div>
              </dl>
              {rubric.lastError && (
                <div className="mt16">
                  <ErrorBox>{rubric.lastError}</ErrorBox>
                </div>
              )}
            </Card>
            <Card title="Luật của AI">
              <ul className="ai-steps">
                <li>1 đến 12 tiêu chí, trọng số lớn hơn 0, tổng đúng bằng 1.</li>
                <li>Mã tiêu chí cố định sau khi lưu: đổi tên không đổi mã (điểm cũ nối theo mã).</li>
                <li>Mỗi tiêu chí đủ tên và 5 mức điểm 1 → 5 cho cả tiếng Việt và tiếng Anh.</li>
                <li>
                  Các bước chấm không bắt buộc: để trống hoặc {STEPS_MIN}–{STEPS_MAX} bước mỗi ngôn ngữ.
                </li>
                <li>Lưu là gửi sang AI ngay. AI từ chối thì AI giữ bản cũ.</li>
              </ul>
            </Card>
          </aside>

          <SaveBar dirty={dirty} isNew={!rubric.exists}>
            <span className="savebar-hint">
              <kbd>Ctrl</kbd> <kbd>S</kbd> để lưu
            </span>
            <Button variant="primary" type="submit" icon={Check} loading={save.isPending} disabled={!configured}>
              Lưu và gửi AI
            </Button>
          </SaveBar>
        </form>
      )}

      <LeaveGuard dirty={dirty} canLeave={() => allowLeave.current} what={`rubric ${fieldName}`} />
      <ConfirmDialog
        open={confirmPull}
        title="Lấy lại rubric từ AI?"
        message="Rubric đang lưu ở CACE (và mọi thay đổi chưa lưu) sẽ bị thay bằng bản AI đang dùng."
        confirmLabel="Lấy từ AI"
        danger
        busy={pull.isPending}
        onConfirm={() => pull.mutate()}
        onClose={() => setConfirmPull(false)}
      />
      <ConfirmDialog
        open={removing !== null}
        title="Xoá tiêu chí?"
        message={
          removing !== null && drafts[removing]?.keyLocked
            ? `Tiêu chí "${drafts[removing].name.vi || drafts[removing].key}" sẽ bị gỡ khỏi rubric khi lưu. Nhớ chia lại trọng số.`
            : 'Tiêu chí chưa lưu sẽ bị bỏ.'
        }
        confirmLabel="Xoá"
        danger
        onConfirm={() => {
          if (removing !== null) setDrafts((list) => list.filter((_, j) => j !== removing))
          setServer({})
          setRemoving(null)
        }}
        onClose={() => setRemoving(null)}
      />
    </>
  )
}

interface CardProps {
  d: CriterionDraft
  i: number
  count: number
  errors: RubricErrors
  open: boolean
  disabled: boolean
  onToggle(): void
  onChange(patch: (d: CriterionDraft) => CriterionDraft): void
  onMove(to: number): void
  onRemove(): void
}

function CriterionCard({ d, i, count, errors, open, disabled, onToggle, onChange, onMove, onRemove }: CardProps) {
  const p = `criteria[${i}]`
  const id = `rb-${d.uid}`
  const errCount = errorsOf(errors, i).length
  const err = (path: string) => errors[`${p}.${path}`]

  const setName = (l: AiLang, v: string) =>
    onChange((x) => ({
      ...x,
      name: { ...x.name, [l]: v },
      // Tiêu chí mới: mã tự sinh theo tên tiếng Anh cho tới khi tự sửa
      ...(l === 'en' && !x.keyLocked && !x.keyTouched ? { key: keyFromName(v) } : {}),
    }))
  const setBand = (l: AiLang, j: number, v: string) => onChange((x) => ({ ...x, bands: { ...x.bands, [l]: x.bands[l].map((b, k) => (k === j ? v : b)) } }))
  const setStep = (l: AiLang, j: number, v: string) => onChange((x) => ({ ...x, steps: { ...x.steps, [l]: x.steps[l].map((s, k) => (k === j ? v : s)) } }))
  const addStep = (l: AiLang) =>
    onChange((x) => ({ ...x, steps: { ...x.steps, [l]: x.steps[l].length === 0 ? ['', '', ''] : [...x.steps[l], ''] } }))
  const removeStep = (l: AiLang, j: number) => onChange((x) => ({ ...x, steps: { ...x.steps, [l]: x.steps[l].filter((_, k) => k !== j) } }))

  return (
    <div className="criterion" role="group" aria-labelledby={`${id}-title`}>
      <span className="criterion-no">{i + 1}</span>
      <div className="criterion-body">
        <div className="rubric-crit-head">
          <button type="button" className="link-btn grow" aria-expanded={open} aria-controls={`${id}-body`} onClick={onToggle} id={`${id}-title`}>
            <span className="entity-title">{d.name.vi.trim() || 'Tiêu chí mới'}</span>
            <Icon icon={ChevronDown} className={open ? 'rot180' : undefined} />
          </button>
          <span className="mo">
            <span className="mono">{d.key || '…'}</span> · {d.weight || '0'}
          </span>
          {errCount > 0 && <span className="weight-total bad">{errCount} lỗi</span>}
          <span className="criterion-tools">
            <IconButton icon={ArrowUp} size="sm" plain label="Lên trên" disabled={disabled || i === 0} onClick={() => onMove(i - 1)} />
            <IconButton icon={ArrowDown} size="sm" plain label="Xuống dưới" disabled={disabled || i === count - 1} onClick={() => onMove(i + 1)} />
            <IconButton icon={Trash2} size="sm" plain danger label="Xoá tiêu chí" disabled={disabled} onClick={onRemove} />
          </span>
        </div>

        {open && (
          <div id={`${id}-body`} className="stack">
            <div className="rubric-grid">
              <Field label="Tên tiếng Việt" htmlFor={`${id}-vi`} required error={err('name.vi')}>
                <Input id={`${id}-vi`} value={d.name.vi} disabled={disabled} invalid={Boolean(err('name.vi'))} onChange={(e) => setName('vi', e.target.value)} placeholder="Vd: Hướng tiếp cận chiến lược" />
              </Field>
              <Field label="Tên tiếng Anh" htmlFor={`${id}-en`} required error={err('name.en')}>
                <Input id={`${id}-en`} value={d.name.en} disabled={disabled} invalid={Boolean(err('name.en'))} onChange={(e) => setName('en', e.target.value)} placeholder="Vd: Strategic approach" />
              </Field>
              <Field
                label="Mã tiêu chí"
                htmlFor={`${id}-key`}
                required
                error={err('key')}
                hint={d.keyLocked ? 'Cố định sau khi lưu' : 'a-z, số, dấu _ · tự sinh theo tên tiếng Anh'}
              >
                <Input
                  id={`${id}-key`}
                  className="mono"
                  spellCheck={false}
                  value={d.key}
                  readOnly={d.keyLocked}
                  disabled={disabled && !d.keyLocked}
                  invalid={Boolean(err('key'))}
                  onChange={(e) => onChange((x) => ({ ...x, key: e.target.value.toLowerCase().replace(/[\s-]+/g, '_'), keyTouched: true }))}
                />
              </Field>
              <Field label="Trọng số (0–1)" htmlFor={`${id}-w`} required error={err('weight')}>
                <Input
                  id={`${id}-w`}
                  inputMode="decimal"
                  value={d.weight}
                  disabled={disabled}
                  placeholder="0,25"
                  invalid={Boolean(err('weight'))}
                  onChange={(e) => onChange((x) => ({ ...x, weight: e.target.value }))}
                />
              </Field>
            </div>

            <div>
              <div className="rubric-section-title">Mô tả 5 mức điểm</div>
              <div className="rubric-grid">
                {LANGS.map((l) => (
                  <div key={l}>
                    <div className="rubric-lang">{LANG_LABEL[l]}</div>
                    {err(`bands.${l}`) && <div className="field-error">{err(`bands.${l}`)}</div>}
                    {d.bands[l].map((b, j) => {
                      const e = err(`bands.${l}[${j}].descriptor`)
                      return (
                        <div key={j} className="rubric-band">
                          <span className="criterion-no" aria-hidden="true">
                            {j + 1}
                          </span>
                          <div className="min-w-0">
                            <Textarea
                              rows={2}
                              aria-label={`Mức ${j + 1} - ${LANG_LABEL[l]}`}
                              value={b}
                              disabled={disabled}
                              invalid={Boolean(e)}
                              onChange={(ev) => setBand(l, j, ev.target.value)}
                              placeholder={j === 0 ? 'Mức thấp nhất' : j === 4 ? 'Mức cao nhất' : undefined}
                            />
                            {e && <div className="field-error">{e}</div>}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="rubric-section-title">
                Các bước chấm (không bắt buộc, {STEPS_MIN}–{STEPS_MAX} bước)
              </div>
              <div className="rubric-grid">
                {LANGS.map((l) => {
                  const steps = d.steps[l]
                  return (
                    <div key={l} className="rubric-steps">
                      <div className="rubric-lang">{LANG_LABEL[l]}</div>
                      {err(`evalSteps.${l}`) && <div className="field-error">{err(`evalSteps.${l}`)}</div>}
                      {steps.map((s, j) => {
                        const e = err(`evalSteps.${l}[${j}]`)
                        return (
                          <div key={j}>
                            <div className="rubric-step">
                              <Input
                                aria-label={`Bước ${j + 1} - ${LANG_LABEL[l]}`}
                                value={s}
                                disabled={disabled}
                                invalid={Boolean(e)}
                                placeholder={`Bước ${j + 1}`}
                                onChange={(ev) => setStep(l, j, ev.target.value)}
                              />
                              <IconButton icon={Trash2} size="sm" plain label={`Bỏ bước ${j + 1}`} disabled={disabled} onClick={() => removeStep(l, j)} />
                            </div>
                            {e && <div className="field-error">{e}</div>}
                          </div>
                        )
                      })}
                      {steps.length < STEPS_MAX && (
                        <div className="mt8">
                          <Button size="sm" icon={Plus} disabled={disabled} onClick={() => addStep(l)}>
                            {steps.length === 0 ? `Thêm ${STEPS_MIN} bước` : 'Thêm bước'}
                          </Button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
        {!open && errCount > 0 && <InfoBox>Tiêu chí có lỗi - bấm tên để mở và sửa.</InfoBox>}
      </div>
    </div>
  )
}
