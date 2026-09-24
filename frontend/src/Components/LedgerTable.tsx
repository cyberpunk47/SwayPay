import { useState } from 'react'
import { ActionIcon, Badge, Loader, Table, Tooltip } from '@mantine/core'
import { IconEye } from '@tabler/icons-react'
import DetailModal, { type DetailField } from './DetailModal'
import { formatDateTime, formatMoney, shortId } from '../lib/format'
import type { AdminLedgerEntry, LedgerEntry } from '../types'

type AnyEntry = LedgerEntry | AdminLedgerEntry

const isAdminEntry = (e: AnyEntry): e is AdminLedgerEntry =>
    (e as AdminLedgerEntry).accountName !== undefined

interface LedgerTableProps {
    entries: AnyEntry[] | undefined
    loading?: boolean
    /** Admin view adds the account name and user type columns. */
    showAccountColumns?: boolean
    emptyMessage?: string
}

const LedgerTable = ({
    entries,
    loading,
    showAccountColumns = false,
    emptyMessage = 'No ledger entries yet',
}: LedgerTableProps) => {

    const [selected, setSelected] = useState<AnyEntry | null>(null)

    if (loading) {
        return <div className="flex justify-center py-12"><Loader color="teal" /></div>
    }

    if (!entries || entries.length === 0) {
        return <div className="text-center py-12 text-gray-400 text-sm">{emptyMessage}</div>
    }

    const detailFields = (e: AnyEntry): DetailField[] => [
        { label: 'Entry id', value: e.id, mono: true },
        { label: 'Transaction', value: e.transactionId, mono: true, copy: e.transactionId },
        { label: 'Account id', value: e.accountId, mono: true, copy: e.accountId },
        ...(isAdminEntry(e)
            ? [
                { label: 'Account name', value: e.accountName },
                { label: 'Account type', value: e.userType },
              ]
            : []),
        {
            label: 'Direction',
            value: (
                <span className={e.entryType === 'CREDIT' ? 'text-teal-600' : 'text-rose-600'}>
                    {e.entryType}
                </span>
            ),
        },
        { label: 'Amount', value: formatMoney(e.amount) },
        {
            label: 'Signed',
            value: `${e.entryType === 'CREDIT' ? '+' : '−'} ${formatMoney(e.amount)}`,
        },
        { label: 'Posted', value: formatDateTime(e.createdAt) },
    ]

    return (
        <>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-x-auto">
                <Table highlightOnHover verticalSpacing="sm" horizontalSpacing="md" miw={760}>
                    <Table.Thead className="bg-gray-50">
                        <Table.Tr>
                            <Table.Th w={60}>#</Table.Th>
                            <Table.Th>Transaction</Table.Th>
                            {showAccountColumns && <Table.Th>Account</Table.Th>}
                            {showAccountColumns && <Table.Th>Type</Table.Th>}
                            <Table.Th>Direction</Table.Th>
                            <Table.Th className="text-right">Amount</Table.Th>
                            <Table.Th>Posted</Table.Th>
                            <Table.Th w={60} className="text-center">Details</Table.Th>
                        </Table.Tr>
                    </Table.Thead>

                    <Table.Tbody>
                        {entries.map((e) => (
                            <Table.Tr key={e.id}>
                                <Table.Td className="font-mono text-xs text-gray-400">{e.id}</Table.Td>

                                <Table.Td>
                                    <Tooltip label={e.transactionId} withArrow>
                                        <span className="font-mono text-xs text-gray-600">
                                            {shortId(e.transactionId)}
                                        </span>
                                    </Tooltip>
                                </Table.Td>

                                {showAccountColumns && (
                                    <Table.Td className="text-sm text-gray-700">
                                        {isAdminEntry(e) ? e.accountName : shortId(e.accountId)}
                                    </Table.Td>
                                )}

                                {showAccountColumns && (
                                    <Table.Td>
                                        <Badge
                                            variant="light"
                                            radius="sm"
                                            color={isAdminEntry(e) && e.userType === 'SYSTEM' ? 'grape' : 'gray'}
                                        >
                                            {isAdminEntry(e) ? e.userType : '—'}
                                        </Badge>
                                    </Table.Td>
                                )}

                                <Table.Td>
                                    <span className={`text-xs font-semibold ${
                                        e.entryType === 'CREDIT' ? 'text-teal-600' : 'text-rose-600'
                                    }`}>
                                        {e.entryType}
                                    </span>
                                </Table.Td>

                                <Table.Td className={`text-right font-semibold tabular-nums whitespace-nowrap ${
                                    e.entryType === 'CREDIT' ? 'text-teal-600' : 'text-rose-600'
                                }`}>
                                    {e.entryType === 'CREDIT' ? '+ ' : '− '}{formatMoney(e.amount)}
                                </Table.Td>

                                <Table.Td className="text-xs text-gray-500 whitespace-nowrap">
                                    {formatDateTime(e.createdAt)}
                                </Table.Td>

                                <Table.Td className="text-center">
                                    <Tooltip label="View details" withArrow>
                                        <ActionIcon
                                            variant="subtle"
                                            color="teal"
                                            onClick={() => setSelected(e)}
                                        >
                                            <IconEye size={18} />
                                        </ActionIcon>
                                    </Tooltip>
                                </Table.Td>
                            </Table.Tr>
                        ))}
                    </Table.Tbody>
                </Table>
            </div>

            <DetailModal
                opened={selected !== null}
                onClose={() => setSelected(null)}
                title="Ledger entry"
                subtitle={selected ? `#${selected.id}` : undefined}
                fields={selected ? detailFields(selected) : []}
            />
        </>
    )
}

export default LedgerTable
