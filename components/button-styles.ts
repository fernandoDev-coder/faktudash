export type ButtonVariant =
  | "primary"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "print"
  | "ghost";

export type ButtonSize = "sm" | "md" | "full";

const base = "btn inline-flex min-w-0 items-center justify-center gap-2 text-center text-sm font-semibold leading-snug disabled:cursor-not-allowed disabled:opacity-60";

const variants: Record<ButtonVariant, string> = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  success: "btn-primary",
  warning: "btn-warning",
  danger: "btn-danger",
  print: "btn-primary",
  ghost: "btn-ghost",
};

const sizes: Record<ButtonSize, string> = {
  sm: "min-h-10 px-3 py-2",
  md: "min-h-11 px-4 py-2.5",
  full: "min-h-11 w-full px-4 py-2.5",
};

export function buttonClass({
  variant = "primary",
  size = "md",
  className = "",
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  return `${base} ${variants[variant]} ${sizes[size]} ${className}`.trim();
}
