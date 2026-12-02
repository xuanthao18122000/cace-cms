import type { AuditEntityType } from '@/types'
import { formatDate, formatDateTime, formatVnd } from '@/utils/format'
import { childLabel, enumLabel, fieldLabel, isMoneyField } from './auditLabels'

/** Máy chủ thay giá trị bí mật bằng chuỗi này */
export const SECRET = '••••'

const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/
const HTML_TAG = /<\/?[a-z][^>]*>/i

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

export const isEmptyValue = (v: unknown): boolean =>
  v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0) || (isObject(v) && Object.keys(v).length === 0)

/** Bỏ thẻ HTML, giữ xuống dòng theo khối */
export function stripHtml(html: string) {
  const spaced = html.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h[1-6]|tr|blockquote|pre)>/gi, '\n')
  const text = new DOMParser().parseFromString(spaced, 'text/html').body.textContent ?? ''
  return text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
}

function formatScalar(entityType: AuditEntityType, field: string, v: unknown): string {
  if (typeof v === 'boolean') return v ? 'Có' : 'Không'
  const label = enumLabel(entityType, field, v)
  if (label) return label
  if (typeof v === 'number') return isMoneyField(entityType, field) ? formatVnd(v) : v.toLocaleString('vi-VN', { maximumFractionDigits: 4, useGrouping: v >= 10_000 })
  const s = String(v)
  if (DATE_TIME.test(s)) return s.startsWith('9999') ? 'Trọn đời' : formatDateTime(s, s)
  if (DATE_ONLY.test(s)) return formatDate(s, s)
  return HTML_TAG.test(s) ? stripHtml(s) : s
}

/** Quan hệ: { id, name | title | fullName… } → chỉ lấy tên */
function relationName(v: Record<string, unknown>): string | null {
  if (!('id' in v) || Object.keys(v).length > 4) return null
  for (const k of ['label', 'name', 'title', 'fullName', 'email', 'code']) if (typeof v[k] === 'string' && v[k]) return v[k]
  return typeof v.id === 'string' && Object.keys(v).length <= 2 ? v.id : null
}

function formatObject(entityType: AuditEntityType, field: string, v: Record<string, unknown>, sep: string): string {
  const name = relationName(v)
  if (name) return name
  return Object.entries(v)
    .filter(([k, x]) => k !== 'id' && !isEmptyValue(x))
    .map(([k, x]) => `${childLabel(entityType, field, k)}: ${formatAny(entityType, k, x, true)}`)
    .join(sep)
}

function formatAny(entityType: AuditEntityType, field: string, v: unknown, nested: boolean): string {
  if (isEmptyValue(v)) return ''
  if (Array.isArray(v))
    return v
      .map((x, i) => {
        const s = isObject(x) ? formatObject(entityType, field, x, ' · ') : formatAny(entityType, field, x, true)
        return isObject(x) && !nested ? `${i + 1}. ${s}` : s
      })
      .join(nested || !v.some(isObject) ? ', ' : '\n')
  if (isObject(v)) return formatObject(entityType, field, v, nested ? ', ' : '\n')
  return formatScalar(entityType, field, v)
}

/** Giá trị của một trường → chữ tiếng Việt; '' = trống */
export const formatValue = (entityType: AuditEntityType, field: string, v: unknown) => formatAny(entityType, field, v, false)

/** So hai mảng giá trị đơn hoặc quan hệ (quyền, thẻ, người duyệt…): phần bỏ / thêm / giữ. null = không phải mảng đơn */
export function diffList(entityType: AuditEntityType, field: string, from: unknown, to: unknown) {
  const simple = (v: unknown): v is unknown[] => Array.isArray(v) && v.every((x) => !Array.isArray(x) && (!isObject(x) || relationName(x) !== null))
  const a = simple(from) ? from : from == null ? [] : null
  const b = simple(to) ? to : to == null ? [] : null
  if (!a || !b || (!a.length && !b.length)) return null
  const fmt = (v: unknown) => (isObject(v) ? (relationName(v) ?? '') : formatScalar(entityType, field, v))
  const before = a.map(fmt)
  const after = b.map(fmt)
  const removed = before.filter((x) => !after.includes(x))
  const added = after.filter((x) => !before.includes(x))
  const kept = after.filter((x) => before.includes(x))
  return { removed, added, kept, reordered: !removed.length && !added.length && before.join('\n') !== after.join('\n') }
}

/** Tách phần giống nhau ở đầu và cuối để chỉ tô phần khác; null khi gần như khác hẳn */
export function diffText(from: string, to: string) {
  if (from === to || Math.max(from.length, to.length) < 24) return null
  // Theo ký tự Unicode, không cắt đôi emoji
  const a = Array.from(from)
  const b = Array.from(to)
  const min = Math.min(a.length, b.length)
  let start = 0
  while (start < min && a[start] === b[start]) start++
  let end = 0
  while (end < min - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++
  if (start + end < min * 0.3) return null
  return {
    head: a.slice(0, start).join(''),
    from: a.slice(start, a.length - end).join(''),
    to: b.slice(start, b.length - end).join(''),
    tail: end ? a.slice(a.length - end).join('') : '',
  }
}

/** "Chrome 130 · macOS" */
export function describeUserAgent(ua: string | null) {
  if (!ua) return 'Không ghi nhận'
  const browser = [
    [/Edg(?:e|A|iOS)?\/(\d+)/, 'Edge'],
    [/OPR\/(\d+)/, 'Opera'],
    [/(?:Firefox|FxiOS)\/(\d+)/, 'Firefox'],
    [/(?:Chrome|CriOS)\/(\d+)/, 'Chrome'],
    [/Version\/(\d+)[^ ]* (?:Mobile\/\S+ )?Safari/, 'Safari'],
  ].map(([re, name]) => {
    const m = ua.match(re as RegExp)
    return m ? `${name as string} ${m[1]}` : null
  }).find(Boolean)
  const os = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : null
  return [browser, os].filter(Boolean).join(' · ') || (ua.length > 80 ? `${ua.slice(0, 80)}…` : ua)
}

/** Dùng trong CSV: "Giá: 99.000 ₫ → 89.000 ₫" */
export const changeToText = (entityType: AuditEntityType, c: { field: string; from: unknown; to: unknown }) =>
  `${fieldLabel(entityType, c.field)}: ${formatValue(entityType, c.field, c.from) || 'Trống'} → ${formatValue(entityType, c.field, c.to) || 'Trống'}`

