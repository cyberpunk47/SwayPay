import { ActionIcon, Modal, Tooltip } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { IconCopy } from '@tabler/icons-react'
import type { ReactNode } from 'react'

export interface DetailField {
    label: string
    value: ReactNode
    /** Render in a monospace font — ids, references, keys. */
    mono?: boolean
    /** Show a copy button. Pass the raw string to copy. */
    copy?: string | null
    /** Give the row its own line instead of the label/value grid. */
    wide?: boolean
}

interface DetailModalProps {
    opened: boolean
    onClose: () => void
    title: string
    subtitle?: string
    fields: DetailField[]
}

const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(
        () => notifications.show({ message: 'Copied', color: 'teal', autoClose: 1200 }),
        () => notifications.show({ message: 'Could not copy', color: 'red' }),
    )
}

const DetailModal = ({ opened, onClose, title, subtitle, fields }: DetailModalProps) => (
    <Modal
        opened={opened}
        onClose={onClose}
        title={
            <div>
                <p className="font-semibold text-gray-800">{title}</p>
                {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
            </div>
        }
        radius="lg"
        size="lg"
        centered
    >
        <div className="divide-y divide-gray-100">
            {fields.map((f) => (
                <div
                    key={f.label}
                    className={
                        f.wide
                            ? 'py-3'
                            : 'py-3 grid grid-cols-[150px_1fr] gap-4 items-start'
                    }
                >
                    <span className="text-xs font-medium uppercase tracking-wide text-gray-400">
                        {f.label}
                    </span>

                    <div className="flex items-start gap-2 min-w-0">
                        <span
                            className={`text-sm text-gray-800 break-all ${
                                f.mono ? 'font-mono text-xs' : ''
                            }`}
                        >
                            {f.value === null || f.value === undefined || f.value === ''
                                ? <span className="text-gray-300 italic">not set</span>
                                : f.value}
                        </span>

                        {f.copy && (
                            <Tooltip label="Copy" withArrow>
                                <ActionIcon
                                    variant="subtle"
                                    color="gray"
                                    size="sm"
                                    onClick={() => copyToClipboard(f.copy as string)}
                                >
                                    <IconCopy size={14} />
                                </ActionIcon>
                            </Tooltip>
                        )}
                    </div>
                </div>
            ))}
        </div>
    </Modal>
)

export default DetailModal
