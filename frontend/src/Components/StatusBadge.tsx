import { Badge } from '@mantine/core'
import type { TransactionStatus } from '../types'

const colors: Record<string, string> = {
    SUCCESSFUL: 'teal',
    PENDING: 'yellow',
    FAILED: 'red',
    PENDING_RECONCILIATION: 'orange',
}

const StatusBadge = ({ status }: { status: TransactionStatus | string }) => (
    <Badge color={colors[status] ?? 'gray'} variant="light" radius="sm">
        {status}
    </Badge>
)

export default StatusBadge
