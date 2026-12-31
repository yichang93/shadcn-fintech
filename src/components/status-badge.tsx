import { Badge } from "@/components/ui/badge"
import type { FullTransaction, TransferRecord } from "@/data/seed"

type Status = FullTransaction["status"] | TransferRecord["status"]

const waiting = "bg-pending-surface text-pending"
const styles = {
  completed: "bg-completed-surface text-completed",
  pending: waiting,
  scheduled: waiting,
  failed: "bg-failed-surface text-failed",
} satisfies Record<Status, string>

export function StatusBadge({ status }: { status: Status }) {
  return (
    <Badge variant="outline" className={styles[status]}>
      {status[0].toUpperCase() + status.slice(1)}
    </Badge>
  )
}
