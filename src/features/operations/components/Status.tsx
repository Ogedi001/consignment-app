import { cn } from "@/shared/lib/utils";
import type { CommercialState } from "../types";

const labels: Record<CommercialState, string> = {
  DRAFT: "Draft",
  PROPOSED: "Proposal",
  ACCEPTED: "Accepted",
  COMMITTED: "Committed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
};

export function Status({ status }: { status: CommercialState }) {
  const className =
    status === "COMMITTED" ? "border-info/30 bg-info/10 text-blue-800"
      : status === "COMPLETED" ? "border-success/30 bg-success/10 text-green-800"
        : status === "CANCELLED" || status === "EXPIRED" ? "border-border bg-surface text-muted-foreground"
          : "border-warning/30 bg-warning/10 text-amber-800";
  return <span className={cn("inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold", className)}>{labels[status]}</span>;
}
