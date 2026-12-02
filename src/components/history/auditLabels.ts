import type { Tone } from '@/components/ui'
import type { AuditAction, AuditEntityType, AuditLog, PlanInterval } from '@/types'
import { CASE_MODE_LABEL, DIFFICULTY_LABEL, STATUS_LABEL as CASE_STATUS, TAXONOMY_LABEL } from '@/pages/cases/caseLabels'
import {
  AUDIENCE_LABEL,
  FORMAT_LABEL,
  PARTICIPATION_LABEL,
  SCALE_LABEL,
  STATUS_LABEL as COMPETITION_STATUS,
} from '@/pages/competitions/competitionLabels'
import { GOAL_LABEL, LEARNER_TYPE_LABEL, REVIEW_LABEL } from '@/pages/learner-profiles/learnerLabels'
import { CASE_LIMIT_PERIODS, cycleLabel, INTERVAL_LABEL, ORDER_ACTION, ORDER_PROVIDER, ORDER_STATUS } from '@/pages/plans/planLabels'
import { ACTION_OPTIONS } from '@/pages/skills/skillLabels'
import { SUBMISSION_STATUS_LABEL } from '@/pages/submissions/submissionLabels'
import { AREA_LABEL, CATEGORY_LABEL, TYPE_LABEL } from '@/pages/support-reports/supportLabels'
import { CASE_FIELD_LABEL, ROLE_LABEL as TEAM_ROLE, SLOT_LABEL, STATUS_LABEL as TEAM_POST_STATUS } from '@/pages/team-posts/teamPostLabels'
import { STATUS_LABEL as USER_STATUS } from '@/pages/users/userLabels'

export const ENTITY_LABEL: Record<AuditEntityType, string> = {
  case: 'Case',
  taxonomy: 'Danh mục case',
  skill: 'Kỹ năng',
  submission: 'Bài nộp',
  competition: 'Cuộc thi',
  competition_suggestion: 'Gợi ý cuộc thi',
  team_post: 'Tin Tìm Đồng Gà',
  learner_profile: 'Hồ sơ rèn luyện',
  support_report: 'Báo cáo & góp ý',
  material: 'Tài liệu',
  material_category: 'Danh mục tài liệu',
  user: 'Người dùng',
  role: 'Vai trò',
  plan: 'Gói dịch vụ',
  billing_settings: 'Cấu hình thanh toán',
  bank_transaction: 'Giao dịch ngân hàng',
  order: 'Đơn hàng',
  waitlist: 'Danh sách chờ Coach',
  approval_flow: 'Cấu hình duyệt',
  xp_rules: 'Luật điểm XP',
  team_match_settings: 'Ghép nhóm giải case',
  skill_settings: 'Tăng / giảm điểm kỹ năng',
  roadmap: 'Lộ trình đề xuất',
  season: 'Mùa xếp hạng',
  ai_rubric: 'Rubric chấm AI',
  home_section: 'Section trang Home',
  home_mentor: 'Mentor trang Home',
  home_review: 'Đánh giá trang Home',
}

export const ENTITY_TYPES = Object.keys(ENTITY_LABEL) as AuditEntityType[]

/** Trang CMS của đối tượng (danh sách khi loại đó không có trang riêng) */
export function entityLink(type: AuditEntityType, id: string): string | null {
  const e = encodeURIComponent(id)
  switch (type) {
    case 'case':
      return `/cases/${e}`
    case 'taxonomy':
      return '/case-taxonomies'
    case 'skill':
      return '/skills'
    case 'submission':
      return `/submissions/${e}`
    case 'competition':
      return `/competitions/${e}`
    case 'competition_suggestion':
      return '/competition-suggestions'
    case 'team_post':
      return '/team-posts'
    case 'learner_profile':
      return `/learner-profiles/${e}`
    case 'support_report':
      return '/support-reports'
    case 'material':
      return `/materials/${e}`
    case 'material_category':
      return '/materials/categories'
    case 'user':
      return `/users/${e}`
    case 'role':
      return '/roles'
    case 'plan':
      return `/plans/${e}`
    case 'billing_settings':
      return '/billing-settings'
    case 'bank_transaction':
      return `/bank-transactions?tx=${e}`
    case 'order':
      return `/orders?order=${e}`
    case 'waitlist':
      return '/waitlist/coach'
    case 'approval_flow':
      return '/approval-settings'
    case 'xp_rules':
      return '/xp-rules'
    case 'team_match_settings':
      return '/team-match'
    case 'skill_settings':
      return '/skills?tab=growth'
    case 'roadmap':
      return '/skills?tab=roadmap'
    case 'ai_rubric':
      return `/ai-rubrics/${e}`
    case 'home_section':
      return '/home-page'
    case 'home_mentor':
      return '/home-page?tab=mentors'
    case 'home_review':
      return '/home-page?tab=reviews'
    default:
      return null
  }
}

