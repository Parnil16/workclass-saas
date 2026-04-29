import type { PropsWithChildren, ReactNode } from "react";
import { cn } from "../../utils/cn";

export function Card({ 
  children, 
  className,
  highlightColor,
  header,
  footer
}: PropsWithChildren<{ 
  className?: string;
  highlightColor?: string;
  header?: ReactNode;
  footer?: ReactNode;
}>) {
  return (
    <div className={cn(
      "rounded-[10px] border border-slate-200 bg-white relative overflow-hidden flex flex-col", 
      className
    )}>
      {highlightColor && (
        <div 
          className="absolute left-0 top-0 bottom-0 w-1" 
          style={{ backgroundColor: highlightColor }} 
        />
      )}
      
      {header && (
        <div className="border-b border-slate-100 px-5 py-4">
          {header}
        </div>
      )}
      
      <div className="p-5 flex-1">
        {children}
      </div>

      {footer && (
        <div className="border-t border-slate-100 px-5 py-3 bg-slate-50/50">
          {footer}
        </div>
      )}
    </div>
  );
}
