import type { InputHTMLAttributes } from "react";
import { cn } from "../../utils/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  helperText?: string;
}

export function Input({ className, error, helperText, ...props }: InputProps) {
  return (
    <div className="w-full">
      <input
        className={cn(
          "h-10 w-full rounded-[8px] border bg-white px-3 text-sm outline-none transition placeholder:text-slate-400",
          error
            ? "border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500"
            : "border-slate-300 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500",
          className
        )}
        {...props}
      />
      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
      {helperText && !error && <p className="mt-1.5 text-xs text-slate-500">{helperText}</p>}
    </div>
  );
}
