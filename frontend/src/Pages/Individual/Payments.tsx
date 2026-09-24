import PageHeader from '../../Components/PageHeader'
import SendMoneyForm from '../../Components/SendMoneyForm'
import { useProfile } from '../../hooks/useProfile'

const IndividualPayments = () => {
    const { data: profile } = useProfile()

    return (
        <div>
            <PageHeader
                title="Send money"
                subtitle="Pay a merchant or another individual"
            />
            <SendMoneyForm balance={profile?.balance} />
        </div>
    )
}

export default IndividualPayments
