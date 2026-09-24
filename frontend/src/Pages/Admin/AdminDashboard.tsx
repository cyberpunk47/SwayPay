import { IconCoin, IconScale, IconUsers, IconArrowsExchange } from '@tabler/icons-react'
import PageHeader from '../../Components/PageHeader'
import StatCard from '../../Components/StatCard'
import TransactionTable from '../../Components/TransactionTable'
import { getAllTransactions } from '../../api/paymentApi'
import { usePagedQuery } from '../../hooks/usePagedQuery'
import { useAdminSummary } from '../../hooks/useSummary'
import { formatMoney } from '../../lib/format'
import type { Transaction } from '../../types'

const AdminDashboard = () => {

    /**
     * Every tile below comes from ONE call. Previously this page fetched the whole
     * transaction list, the whole ledger and the whole user list just to show four
     * numbers - and after pagination it would have shown "the newest page" while
     * claiming to be a platform total.
     */
    const { data: summary, isLoading: summaryLoading } = useAdminSummary()

    const { items: latest, isLoading } =
        usePagedQuery<Transaction>([...['all-transactions'], 'recent'], getAllTransactions, 10)

    const delta = Number(summary?.ledgerNet ?? 0)
    const balanced = Math.abs(delta) < 0.00005
    const dash = (v: string) => (summaryLoading ? '…' : v)

    return (
        <div>
            <PageHeader title="Platform overview" subtitle="Every account, transaction and ledger entry" />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <StatCard
                    label="Total volume"
                    value={dash(formatMoney(summary?.totalVolume))}
                    icon={<IconCoin size={20} />}
                    tone="teal"
                    hint={`${summary?.successfulCount ?? 0} successful`}
                />
                <StatCard
                    label="Transactions"
                    value={dash(String(summary?.transactionCount ?? 0))}
                    icon={<IconArrowsExchange size={20} />}
                    tone="blue"
                    hint={`${summary?.failedCount ?? 0} failed`}
                />
                <StatCard
                    label="Accounts"
                    value={dash(String(summary?.accountCount ?? 0))}
                    icon={<IconUsers size={20} />}
                    tone="amber"
                />
                <StatCard
                    label="Ledger balance"
                    value={dash(balanced ? '0.00 ✓' : formatMoney(delta))}
                    icon={<IconScale size={20} />}
                    tone={balanced ? 'teal' : 'rose'}
                    hint={balanced ? 'Credits = debits' : 'IMBALANCED — investigate'}
                />
            </div>

            {!summaryLoading && !balanced && (
                <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                    <strong>Ledger does not balance.</strong> Credits minus debits should be
                    exactly zero across the platform. A non-zero value means a transaction
                    wrote one leg without the other.
                </div>
            )}

            <h2 className="text-lg font-semibold text-gray-800 mb-3">Latest transactions</h2>
            <TransactionTable transactions={latest} loading={isLoading} />
        </div>
    )
}

export default AdminDashboard
