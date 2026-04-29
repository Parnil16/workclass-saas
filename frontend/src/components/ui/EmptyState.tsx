import type { PropsWithChildren } from "react";

export function EmptyState({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
      <h3 className="text-base font-semibold text-slate-800">{title}</h3>
      <div className="mt-2 text-sm text-slate-500">{children}</div>
    </div>
  );
}
