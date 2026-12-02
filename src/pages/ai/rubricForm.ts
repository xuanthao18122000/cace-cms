import { normalizeText } from '@/utils/text'
import type { AiLang, AiRubricCriterion } from '@/types/ai'

/** Luật rubric của AI (khớp cace-api/src/modules/ai/ai.validation.ts) */
export const RUBRIC_MIN = 1
export const RUBRIC_MAX = 12
export const TEXT_MAX = 2000
export const STEPS_MIN = 3
export const STEPS_MAX = 5
export const LANGS: AiLang[] = ['vi', 'en']
export const LANG_LABEL: Record<AiLang, string> = { vi: 'Tiếng Việt', en: 'Tiếng Anh' }
export const KEY_RE = /^[a-z][a-z0-9_]{0,63}$/
const WEIGHT_EPS = 1e-6

/** Một tiêu chí đang soạn. Trọng số giữ dạng chuỗi để gõ dở (vd "0,"). */
export interface CriterionDraft {
  uid: string
  key: string
  /** Mã đã lưu: không cho sửa (AI dùng mã để nối điểm) */
  keyLocked: boolean
  /** Người dùng đã tự sửa mã: thôi tự sinh theo tên tiếng Anh */
  keyTouched: boolean
  name: Record<AiLang, string>
  weight: string
  bands: Record<AiLang, string[]>
  steps: Record<AiLang, string[]>
  skills: Record<string, number>
}

let seq = 0
const uid = () => `c${Date.now().toString(36)}${(seq++).toString(36)}`

export const parseWeight = (v: string): number => {
  const t = v.trim().replace(',', '.')
  return t === '' || !/^\d*\.?\d+$/.test(t) ? NaN : Number(t)
}

export const formatWeightInput = (n: number) => String(Math.round(n * 10_000) / 10_000)

export function toDrafts(list: AiRubricCriterion[]): CriterionDraft[] {
  return list.map((c) => ({
    uid: uid(),
    key: c.key,
    keyLocked: true,
    keyTouched: true,
    name: { vi: c.name.vi ?? '', en: c.name.en ?? '' },
    weight: formatWeightInput(c.weight),
    bands: {
      vi: [1, 2, 3, 4, 5].map((s) => c.bands.vi?.find((b) => b.score === s)?.descriptor ?? ''),
      en: [1, 2, 3, 4, 5].map((s) => c.bands.en?.find((b) => b.score === s)?.descriptor ?? ''),
    },
    steps: { vi: [...(c.evalSteps?.vi ?? [])], en: [...(c.evalSteps?.en ?? [])] },
    skills: c.skills ?? {},
  }))
}

export const emptyDraft = (): CriterionDraft => ({
  uid: uid(),
  key: '',
  keyLocked: false,
  keyTouched: false,
  name: { vi: '', en: '' },
  weight: '',
  bands: { vi: ['', '', '', '', ''], en: ['', '', '', '', ''] },
  steps: { vi: [], en: [] },
  skills: {},
})

/** Mã gợi ý từ tên tiếng Anh: "Strategic approach" → strategic_approach */
export const keyFromName = (s: string) => {
  const k = normalizeText(s)
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^[^a-z]+/, '')
    .replace(/_+$/, '')
    .slice(0, 64)
  return k
}

/** Bản gửi API (đã trim). Bước chấm bỏ dòng trống; ngôn ngữ không có bước thì bỏ. */
export function toPayload(drafts: CriterionDraft[]): AiRubricCriterion[] {
  return drafts.map((d) => {
    const evalSteps: Partial<Record<AiLang, string[]>> = {}
    for (const l of LANGS) {
      const steps = d.steps[l].map((s) => s.trim())
      if (steps.some(Boolean)) evalSteps[l] = steps
    }
    return {
      key: d.key.trim(),
      name: { vi: d.name.vi.trim(), en: d.name.en.trim() },
      weight: parseWeight(d.weight),
      bands: { vi: d.bands.vi.map((t, i) => ({ score: i + 1, descriptor: t.trim() })), en: d.bands.en.map((t, i) => ({ score: i + 1, descriptor: t.trim() })) },
      evalSteps,
      skills: d.skills,
    }
  })
}

