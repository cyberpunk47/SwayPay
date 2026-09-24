import type { ReactNode } from 'react'

interface StatCardProps {
    label: string
    value: string
    icon?: ReactNode
    hint?: string
    tone?: 'teal' | 'blue' | 'amber' | 'rose'
}

const tones = {
    teal: 'bg-teal-50 text-teal-700',
    blue: 'bg-blue-50 text-blue-700',
    amber: 'bg-amber-50 text-amber-700',
    rose: 'bg-rose-50 text-rose-700',
}

const StatCard = ({ label, value, icon, hint, tone = 'teal' }: StatCardProps) => (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-500">{label}</span>
            {icon && (
                <span className={`p-2 rounded-lg ${tones[tone]}`}>
                    {icon}
                </span>
            )}
        </div>
        <span className="text-2xl font-bold text-gray-800 tabular-nums">{value}</span>
        {hint && <span className="text-xs text-gray-400">{hint}</span>}
    </div>
)

export default StatCard
