import { IconArrowDownLeft, IconArrowUpRight, IconWallet } from '@tabler/icons-react'
import { Link } from 'react-router-dom'
import { Button } from '@mantine/core'
import PageHeader from '../../Components/PageHeader'
import StatCard from '../../Components/StatCard'
import TransactionTable from '../../Components/TransactionTable'
import { getMyTransactions } from '../../api/paymentApi'
import { usePagedQuery } from '../../hooks/usePagedQuery'
import { useMySummary } from '../../hooks/useSummary'
import { useProfile } from '../../hooks/useProfile'
import { formatMoney } from '../../lib/format'
import type { Transaction } from '../../types'

const IndividualDashboard = () => {

    const { data: profile } = useProfile()

    // Tiles come from ONE aggregate call, not from the transaction list.
    const { data: summary, isLoading: summaryLoading } = useMySummary()

    // The list below only needs the newest page.
    const { items: recent, isLoading } =
        usePagedQuery<Transaction>([...['my-transactions'], 'recent'], getMyTransactions, 8)

    return (
        <div>
            <PageHeader
                title={`Hello, ${profile?.name ?? ''}`}
                subtitle="Your balance and recent activity"
                action={
                    <Button component={Link} to="/individual/payments" color="teal" radius="md">
                        Send money
                    </Button>
                }
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                <StatCard
                    label="Balance"
                    value={summaryLoading ? '…' : formatMoney(summary?.balance)}
                    icon={<IconWallet size={20} />}
                    tone="teal"
                    hint="Funded by an admin top-up"
                />
                <StatCard
                    label="Total sent"
                    value={summaryLoading ? '…' : formatMoney(summary?.totalSent)}
                    icon={<IconArrowUpRight size={20} />}
                    tone="rose"
                    hint={`${summary?.sentCount ?? 0} payments`}
                />
                <StatCard
                    label="Total received"
                    value={summaryLoading ? '…' : formatMoney(summary?.totalReceived)}
                    icon={<IconArrowDownLeft size={20} />}
                    tone="blue"
                    hint={`${summary?.receivedCount ?? 0} payments`}
                />
            </div>

            <h2 className="text-lg font-semibold text-gray-800 mb-3">Recent activity</h2>
            <TransactionTable
                transactions={recent}
                loading={isLoading}
                perspectiveAccountId={profile?.id}
                emptyMessage="Nothing yet — ask an admin to top up your account"
            />
        </div>
    )
}

export default IndividualDashboard
