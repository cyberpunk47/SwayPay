import PageHeader from '../../Components/PageHeader'
import TransactionTable from '../../Components/TransactionTable'
import Pager from '../../Components/Pager'
import { getAllTransactions } from '../../api/paymentApi'
import { usePagedQuery } from '../../hooks/usePagedQuery'
import type { Transaction } from '../../types'

const AdminTransactions = () => {

    const {
        items, total, totalPages, page, setPage, size, setSize, isLoading, isSwitchingPage,
    } = usePagedQuery<Transaction>(['all-transactions'], getAllTransactions, 25)

    return (
        <div>
            <PageHeader
                title="All transactions"
                subtitle={`${total.toLocaleString('en-IN')} across the platform`}
            />

            {/*
              Status filter and search were removed on purpose. They filtered only
              the rows already on screen, so "Failed" could look empty while
              thousands of failures sat on other pages - a filter that lies is worse
              than no filter. They come back as server-side query params.
            */}

            <TransactionTable transactions={items} loading={isLoading} />
            <Pager
                page={page} totalPages={totalPages} total={total} size={size}
                shown={items.length} isSwitchingPage={isSwitchingPage}
                onPage={setPage} onSize={setSize}
            />
        </div>
    )
}

export default AdminTransactions
