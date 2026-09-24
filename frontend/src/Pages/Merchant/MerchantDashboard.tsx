import { IconArrowDownLeft, IconReceipt, IconWallet } from '@tabler/icons-react'
import PageHeader from '../../Components/PageHeader'
import StatCard from '../../Components/StatCard'
import TransactionTable from '../../Components/TransactionTable'
import { getMyTransactions } from '../../api/paymentApi'
import { usePagedQuery } from '../../hooks/usePagedQuery'
import { useMySummary } from '../../hooks/useSummary'
import { useProfile } from '../../hooks/useProfile'
import { formatMoney } from '../../lib/format'
import type { Transaction } from '../../types'

const MerchantDashboard = () => {

    const { data: profile } = useProfile()
    const { data: summary, isLoading: summaryLoading } = useMySummary()

    const { items: recent, isLoading } =
        usePagedQuery<Transaction>([...['my-transactions'], 'recent'], getMyTransactions, 8)

    const received = Number(summary?.totalReceived ?? 0)
    const count = summary?.receivedCount ?? 0
    const average = count ? received / count : 0

    return (
        <div>
            <PageHeader
                title={profile?.name ?? 'Merchant'}
                subtitle="Payments received into your account"
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                <StatCard
                    label="Balance"
                    value={summaryLoading ? '…' : formatMoney(summary?.balance)}
                    icon={<IconWallet size={20} />}
                    tone="teal"
                />
                <StatCard
                    label="Total collected"
                    value={summaryLoading ? '…' : formatMoney(received)}
                    icon={<IconArrowDownLeft size={20} />}
                    tone="blue"
                    hint={`${count} successful payments`}
                />
                <StatCard
                    label="Average payment"
                    value={summaryLoading ? '…' : formatMoney(average)}
                    icon={<IconReceipt size={20} />}
                    tone="amber"
                />
            </div>

            <h2 className="text-lg font-semibold text-gray-800 mb-3">Recent payments</h2>
            <TransactionTable
                transactions={recent}
                loading={isLoading}
                perspectiveAccountId={profile?.id}
                emptyMessage="No payments received yet"
            />
        </div>
    )
}

export default MerchantDashboard
