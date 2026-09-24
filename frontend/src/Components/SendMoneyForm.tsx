import { useRef, useState } from 'react'
import { Alert, Button, NumberInput, Select } from '@mantine/core'
import { useForm } from '@mantine/form'
import { notifications } from '@mantine/notifications'
import { IconInfoCircle, IconSend } from '@tabler/icons-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getPayees } from '../api/authApi'
import { newIdempotencyKey, sendPayment } from '../api/paymentApi'
import { apiErrorMessage, formatMoney } from '../lib/format'
import type { Payee } from '../types'

interface SendMoneyFormProps {
    /** Shown so the user can see what they have before sending. */
    balance?: string | number
}

const SendMoneyForm = ({ balance }: SendMoneyFormProps) => {

    const queryClient = useQueryClient()
    const [lastResult, setLastResult] = useState<string | null>(null)

    /**
     * One key per payment INTENT.
     *
     * It is created here, in a ref, and NOT regenerated on re-render. If the request
     * times out and the user presses Send again, the same key goes up, the server
     * recognises it and replays its first answer instead of charging twice.
     *
     * A new key is minted only after the payment reaches a terminal state
     * (successful, or rejected for a reason the user can fix) - because that is a
     * genuinely new intent.
     */
    const idempotencyKey = useRef<string>(newIdempotencyKey())

    const { data: payees, isLoading: payeesLoading } = useQuery<Payee[]>({
        queryKey: ['payees'],
        queryFn: getPayees,
    })

    const form = useForm({
        initialValues: { accountId: '', amount: 0 as number | string },
        validate: {
            accountId: (v) => (v ? null : 'Choose who to pay'),
            amount: (v) => (Number(v) > 0 ? null : 'Amount must be greater than zero'),
        },
    })

    const payMutation = useMutation({
        mutationFn: (values: { accountId: string; amount: number | string }) =>
            sendPayment(
                { accountId: values.accountId, amount: values.amount },
                idempotencyKey.current,
            ),

        onSuccess: (txn) => {
            notifications.show({
                title: 'Payment sent',
                message: `${formatMoney(txn.amount)} · ${txn.txnId.slice(0, 8)}…`,
                color: 'teal',
            })
            setLastResult(`Sent ${formatMoney(txn.amount)} — reference ${txn.txnId}`)

            // Terminal state: this intent is finished, so the next payment is a new one.
            idempotencyKey.current = newIdempotencyKey()
            form.reset()

            queryClient.invalidateQueries({ queryKey: ['profile'] })
            queryClient.invalidateQueries({ queryKey: ['my-summary'] })
            queryClient.invalidateQueries({ queryKey: ['admin-summary'] })
            queryClient.invalidateQueries({ queryKey: ['my-transactions'] })
        },

        onError: (error: any) => {
            const status = error?.response?.status
            const message = apiErrorMessage(error, 'Payment failed')

            if (status === 409) {
                // Still in flight, or a duplicate slipped past Redis. Either way the
                // key must NOT change - the client should poll, not re-attempt.
                notifications.show({
                    title: 'Already processing',
                    message: 'This payment is still being processed. Give it a moment.',
                    color: 'yellow',
                })
                return
            }

            notifications.show({ title: 'Payment failed', message, color: 'red' })
            setLastResult(null)

            if (status === 422) {
                // Rejected for a business reason (insufficient balance, bad payee).
                // That key is burned server-side, so trying again is a NEW intent.
                idempotencyKey.current = newIdempotencyKey()
            }
        },
    })

    const payeeOptions = (payees ?? []).map((p) => ({
        value: p.id,
        label: `${p.name} · ${p.userType}`,
    }))

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">

            <div className="flex items-center gap-3 mb-5 pb-5 border-b border-gray-100">
                <span className="p-2 rounded-lg bg-teal-50 text-teal-700">
                    <IconSend size={22} />
                </span>
                <div>
                    <h2 className="font-semibold text-gray-800">Send money</h2>
                    {balance !== undefined
                        ? (
                            <p className="text-xs text-gray-500">
                                Available: <span className="font-semibold text-gray-700">{formatMoney(balance)}</span>
                            </p>
                        )
                        : <p className="text-xs text-gray-500">From your own account</p>}
                </div>
            </div>

            <form
                onSubmit={form.onSubmit((values) => payMutation.mutate(values))}
                className="flex flex-col gap-4"
            >
                <Select
                    label="Pay to"
                    placeholder={payeesLoading ? 'Loading…' : 'Select a recipient'}
                    data={payeeOptions}
                    searchable
                    size="md"
                    radius="md"
                    disabled={payeesLoading}
                    {...form.getInputProps('accountId')}
                />

                <NumberInput
                    label="Amount"
                    placeholder="0.00"
                    prefix="₹ "
                    min={0.01}
                    step={0.01}
                    decimalScale={2}
                    fixedDecimalScale
                    thousandSeparator=","
                    size="md"
                    radius="md"
                    {...form.getInputProps('amount')}
                />

                <Button
                    type="submit"
                    color="teal"
                    size="md"
                    radius="md"
                    fullWidth
                    leftSection={<IconSend size={18} />}
                    loading={payMutation.isPending}
                    className="cursor-pointer"
                >
                    Send payment
                </Button>
            </form>

            {lastResult && (
                <Alert
                    variant="light"
                    color="teal"
                    radius="md"
                    icon={<IconInfoCircle size={18} />}
                    className="mt-5"
                >
                    <span className="text-xs break-all">{lastResult}</span>
                </Alert>
            )}

            <p className="text-[11px] text-gray-400 mt-4 leading-relaxed">
                Every payment carries an idempotency key. If the network drops and this
                request is sent again, the server returns the original result instead of
                charging you twice.
            </p>
        </div>
    )
}

export default SendMoneyForm
