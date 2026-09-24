import PageHeader from '../../Components/PageHeader'
import SendMoneyForm from '../../Components/SendMoneyForm'
import TopUpForm from '../../Components/TopUpForm'
import { useProfile } from '../../hooks/useProfile'

/**
 * Two genuinely different operations, so two separate cards:
 *
 *  - Fund an account : treasury -> user. Brings new money into the platform.
 *  - Send money      : this admin's OWN account -> someone else. Ordinary payment,
 *                      limited by the admin's own balance like anyone else's.
 */
const AdminPayments = () => {
    const { data: profile } = useProfile()

    return (
        <div>
            <PageHeader
                title="Payments"
                subtitle="Fund an account from the treasury, or send money from your own"
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start max-w-5xl">
                <TopUpForm />

                <div>
                    <SendMoneyForm balance={profile?.balance} />
                </div>
            </div>
        </div>
    )
}

export default AdminPayments
