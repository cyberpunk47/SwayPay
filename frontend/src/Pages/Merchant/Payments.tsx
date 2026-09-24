import PageHeader from '../../Components/PageHeader'
import SendMoneyForm from '../../Components/SendMoneyForm'
import { useProfile } from '../../hooks/useProfile'

const MerchantPayments = () => {
    const { data: profile } = useProfile()

    return (
        <div>
            <PageHeader
                title="Send money"
                subtitle="Pay out to another account — refunds, settlements, supplier payments"
            />
            <SendMoneyForm balance={profile?.balance} />
        </div>
    )
}

export default MerchantPayments
