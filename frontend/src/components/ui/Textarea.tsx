import React, { TextareaHTMLAttributes, useState } from "react";
import { cn } from "../../utils/cn";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
  helperText?: string;
  maxLength?: number;
}

export function Textarea({ className, error, helperText, maxLength, onChange, ...props }: TextareaProps) {
  const [charCount, setCharCount] = useState(
    typeof props.value === "string" ? props.value.length : typeof props.defaultValue === "string" ? props.defaultValue.length : 0
  );

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setCharCount(e.target.value.length);
    if (onChange) onChange(e);
  };

  return (
    <div className="w-full">
      <textarea
        className={cn(
          "w-full rounded-[8px] border bg-white px-3 py-2 text-sm outline-none transition placeholder:text-slate-400 min-h-[80px] resize-y",
          error
            ? "border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500"
            : "border-slate-300 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500",
          className
        )}
        onChange={handleChange}
        maxLength={maxLength}
        {...props}
      />
      <div className="mt-1.5 flex items-start justify-between gap-2">
        <div>
          {error && <p className="text-xs text-red-600">{error}</p>}
          {helperText && !error && <p className="text-xs text-slate-500">{helperText}</p>}
        </div>
        {maxLength && (
          <p className="text-[11px] text-slate-400 whitespace-nowrap">
            {charCount} / {maxLength}
          </p>
        )}
      </div>
    </div>
  );
}
