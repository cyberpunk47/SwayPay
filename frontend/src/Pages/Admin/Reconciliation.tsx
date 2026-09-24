import { Alert } from '@mantine/core'
import { IconAlertTriangle } from '@tabler/icons-react'
import PageHeader from '../../Components/PageHeader'
import TransactionTable from '../../Components/TransactionTable'
import { getAllTransactions } from '../../api/paymentApi'
import { usePagedQuery } from '../../hooks/usePagedQuery'
import type { Transaction } from '../../types'

/**
 * Transactions that never reached a terminal state.
 *
 * A PENDING row that is minutes old means the request died between claiming the
 * idempotency key and committing. The reconciler (not built yet) will resolve these
 * by counting the ledger rows for the transaction: rows present means the commit
 * actually succeeded and it should be SUCCESSFUL; none means it rolled back and it
 * should be FAILED.
 */
const AdminReconciliation = () => {

    // Unresolved rows are rare, so one generous page is plenty here.
    const { items: transactions, isLoading } =
        usePagedQuery<Transaction>(['all-transactions', 'recon'], getAllTransactions, 100)

    const stuck = transactions.filter(
        (t) => t.transactionStatus !== 'SUCCESSFUL' && t.transactionStatus !== 'FAILED',
    )

    return (
        <div>
            <PageHeader
                title="Reconciliation"
                subtitle="Transactions that never reached a terminal state"
            />

            <Alert
                variant="light"
                color={stuck.length === 0 ? 'teal' : 'orange'}
                radius="md"
                icon={<IconAlertTriangle size={18} />}
                className="mb-6"
            >
                {stuck.length === 0
                    ? 'Nothing outstanding. Every transaction is either successful or failed.'
                    : `${stuck.length} transaction(s) still unresolved. Each needs its ledger rows counted to decide whether the money actually moved.`}
            </Alert>

            <TransactionTable
                transactions={stuck}
                loading={isLoading}
                emptyMessage="No unresolved transactions"
            />

            <div className="mt-8 rounded-xl border border-gray-200 bg-gray-50 p-5 text-sm text-gray-600 leading-relaxed max-w-3xl">
                <strong className="text-gray-800">Why this page exists.</strong>{' '}
                When a database call times out, the server cannot know whether the commit
                landed — the money may or may not have moved. Marking such a payment
                FAILED would invite a retry under a fresh key and charge twice, so it is
                left unresolved instead and settled by looking at the ledger, which is the
                only record that cannot lie.
            </div>
        </div>
    )
}

export default AdminReconciliation