/* ---------- Hành động, người làm ---------- */

export const ACTION_LABEL: Record<AuditAction, string> = { create: 'Tạo mới', update: 'Chỉnh sửa', delete: 'Xoá', custom: 'Thao tác khác' }
export const ACTION_TONE: Record<AuditAction, Tone> = { create: 'green', update: 'blue', delete: 'red', custom: 'purple' }

const EVENT_LABEL: Record<string, string> = {
  'order.confirm': 'Xác nhận đã nhận tiền',
  'order.cancel': 'Huỷ đơn',
  'bank_transaction.match': 'Ghép giao dịch vào đơn',
  'bank_transaction.resolve': 'Đánh dấu đã xử lý giao dịch',
  'user.reset_password': 'Đặt lại mật khẩu',
  'user.premium_grant': 'Cấp Premium',
  'user.premium_revoke': 'Thu hồi Premium',
  'competition.approve': 'Duyệt đề xuất',
  'competition.reject': 'Từ chối đề xuất',
  'learner_profile.approve': 'Duyệt hồ sơ',
  'learner_profile.reject': 'Từ chối hồ sơ',
  'submission.grade': 'Chấm bài',
  'skill.recompute': 'Tính lại điểm kỹ năng',
  'xp.rules': 'Sửa luật XP',
  'xp.rebuild': 'Tính lại sổ XP',
  'xp.adjust': 'Điều chỉnh XP',
}

export const actionLabel = (l: Pick<AuditLog, 'action' | 'event'>) => (l.event ? (EVENT_LABEL[l.event] ?? (l.action === 'custom' ? l.event : ACTION_LABEL[l.action])) : (ACTION_LABEL[l.action] ?? l.action))

const ROLE_LABEL: Record<string, string> = { admin: 'Quản trị viên', mentor: 'Mentor', user: 'Người học' }
export const roleLabel = (code: string) => ROLE_LABEL[code] ?? code

export const actorName = (l: Pick<AuditLog, 'actor'>) => l.actor?.fullName || l.actor?.email || 'Hệ thống'

/* ---------- Tên trường ---------- */

/** Trường dùng chung nhiều loại */
const COMMON: Record<string, string> = {
  id: 'Mã',
  code: 'Mã',
  name: 'Tên',
  nameEn: 'Tên (tiếng Anh)',
  title: 'Tiêu đề',
  slug: 'Đường dẫn',
  summary: 'Tóm tắt',
  description: 'Mô tả',
  content: 'Nội dung',
  status: 'Trạng thái',
  type: 'Loại',
  note: 'Ghi chú',
  sortOrder: 'Thứ tự',
  isActive: 'Đang bật',
  isFeatured: 'Nổi bật',
  coverUrl: 'Ảnh bìa',
  email: 'Email',
  approval: 'Duyệt nhiều cấp',
  decision: 'Quyết định',
  currentLevel: 'Cấp hiện tại',
  user: 'Người dùng',
  userId: 'Người dùng',
  url: 'Liên kết',
  size: 'Dung lượng',
  mimeType: 'Loại tệp',
  createdAt: 'Tạo lúc',
  updatedAt: 'Cập nhật lúc',
  createdBy: 'Người tạo',
  publishedAt: 'Xuất bản lúc',
  reviewedAt: 'Duyệt / từ chối lúc',
  reviewedBy: 'Người duyệt',
  reviewNote: 'Lý do từ chối',
  reason: 'Lý do',
  weight: 'Trọng số',
  maxScore: 'Điểm tối đa',
  score: 'Điểm',
  comment: 'Nhận xét',
  skill: 'Kỹ năng',
  skillId: 'Kỹ năng',
  level: 'Cấp',
  easy: 'Dễ',
  medium: 'Trung bình',
  hard: 'Khó',
  difficulty: 'Độ khó',
  bio: 'Giới thiệu',
  major: 'Ngành học',
  school: 'Trường',
}

