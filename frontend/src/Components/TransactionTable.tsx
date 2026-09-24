import { useState } from 'react'
import { ActionIcon, Loader, Table, Tooltip } from '@mantine/core'
import { IconArrowDownLeft, IconArrowUpRight, IconEye } from '@tabler/icons-react'
import StatusBadge from './StatusBadge'
import DetailModal, { type DetailField } from './DetailModal'
import { formatDateTime, formatMoney, shortId } from '../lib/format'
import type { Transaction } from '../types'

interface TransactionTableProps {
    transactions: Transaction[] | undefined
    loading?: boolean
    /** When given, each row shows whether money came in or went out for this account. */
    perspectiveAccountId?: string
    emptyMessage?: string
}

const TransactionTable = ({
    transactions,
    loading,
    perspectiveAccountId,
    emptyMessage = 'No transactions yet',
}: TransactionTableProps) => {

    const [selected, setSelected] = useState<Transaction | null>(null)

    if (loading) {
        return (
            <div className="flex justify-center py-12">
                <Loader color="teal" />
            </div>
        )
    }

    if (!transactions || transactions.length === 0) {
        return (
            <div className="text-center py-12 text-gray-400 text-sm">
                {emptyMessage}
            </div>
        )
    }

    /** Every field the API actually returns, so nothing is hidden from you. */
    const detailFields = (t: Transaction): DetailField[] => [
        { label: 'Reference', value: t.txnId, mono: true, copy: t.txnId },
        { label: 'Row id', value: t.id, mono: true },
        { label: 'Status', value: <StatusBadge status={t.transactionStatus} /> },
        { label: 'Amount', value: formatMoney(t.amount) },
        { label: 'From', value: t.fromAccountName },
        { label: 'From account id', value: t.fromAccount, mono: true, copy: t.fromAccount },
        { label: 'To', value: t.toAccountName },
        { label: 'To account id', value: t.toAccount, mono: true, copy: t.toAccount },
        {
            label: 'Idempotency key',
            value: t.idempotencyKey,
            mono: true,
            copy: t.idempotencyKey ?? null,
        },
        { label: 'Created', value: formatDateTime(t.createdAt) },
        { label: 'Completed', value: t.completedAt ? formatDateTime(t.completedAt) : null },
        { label: 'Failure reason', value: t.failureReason, wide: true },
    ]

    return (
        <>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-x-auto">
                <Table highlightOnHover verticalSpacing="sm" horizontalSpacing="md" miw={860}>
                    <Table.Thead className="bg-gray-50">
                        <Table.Tr>
                            {perspectiveAccountId && <Table.Th w={40}></Table.Th>}
                            <Table.Th>Reference</Table.Th>
                            <Table.Th>From</Table.Th>
                            <Table.Th>To</Table.Th>
                            <Table.Th className="text-right">Amount</Table.Th>
                            <Table.Th>Status</Table.Th>
                            <Table.Th>Date</Table.Th>
                            <Table.Th w={60} className="text-center">Details</Table.Th>
                        </Table.Tr>
                    </Table.Thead>

                    <Table.Tbody>
                        {transactions.map((t) => {
                            const outgoing = perspectiveAccountId
                                ? t.fromAccount === perspectiveAccountId
                                : false

                            return (
                                <Table.Tr key={t.txnId}>
                                    {perspectiveAccountId && (
                                        <Table.Td>
                                            {outgoing
                                                ? <IconArrowUpRight size={18} className="text-rose-500" />
                                                : <IconArrowDownLeft size={18} className="text-teal-600" />}
                                        </Table.Td>
                                    )}

                                    <Table.Td>
                                        <Tooltip label={t.txnId} withArrow>
                                            <span className="font-mono text-xs text-gray-600">
                                                {shortId(t.txnId)}
                                            </span>
                                        </Tooltip>
                                    </Table.Td>

                                    <Table.Td>
                                        <span className="text-sm text-gray-700">
                                            {t.fromAccountName ?? shortId(t.fromAccount)}
                                        </span>
                                    </Table.Td>

                                    <Table.Td>
                                        <span className="text-sm text-gray-700">
                                            {t.toAccountName ?? shortId(t.toAccount)}
                                        </span>
                                    </Table.Td>

                                    <Table.Td
                                        className={`text-right font-semibold tabular-nums whitespace-nowrap ${
                                            perspectiveAccountId
                                                ? outgoing ? 'text-rose-600' : 'text-teal-600'
                                                : 'text-gray-800'
                                        }`}
                                    >
                                        {perspectiveAccountId && (outgoing ? '− ' : '+ ')}
                                        {formatMoney(t.amount)}
                                    </Table.Td>

                                    <Table.Td>
                                        {t.transactionStatus === 'FAILED' && t.failureReason
                                            ? (
                                                <Tooltip label={t.failureReason} withArrow>
                                                    <span><StatusBadge status={t.transactionStatus} /></span>
                                                </Tooltip>
                                            )
                                            : <StatusBadge status={t.transactionStatus} />}
                                    </Table.Td>

                                    <Table.Td className="text-xs text-gray-500 whitespace-nowrap">
                                        {formatDateTime(t.createdAt)}
                                    </Table.Td>

                                    <Table.Td className="text-center">
                                        <Tooltip label="View details" withArrow>
                                            <ActionIcon
                                                variant="subtle"
                                                color="teal"
                                                onClick={() => setSelected(t)}
                                            >
                                                <IconEye size={18} />
                                            </ActionIcon>
                                        </Tooltip>
                                    </Table.Td>
                                </Table.Tr>
                            )
                        })}
                    </Table.Tbody>
                </Table>
            </div>

            <DetailModal
                opened={selected !== null}
                onClose={() => setSelected(null)}
                title="Transaction"
                subtitle={selected?.txnId}
                fields={selected ? detailFields(selected) : []}
            />
        </>
    )
}

export default TransactionTable