export const sumWeights = (drafts: CriterionDraft[]) => drafts.reduce((s, d) => s + (parseWeight(d.weight) || 0), 0)
export const weightsOk = (drafts: CriterionDraft[]) => Math.abs(sumWeights(drafts) - 1) <= WEIGHT_EPS

/** Chia đều 1 cho n tiêu chí (4 chữ số thập phân), phần dư dồn vào tiêu chí cuối để tổng đúng 1 */
export function evenWeights(n: number): string[] {
  const base = Math.floor(10_000 / n) / 10_000
  return Array.from({ length: n }, (_, i) => formatWeightInput(i === n - 1 ? 1 - base * (n - 1) : base))
}

/** Lỗi theo đường dẫn giống API: criteria[0].bands.vi[2].descriptor */
export type RubricErrors = Record<string, string>

export function validateDrafts(drafts: CriterionDraft[]): RubricErrors {
  const e: RubricErrors = {}
  const text = (v: string, path: string) => {
    const t = v.trim()
    if (!t) e[path] = 'Không được để trống'
    else if (t.length > TEXT_MAX) e[path] = `Tối đa ${TEXT_MAX} ký tự`
  }
  if (drafts.length < RUBRIC_MIN || drafts.length > RUBRIC_MAX) e.criteria = `Cần từ ${RUBRIC_MIN} đến ${RUBRIC_MAX} tiêu chí`
  const keys = new Set<string>()
  drafts.forEach((d, i) => {
    const p = `criteria[${i}]`
    const key = d.key.trim()
    if (!KEY_RE.test(key)) e[`${p}.key`] = 'Chữ thường a-z, số, dấu _, bắt đầu bằng chữ, tối đa 64 ký tự'
    else if (keys.has(key)) e[`${p}.key`] = 'Mã tiêu chí bị trùng'
    keys.add(key)
    const w = parseWeight(d.weight)
    if (!(w > 0 && w <= 1)) e[`${p}.weight`] = 'Lớn hơn 0 và không quá 1'
    for (const l of LANGS) {
      text(d.name[l], `${p}.name.${l}`)
      d.bands[l].forEach((b, j) => text(b, `${p}.bands.${l}[${j}].descriptor`))
      const steps = d.steps[l]
      if (steps.length === 0 || steps.every((s) => !s.trim())) continue
      if (steps.length < STEPS_MIN || steps.length > STEPS_MAX) e[`${p}.evalSteps.${l}`] = `Các bước chấm: ${STEPS_MIN} đến ${STEPS_MAX} bước (hoặc để trống)`
      steps.forEach((s, j) => text(s, `${p}.evalSteps.${l}[${j}]`))
    }
  })
  if (!e.criteria && drafts.length && !Object.keys(e).some((k) => k.endsWith('.weight')) && !weightsOk(drafts))
    e.criteria = `Tổng trọng số phải bằng 1 (hiện ${formatWeightInput(sumWeights(drafts))})`
  return e
}

/** Lỗi máy chủ (400 details / 422 của AI) → cùng dạng đường dẫn. AI dùng eval_steps, điểm mức nằm ở .score. */
export function serverErrors(details: unknown): RubricErrors {
  const out: RubricErrors = {}
  if (!Array.isArray(details)) return out
  for (const d of details) {
    if (!d || typeof d.field !== 'string' || !Array.isArray(d.messages)) continue
    const field = d.field
      .replace(/^body\./, '')
      .replace(/\.eval_steps/g, '.evalSteps')
      .replace(/(\.bands\.(vi|en))\[\d+\]\.score$/, '$1')
    out[field] = out[field] ? `${out[field]}; ${d.messages.join(', ')}` : d.messages.join(', ')
  }
  return out
}

/** Lỗi thuộc tiêu chí thứ i (để mở thẻ / đếm lỗi) */
export const errorsOf = (errors: RubricErrors, i: number) => Object.keys(errors).filter((k) => k.startsWith(`criteria[${i}]`))