const FIELDS: Partial<Record<AuditEntityType, Record<string, string>>> = {
  material: {
    kind: 'Dạng tài liệu',
    fileUrl: 'File',
    fileName: 'Tên file',
    fileSize: 'Dung lượng file',
    externalUrl: 'Liên kết',
    category: 'Danh mục',
    access: 'Quyền xem',
  },
  case: {
    company: 'Doanh nghiệp',
    pdfUrl: 'File đề PDF',
    pdfName: 'Tên file đề',
    pdfSize: 'Dung lượng file đề',
    documents: 'Tài liệu đính kèm',
    estimatedMinutes: 'Thời gian làm (phút)',
    mode: 'Hình thức giải',
    field: 'Lĩnh vực',
    fieldId: 'Lĩnh vực',
    industry: 'Ngành',
    industryId: 'Ngành',
    level: 'Level',
    levelId: 'Level',
    isFree: 'Miễn phí (freemium)',
    maxAttempts: 'Số lần làm tối đa',
    editWindowMinutes: 'Thời gian được rút bài (phút)',
    solutionContent: 'Dẫn giải mẫu',
    solutionPdfUrl: 'PDF dẫn giải',
    solutionPdfName: 'Tên PDF dẫn giải',
    criteria: 'Tiêu chí chấm',
    skills: 'Kỹ năng rèn luyện',
    caseSkills: 'Kỹ năng rèn luyện',
    viewCount: 'Lượt xem',
  },
  taxonomy: { type: 'Loại danh mục', isActive: 'Đang dùng', code: 'Mã lĩnh vực AI' },
  skill: { icon: 'Icon', color: 'Màu', isActive: 'Đang dùng', cases: 'Case đang gán', case: 'Case' },
  submission: {
    case: 'Case',
    caseStudy: 'Case',
    team: 'Nhóm',
    attemptNo: 'Lần làm',
    content: 'Bài làm / ghi chú',
    attachments: 'File đính kèm',
    submitNote: 'Lời nhắn khi nộp',
    deadlineAt: 'Hết giờ lúc',
    fileRequired: 'Bắt buộc nộp file',
    wordCount: 'Số chữ',
    submittedAt: 'Nộp lúc',
    editableUntil: 'Được rút bài tới',
    selfAssessment: 'Tự đánh giá',
    selfScore: 'Điểm tự đánh giá',
    selfAssessedAt: 'Tự đánh giá lúc',
    gradeItems: 'Điểm từng tiêu chí',
    items: 'Điểm từng tiêu chí',
    criterionId: 'Tiêu chí',
    score: 'Điểm chấm',
    feedback: 'Nhận xét chung',
    gradeSource: 'Nguồn chấm',
    gradedBy: 'Người chấm',
    gradedAt: 'Trả kết quả lúc',
  },
  competition: {
    name: 'Tên cuộc thi',
    organizer: 'Đơn vị tổ chức',
    field: 'Lĩnh vực',
    prize: 'Giải thưởng (mô tả)',
    teamMin: 'Số thành viên tối thiểu',
    teamMax: 'Số thành viên tối đa',
    location: 'Địa điểm',
    registerUrl: 'Link đăng ký',
    registrationOpensAt: 'Mở đăng ký',
    registrationDeadline: 'Hạn đăng ký',
    eventDate: 'Ngày kết thúc',
    eventStartDate: 'Ngày bắt đầu',
    audience: 'Đối tượng',
    audienceOther: 'Đối tượng (tự nhập)',
    format: 'Hình thức',
    participation: 'Thể thức tham gia',
    scale: 'Quy mô',
    scaleOther: 'Quy mô (tự nhập)',
    rounds: 'Vòng thi',
    startDate: 'Bắt đầu',
    endDate: 'Kết thúc',
    prizes: 'Cơ cấu giải thưởng',
    first: 'Giải nhất',
    second: 'Giải nhì',
    third: 'Giải ba',
    contact: 'Liên hệ',
    role: 'Chức vụ',
    phone: 'Điện thoại',
    address: 'Địa chỉ',
    fanpageUrl: 'Fanpage',
    submittedBy: 'Người đề xuất',
    submitterIsOrganizer: 'Người gửi thuộc ban tổ chức',
    submitterNote: 'Lời nhắn của người gửi',
  },
  competition_suggestion: { name: 'Tên cuộc thi', url: 'Link cuộc thi' },
  team_post: {
    owner: 'Chủ tin',
    competition: 'Cuộc thi',
    caseStudy: 'Case',
    rolesNeeded: 'Vai trò cần',
    slots: 'Lịch họp',
    teamSize: 'Số thành viên',
    contactUrl: 'Link liên hệ',
    goal: 'Mục tiêu',
    fields: 'Lĩnh vực',
    experience: 'Kinh nghiệm',
    minHours: 'Số giờ tối thiểu / tuần',
    posterProfile: 'Hồ sơ người đăng',
    viewCount: 'Lượt xem',
    interestCount: 'Lượt quan tâm',
  },
  learner_profile: {
    isLooking: 'Đang tìm đồng đội',
    roles: 'Vai trò mạnh',
    goals: 'Mục tiêu',
    slots: 'Lịch rảnh',
    contactUrl: 'Link liên hệ',
    city: 'Thành phố',
    hoursPerWeek: 'Số giờ / tuần',
    experience: 'Kinh nghiệm',
    portfolioUrl: 'Portfolio',
    learnerType: 'Bạn đang là',
    interests: 'Lĩnh vực quan tâm',
    focusSkills: 'Kỹ năng muốn tập trung',
    reviewStatus: 'Trạng thái duyệt',
    submittedAt: 'Gửi lúc',
  },
  support_report: {
    category: 'Nhóm vấn đề',
    area: 'Xảy ra tại',
    attachmentUrl: 'Tệp đính kèm',
    attachmentName: 'Tên tệp đính kèm',
    resolvedAt: 'Xử lý lúc',
  },
  user: {
    fullName: 'Họ và tên',
    phone: 'Điện thoại',
    avatarUrl: 'Ảnh đại diện',
    avatarColor: 'Màu ảnh đại diện',
    avatarFrame: 'Khung ảnh đại diện',
    title: 'Danh hiệu',
    cardStyle: 'Kiểu thẻ',
    emailVerifiedAt: 'Xác minh email lúc',
    role: 'Vai trò',
    roleId: 'Vai trò',
    password: 'Mật khẩu',
    passwordHash: 'Mật khẩu',
    tokenVersion: 'Phiên đăng nhập',
    googleId: 'Tài khoản Google',
    lastLoginAt: 'Đăng nhập gần nhất',
    premiumUntil: 'Hạn Premium',
    plan: 'Gói dịch vụ',
    planId: 'Gói dịch vụ',
    schoolYear: 'Năm học',
    cvUrl: 'CV',
    portfolioUrl: 'Portfolio',
    linkedinUrl: 'LinkedIn',
    onboarding: 'Khảo sát ban đầu',
    onboardedAt: 'Hoàn thành khảo sát lúc',
    notificationPrefs: 'Cài đặt thông báo',
    privacy: 'Cài đặt riêng tư',
    days: 'Số ngày',
    until: 'Tới ngày',
    lifetime: 'Trọn đời',
    totalXp: 'Tổng XP',
    xpAdjustment: 'Điều chỉnh XP',
    amount: 'Số XP',
  },
  role: { code: 'Mã vai trò', name: 'Tên vai trò', isSystem: 'Vai trò hệ thống' },
  plan: {
    code: 'Mã gói',
    name: 'Tên gói',
    tagline: 'Mô tả ngắn',
    taglineEn: 'Mô tả ngắn (tiếng Anh)',
    tier: 'Bậc gói',
    prices: 'Chu kỳ giá',
    label: 'Nhãn',
    labelEn: 'Nhãn (tiếng Anh)',
    interval: 'Đơn vị chu kỳ',
    intervalCount: 'Số đơn vị',
    price: 'Giá',
    compareAtPrice: 'Giá gạch ngang',
    badge: 'Huy hiệu',
    badgeEn: 'Huy hiệu (tiếng Anh)',
    durationDays: 'Thời hạn (ngày)',
    features: 'Quyền lợi',
    featuresEn: 'Quyền lợi (tiếng Anh)',
    permissions: 'Quyền của gói',
    caseLimit: 'Lượt giải case',
    caseLimitPeriod: 'Chu kỳ lượt giải',
    isDefault: 'Mặc định',
    isHighlighted: 'Nổi bật',
  },
  bank_transaction: { status: 'Trạng thái', reason: 'Lý do', order: 'Đơn hàng', note: 'Ghi chú', handledBy: 'Người xử lý', handledAt: 'Xử lý lúc' },
  billing_settings: {
    sepayEnabled: 'Bật SePay',
    sepayAuth: 'Cách xác thực webhook',
    sepayWebhookSecret: 'Khoá webhook SePay',
    sepayApiToken: 'API token SePay',
    sepayLateMinutes: 'Nhận tiền muộn (phút)',
    changePolicy: 'Chính sách đổi gói',
    allowDowngrade: 'Cho phép hạ gói',
    allowRenew: 'Cho phép gia hạn',
    bankBin: 'Mã BIN ngân hàng',
    bankName: 'Ngân hàng',
    bankAccountNo: 'Số tài khoản',
    bankAccountName: 'Tên chủ tài khoản',
    transferPrefix: 'Tiền tố nội dung chuyển khoản',
    supportText: 'Hướng dẫn hỗ trợ',
    supportTextEn: 'Hướng dẫn hỗ trợ (tiếng Anh)',
  },
  order: {
    code: 'Mã đơn',
    plan: 'Gói',
    planName: 'Tên gói',
    planPrice: 'Chu kỳ giá',
    interval: 'Đơn vị chu kỳ',
    intervalCount: 'Số đơn vị',
    price: 'Giá chu kỳ',
    credit: 'Khấu trừ gói cũ',
    amount: 'Số tiền phải trả',
    action: 'Loại giao dịch',
    provider: 'Hình thức thanh toán',
    failReason: 'Lý do thất bại',
    paidAt: 'Thanh toán lúc',
    periodStart: 'Bắt đầu hiệu lực',
    periodEnd: 'Hết hạn',
    lifetime: 'Trọn đời',
    expiresAt: 'Hạn thanh toán',
    handledBy: 'Người xử lý',
    creditSources: 'Nguồn khấu trừ',
    creditUsed: 'Đã khấu trừ sang đơn khác',
    transferContent: 'Nội dung chuyển khoản',
    closedAt: 'Đóng lúc',
  },
  waitlist: { name: 'Họ tên' },
  approval_flow: {
    type: 'Tính năng',
    isActive: 'Bật duyệt nhiều cấp',
    steps: 'Các cấp duyệt',
    name: 'Tên cấp',
    approvers: 'Người duyệt',
    approverIds: 'Người duyệt',
  },
  xp_rules: {
    value: 'Luật điểm',
    difficulty: 'XP theo độ khó',
    bonusMinScore: 'Ngưỡng điểm thưởng',
    bonusRatio: 'Tỷ lệ thưởng',
    streakXp: 'XP chuỗi ngày',
  },
  team_match_settings: {
    enabled: 'Cho phép ghép nhóm',
    minLevel: 'Level tối thiểu',
    confirmSeconds: 'Thời gian xác nhận (giây)',
    leaderHours: 'Hạn chọn nhóm trưởng (giờ)',
    submitHours: 'Hạn nộp bài (giờ)',
    fields: 'Trường thông tin',
    fieldIds: 'Lĩnh vực được chọn',
    sizes: 'Quy mô đội',
    difficulties: 'Độ khó',
  },
  skill_settings: {
    value: 'Cấu hình',
    difficulty: 'Hệ số độ khó',
    initialValue: 'Điểm khởi đầu',
    learningRate: 'Tốc độ học (k)',
    maxGain: 'Tăng tối đa / bài',
    maxLoss: 'Giảm tối đa / bài',
    lossFactor: 'Hệ số giảm',
    repeatFactor: 'Hệ số làm lại',
    groupFactor: 'Hệ số giải nhóm',
  },
  ai_rubric: {
    field: 'Lĩnh vực AI',
    criteria: 'Tiêu chí rubric',
    key: 'Mã tiêu chí',
    bands: 'Mô tả mức điểm',
    descriptor: 'Mô tả',
    evalSteps: 'Các bước chấm',
    skills: 'Kỹ năng',
    vi: 'Tiếng Việt',
    en: 'Tiếng Anh',
    version: 'Phiên bản AI',
    syncStatus: 'Trạng thái đồng bộ',
    syncedAt: 'Đồng bộ lúc',
    lastError: 'Lỗi gần nhất',
    updatedBy: 'Người sửa',
  },
  roadmap: {
    value: 'Các chặng',
    steps: 'Các chặng',
    goal: 'Mục tiêu',
    title: 'Tên chặng',
    weeks: 'Thời gian',
    tags: 'Thẻ',
    targetCases: 'Số case cần đạt',
    action: 'Nút hành động',
  },
}

