import type { ReactNode } from 'react'

interface PageHeaderProps {
    title: string
    subtitle?: string
    action?: ReactNode
}

const PageHeader = ({ title, subtitle, action }: PageHeaderProps) => (
    <div className="flex items-start justify-between gap-4 mb-6">
        <div>
            <h1 className="text-2xl font-bold text-gray-800">{title}</h1>
            {subtitle && <p className="text-gray-500 mt-1 text-sm">{subtitle}</p>}
        </div>
        {action}
    </div>
)

export default PageHeader
