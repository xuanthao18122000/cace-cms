import type { ReactNode } from 'react'
import { BriefcaseBusiness, Trophy, UsersRound } from 'lucide-react'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { BrandLogo, Icon } from '@/components/ui'

const HIGHLIGHTS = [
  { icon: BriefcaseBusiness, title: 'Luyện giải case', text: 'Rèn luyện case kinh doanh có lời giải và chấm điểm' },
  { icon: Trophy, title: 'Cuộc thi', text: 'Tổ chức vòng thi, chấm bài và công bố kết quả' },
  { icon: UsersRound, title: 'Ghép đội', text: 'Kết nối người học tìm đồng đội phù hợp' },
]

/** Khung trang đăng nhập / quên mật khẩu: form bên trái, bảng thương hiệu bên phải */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="auth">
      <main className="auth-panel">
        <div className="auth-top">
          <BrandLogo tone="auto" className="auth-wordmark" />
          <ThemeToggle />
        </div>
        <div className="auth-card">{children}</div>
      </main>
      <section className="auth-brand" aria-hidden="true">
        <BrandLogo tone="white" className="auth-wordmark" />
        <div>
          <h2>Vận hành nền tảng luyện case kinh doanh cho người Việt</h2>
          <ul className="auth-highlights">
            {HIGHLIGHTS.map((h) => (
              <li key={h.title}>
                <Icon icon={h.icon} />
                <span>
                  <b>{h.title}</b>
                  <small>{h.text}</small>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="auth-brand-foot">© {new Date().getFullYear()} CACE · Case Competition Excellence</div>
      </section>
    </div>
  )
}
