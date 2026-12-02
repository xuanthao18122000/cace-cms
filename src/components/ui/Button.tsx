import type { ButtonHTMLAttributes, ReactNode } from 'react'
import clsx from 'clsx'
import { Icon, type IconType } from './Icon'
import { useTooltip } from './useTooltip'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-outline' | 'danger-ghost'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: 'sm' | 'md' | 'lg'
  icon?: IconType
  /** Icon bên phải chữ, vd mũi tên dropdown */
  iconRight?: ReactNode
  loading?: boolean
  block?: boolean
}

export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  iconRight,
  loading,
  block,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={clsx('btn', `btn-${variant}`, size !== 'md' && `btn-${size}`, block && 'btn-block', className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <span className="spin sm" aria-hidden="true" /> : icon && <Icon icon={icon} />}
      {children !== undefined && <span>{children}</span>}
      {iconRight}
    </button>
  )
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconType
  /** Bắt buộc: đọc cho trình đọc màn hình và hiện tooltip */
  label: string
  danger?: boolean
  /** Không viền, không nền */
  plain?: boolean
  size?: 'sm' | 'md'
}

export function IconButton({ icon, label, danger, plain, size = 'md', className, type = 'button', ...rest }: IconButtonProps) {
  // Menu đang mở thì không cần tooltip che lên
  const tip = useTooltip(rest['aria-expanded'] === true ? null : label)
  return (
    <>
      <button
        type={type}
        className={clsx('icon-btn', danger && 'danger', plain && 'plain', size === 'sm' && 'sm', className)}
        aria-label={label}
        {...tip.props}
        {...rest}
      >
        <Icon icon={icon} />
      </button>
      {tip.node}
    </>
  )
}

interface LinkButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: IconType
}

/** Nút dạng chữ màu thương hiệu, dùng trong dòng chữ */
export function LinkButton({ icon, className, children, type = 'button', ...rest }: LinkButtonProps) {
  return (
    <button type={type} className={clsx('link-btn', className)} {...rest}>
      {icon && <Icon icon={icon} />}
      {children}
    </button>
  )
}