/** Nhãn riêng của trường con bên trong một nhóm (chu kỳ giá, tiêu chí, vòng thi…) */
const NESTED: Record<string, Record<string, string>> = {
  prices: { isActive: 'Đang bật', isDefault: 'Mặc định', name: 'Nhãn' },
  criteria: { name: 'Tên tiêu chí', description: 'Mô tả tiêu chí' },
  rounds: { name: 'Tên vòng', format: 'Hình thức vòng', description: 'Mô tả vòng' },
  contact: { name: 'Người liên hệ' },
  approval: { status: 'Trạng thái' },
  steps: { name: 'Tên cấp' },
  documents: { name: 'Tên tài liệu' },
  attachments: { name: 'Tên tệp' },
}

/**
 * Tách tên trường của lịch sử: "criteria[Phân tích].weight" → nhóm "criteria", mục "Phân tích", phần sau "weight".
 * Tên mục do người dùng đặt nên có thể chứa dấu chấm, ngoặc.
 */
function parseField(field: string): { group: string; item: string | null; rest: string | null } {
  const child = /^(\w+)\[(.*)\](?:\.(\w+))?$/s.exec(field)
  if (child) return { group: child[1], item: child[2], rest: child[3] ?? null }
  const dot = field.indexOf('.')
  return dot < 0 ? { group: field, item: null, rest: null } : { group: field.slice(0, dot), item: null, rest: field.slice(dot + 1) }
}

