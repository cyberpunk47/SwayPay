import { useRef, useState } from 'react'
import { Alert, Button, NumberInput, Select } from '@mantine/core'
import { useForm } from '@mantine/form'
import { notifications } from '@mantine/notifications'
import { IconBuildingBank, IconInfoCircle, IconPlus } from '@tabler/icons-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getPayees } from '../api/authApi'
import { newIdempotencyKey, topUpUser } from '../api/paymentApi'
import { apiErrorMessage, formatMoney } from '../lib/format'
import type { Payee } from '../types'

/**
 * Treasury -> user. Admin only.
 *
 * Not a special kind of money movement: it is an ordinary transfer whose payer is
 * the SYSTEM account, so it uses the same locking, the same debit/credit pair and
 * the same idempotency as any payment. The treasury goes negative, which records
 * how much has entered the platform from outside and keeps the ledger at zero.
 */
const TopUpForm = () => {

    const queryClient = useQueryClient()
    const [lastResult, setLastResult] = useState<string | null>(null)
    const idempotencyKey = useRef<string>(newIdempotencyKey())

    const { data: payees, isLoading } = useQuery<Payee[]>({
        queryKey: ['payees'],
        queryFn: getPayees,
    })

    const form = useForm({
        initialValues: { accountId: '', amount: 0 as number | string },
        validate: {
            accountId: (v) => (v ? null : 'Choose an account to fund'),
            amount: (v) => (Number(v) > 0 ? null : 'Amount must be greater than zero'),
        },
    })

    const mutation = useMutation({
        mutationFn: (values: { accountId: string; amount: number | string }) =>
            topUpUser({ accountId: values.accountId, amount: values.amount }, idempotencyKey.current),

        onSuccess: (txn) => {
            notifications.show({
                title: 'Account funded',
                message: `${formatMoney(txn.amount)} credited`,
                color: 'teal',
            })
            setLastResult(`Credited ${formatMoney(txn.amount)} — ${txn.txnId}`)
            idempotencyKey.current = newIdempotencyKey()
            form.reset()
            queryClient.invalidateQueries({ queryKey: ['all-transactions'] })
            queryClient.invalidateQueries({ queryKey: ['all-ledger'] })
            queryClient.invalidateQueries({ queryKey: ['all-users'] })
            queryClient.invalidateQueries({ queryKey: ['profile'] })
            queryClient.invalidateQueries({ queryKey: ['my-summary'] })
            queryClient.invalidateQueries({ queryKey: ['admin-summary'] })
        },

        onError: (error: any) => {
            const status = error?.response?.status
            if (status === 409) {
                notifications.show({
                    title: 'Already processing',
                    message: 'This top-up is still being processed.',
                    color: 'yellow',
                })
                return
            }
            notifications.show({
                title: 'Top-up failed',
                message: apiErrorMessage(error, 'Top-up failed'),
                color: 'red',
            })
            if (status === 422) idempotencyKey.current = newIdempotencyKey()
        },
    })

    const options = (payees ?? []).map((p) => ({
        value: p.id,
        label: `${p.name} · ${p.userType}`,
    }))

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">

            <div className="flex items-center gap-3 mb-5 pb-5 border-b border-gray-100">
                <span className="p-2 rounded-lg bg-amber-50 text-amber-700">
                    <IconBuildingBank size={22} />
                </span>
                <div>
                    <h2 className="font-semibold text-gray-800">Fund an account</h2>
                    <p className="text-xs text-gray-500">From the treasury — creates new money in the system</p>
                </div>
            </div>

            <form
                onSubmit={form.onSubmit((values) => mutation.mutate(values))}
                className="flex flex-col gap-4"
            >
                <Select
                    label="Account to fund"
                    placeholder={isLoading ? 'Loading…' : 'Select an account'}
                    data={options}
                    searchable
                    size="md"
                    radius="md"
                    disabled={isLoading}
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
                    color="orange"
                    size="md"
                    radius="md"
                    fullWidth
                    leftSection={<IconPlus size={18} />}
                    loading={mutation.isPending}
                    className="cursor-pointer"
                >
                    Fund account
                </Button>
            </form>

            {lastResult && (
                <Alert
                    variant="light"
                    color="orange"
                    radius="md"
                    icon={<IconInfoCircle size={18} />}
                    className="mt-5"
                >
                    <span className="text-xs break-all">{lastResult}</span>
                </Alert>
            )}

            <p className="text-[11px] text-gray-400 mt-4 leading-relaxed">
                Writes a DEBIT against the treasury and a CREDIT to the account, so the
                ledger still sums to zero.
            </p>
        </div>
    )
}

export default TopUpForm
