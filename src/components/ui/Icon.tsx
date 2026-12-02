import type { LucideIcon } from 'lucide-react'

/** Icon lấy từ lucide-react; component nhận chính component icon, vd icon={Users} */
export type IconType = LucideIcon

export function Icon({ icon: I, className, size }: { icon: IconType; className?: string; size?: number }) {
  return (
    <I
      className={className ? `i ${className}` : 'i'}
      aria-hidden="true"
      style={size ? { width: size, height: size } : undefined}
    />
  )
}

/** Icon vuông: cúp trắng trên nền xanh (ảnh gốc theo brand guideline, giống favicon của web) - dùng khi sidebar thu gọn. */
export function LogoMark({ className = 'logo-mark' }: { className?: string }) {
  return <img className={className} src="/brand/icon.png" alt="" aria-hidden="true" width={72} height={72} draggable={false} />
}

const LOGO_SRC = { brand: '/brand/cace-logo.png', white: '/brand/cace-logo-white.png' }

/**
 * Logo đầy đủ (Primary Logo trong brand guideline): ảnh gốc cúp + CACE + tagline.
 * `white` cho nền xanh; `auto` đổi bản xanh / trắng theo chế độ sáng / tối (xem .logo-light, .logo-dark).
 */
export function BrandLogo({ className = '', tone = 'brand' }: { className?: string; tone?: 'brand' | 'white' | 'auto' }) {
  const img = (src: string, cls: string) => <img className={cls} src={src} alt="CACE" width={959} height={264} draggable={false} loading="lazy" />
  if (tone !== 'auto') return img(LOGO_SRC[tone], className)
  return (
    <>
      {img(LOGO_SRC.brand, `${className} logo-light`)}
      {img(LOGO_SRC.white, `${className} logo-dark`)}
    </>
  )
}
