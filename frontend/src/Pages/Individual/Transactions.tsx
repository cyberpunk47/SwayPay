import PageHeader from '../../Components/PageHeader'
import TransactionTable from '../../Components/TransactionTable'
import Pager from '../../Components/Pager'
import { getMyTransactions } from '../../api/paymentApi'
import { usePagedQuery } from '../../hooks/usePagedQuery'
import { useProfile } from '../../hooks/useProfile'
import type { Transaction } from '../../types'

const IndividualTransactions = () => {

    const { data: profile } = useProfile()

    const {
        items, total, totalPages, page, setPage, size, setSize, isLoading, isSwitchingPage,
    } = usePagedQuery<Transaction>(['my-transactions'], getMyTransactions)

    return (
        <div>
            <PageHeader
                title="Transactions"
                subtitle={`${total.toLocaleString('en-IN')} payments involving your account`}
            />
            <TransactionTable
                transactions={items}
                loading={isLoading}
                perspectiveAccountId={profile?.id}
            />
            <Pager
                page={page} totalPages={totalPages} total={total} size={size}
                shown={items.length} isSwitchingPage={isSwitchingPage}
                onPage={setPage} onSize={setSize}
            />
        </div>
    )
}

export default IndividualTransactions