/** Tên thuộc tính thật ở cuối: "prices[1 month].price" → "price" */
export const leafField = (field: string) => {
  const { group, rest } = parseField(field)
  return rest ?? group
}

/** Chu kỳ giá lưu dạng "Gói học kỳ 6 month" → "Gói học kỳ 6 tháng" */
const itemLabel = (group: string, item: string) =>
  group === 'prices'
    ? item.replace(/(\d+) (day|month|year|lifetime)( #\d+)?$/, (_, n: string, unit: PlanInterval, dup: string | undefined) => cycleLabel(unit, Number(n)) + (dup ?? ''))
    : item

/** Nhãn một khoá bên trong giá trị dạng đối tượng của trường `parent` */
export const childLabel = (entityType: AuditEntityType, parent: string, key: string) =>
  NESTED[leafField(parent)]?.[key] ?? FIELDS[entityType]?.[key] ?? COMMON[key] ?? key

/** Nhãn tiếng Việt của trường; không có trong bảng thì trả nguyên tên */
export function fieldLabel(entityType: AuditEntityType, field: string): string {
  const own = FIELDS[entityType] ?? {}
  const { group, item, rest } = parseField(field)
  return [own[group] ?? COMMON[group] ?? group, item === null ? null : itemLabel(group, item), rest === null ? null : childLabel(entityType, group, rest)]
    .filter(Boolean)
    .join(' › ')
}

/* ---------- Giá trị enum ---------- */

const MONEY: Partial<Record<AuditEntityType, Set<string>>> = {
  plan: new Set(['price', 'compareAtPrice']),
  bank_transaction: new Set(['amount']),
  order: new Set(['price', 'amount', 'credit', 'creditUsed']),
  competition: new Set(['first', 'second', 'third']),
}
export const isMoneyField = (entityType: AuditEntityType, field: string) => MONEY[entityType]?.has(leafField(field)) ?? false

const pick = <K extends string>(m: Record<K, { label: string }>) => Object.fromEntries((Object.keys(m) as K[]).map((k) => [k, m[k].label])) as Record<string, string>
const toMap = (opts: { value: string; label: string }[]) => Object.fromEntries(opts.map((o) => [o.value, o.label]))
const APPROVAL_STATUS: Record<string, string> = { pending: 'Đang chờ', approved: 'Đã duyệt', rejected: 'Từ chối', cancelled: 'Đã huỷ' }
const DECISION: Record<string, string> = { approve: 'Duyệt', reject: 'Từ chối' }
const NEW_DONE = { new: 'Mới', done: 'Đã xử lý' }

const ENUMS: Partial<Record<AuditEntityType, Record<string, Record<string, string>>>> = {
  case: { status: CASE_STATUS, difficulty: DIFFICULTY_LABEL, mode: CASE_MODE_LABEL },
  taxonomy: { type: TAXONOMY_LABEL },
  submission: { status: SUBMISSION_STATUS_LABEL, gradeSource: { mentor: 'Mentor', ai: 'AI' } },
  competition: { status: COMPETITION_STATUS, audience: AUDIENCE_LABEL, format: FORMAT_LABEL, participation: PARTICIPATION_LABEL, scale: SCALE_LABEL },
  competition_suggestion: { status: NEW_DONE },
  team_post: { status: TEAM_POST_STATUS, rolesNeeded: TEAM_ROLE, slots: SLOT_LABEL, fields: CASE_FIELD_LABEL },
  learner_profile: { reviewStatus: REVIEW_LABEL, learnerType: LEARNER_TYPE_LABEL, goals: GOAL_LABEL, roles: TEAM_ROLE, slots: SLOT_LABEL },
  support_report: { status: { new: 'Chưa xử lý', done: 'Đã xử lý' }, type: TYPE_LABEL, category: CATEGORY_LABEL, area: AREA_LABEL },
  user: { status: USER_STATUS },
  plan: { interval: INTERVAL_LABEL, caseLimitPeriod: toMap(CASE_LIMIT_PERIODS) },
  billing_settings: { changePolicy: { prorate: 'Khấu trừ phần chưa dùng', reset: 'Bắt đầu lại, không khấu trừ' }, sepayAuth: { hmac: 'HMAC-SHA256', apikey: 'API Key' } },
  bank_transaction: { status: { matched: 'Đã khớp đơn', review: 'Cần xử lý', resolved: 'Đã xử lý' } },
  order: { status: pick(ORDER_STATUS), action: pick(ORDER_ACTION), provider: ORDER_PROVIDER, interval: INTERVAL_LABEL },
  approval_flow: { type: { competition_proposal: 'Đề xuất cuộc thi', learner_profile: 'Hồ sơ rèn luyện' } },
  roadmap: { goal: GOAL_LABEL, action: toMap(ACTION_OPTIONS) },
  material: { status: { draft: 'Bản nháp', published: 'Đã xuất bản' }, access: { free: 'Free', premium: 'Trả phí' }, kind: { pdf: 'PDF', video: 'Video', article: 'Bài viết', link: 'Liên kết' } },
  ai_rubric: { syncStatus: { synced: 'Đã đồng bộ', pending: 'Đang chờ gửi', failed: 'Lỗi đồng bộ' } },
}

export function enumLabel(entityType: AuditEntityType, field: string, value: unknown): string | null {
  if (typeof value !== 'string') return null
  const { group, rest } = parseField(field)
  // Duyệt nhiều cấp gộp vào cuộc thi / hồ sơ: trạng thái của yêu cầu duyệt, không phải của đối tượng
  if (group === 'approval' && rest === 'status') return APPROVAL_STATUS[value] ?? null
  if (rest === 'decision' || group === 'decision') return DECISION[value] ?? null
  const map = ENUMS[entityType]?.[leafField(field)]
  return map && Object.hasOwn(map, value) ? map[value] : null
}
