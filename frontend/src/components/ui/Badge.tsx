import { cn } from "../../utils/cn";
import type { ReviewStatus } from "../../types/domain";

function toSafeStatus(status?: string): ReviewStatus | "OVERDUE" {
  if (status === "SUBMITTED" || status === "APPROVED" || status === "REJECTED" || status === "PENDING" || status === "OVERDUE") {
    return status;
  }
  return "PENDING";
}

export function StatusBadge({ status }: { status?: ReviewStatus | "OVERDUE" | string | null }) {
  const safeStatus = toSafeStatus(status || "PENDING");
  
  const styles: Record<ReviewStatus | "OVERDUE", string> = {
    PENDING: "bg-[#FEF3C7] text-[#D97706]",
    SUBMITTED: "bg-[#EEF2FF] text-[#4F46E5]",
    APPROVED: "bg-[#D1FAE5] text-[#059669]",
    REJECTED: "bg-[#FEE2E2] text-[#DC2626]",
    OVERDUE: "bg-[#FEE2E2] text-[#DC2626]",
  };

  return (
    <span className={cn("inline-flex items-center gap-1 rounded-[9999px] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide", styles[safeStatus])}>
      {safeStatus === "OVERDUE" && (
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )}
      {safeStatus}
    </span>
  );
}

export function RoleBadge({ role }: { role: "ADMIN" | "EMPLOYEE" | string }) {
  const isAdmin = role === "ADMIN";
  return (
    <span className={cn(
      "inline-flex items-center rounded-[9999px] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
      isAdmin ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-600"
    )}>
      {role}
    </span>
  );
}
