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

/** Use StatusBadge for completed, pending, scheduled or failed transactions and transfers. Pass the lowercase status. Keep the readable label and the shared semantic colours independent of the amount direction. */
export function StatusBadge({ status }: { status: Status }) {
  return (
    <Badge variant="outline" className={styles[status]}>
      {status[0].toUpperCase() + status.slice(1)}
    </Badge>
  )
}
