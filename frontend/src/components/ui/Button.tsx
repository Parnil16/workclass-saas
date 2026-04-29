import type { ButtonHTMLAttributes, PropsWithChildren } from "react";
import { cn } from "../../utils/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "icon-only";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-indigo-600 text-white hover:bg-indigo-700 border border-transparent",
  secondary: "bg-slate-100 text-slate-800 hover:bg-slate-200 border border-transparent",
  ghost: "bg-transparent text-indigo-600 hover:bg-indigo-50 border border-indigo-200",
  danger: "bg-red-600 text-white hover:bg-red-700 border border-transparent",
  "icon-only": "bg-transparent text-slate-500 hover:bg-slate-100 p-0 border border-transparent",
};

const sizes: Record<Size, string> = {
  sm: "h-7 px-3 text-xs",
  md: "h-9 px-4 text-sm",
  lg: "h-11 px-6 text-base",
};

export function Button({
  children,
  className,
  variant = "primary",
  size = "md",
  isLoading = false,
  disabled,
  ...props
}: PropsWithChildren<ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; isLoading?: boolean }>) {
  const isIconOnly = variant === "icon-only";

  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-[8px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        !isIconOnly && sizes[size],
        isIconOnly && (size === "sm" ? "h-7 w-7" : size === "lg" ? "h-11 w-11" : "h-9 w-9"),
        className
      )}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      ) : (
        children
      )}
    </button>
  );
}
