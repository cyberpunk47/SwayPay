import { Avatar, Text } from '@mantine/core'
import {
    IconLayoutDashboard,
    IconCreditCard,
    IconArrowsExchange,
    IconUser,
    IconLogout,
    IconWallet,
    IconFileInvoice,
    IconCheck
} from '@tabler/icons-react'
import { useDispatch, useSelector } from 'react-redux'
import { NavLink } from 'react-router-dom'
import { logout } from '../../store/authSlice'

const links = [
    {
        name: 'Dashboard',
        url: '/admin/dashboard',
        icon: <IconLayoutDashboard size={21} />
    },
    {
        name: 'Payments',
        url: '/admin/payments',
        icon: <IconCreditCard size={21} />
    },
    {
        name: 'Transactions',
        url: '/admin/transactions',
        icon: <IconArrowsExchange size={21} />
    },
    {
        name: 'Ledger',
        url: '/admin/ledger',
        icon: <IconFileInvoice size={21} />
    },
    {
        name: 'Reconciliation',
        url: '/admin/reconciliation',
        icon: <IconCheck size={21} />
    },
    {
        name: 'Profile',
        url: '/admin/profile',
        icon: <IconUser size={21} />
    }
]

const Sidebar = () => {

    const { user } = useSelector((state: any) => state.auth)
    const dispatch = useDispatch();

    const handleLogout = () => {
        dispatch(logout());
    }

    return (
        <>
            {/* Sidebar space */}
            <div className="w-64 shrink-0" />

            {/* Sidebar */}
            <aside className="
                fixed left-0 top-0
                w-64 h-screen
                bg-[#123c3a]
                text-white
                flex flex-col
                overflow-y-auto
            ">

                {/* Logo */}
                <div className="
                    h-20
                    flex items-center justify-center
                    text-teal-300
                ">
                    <div className="flex items-center gap-2">

                        <IconWallet
                            size={36}
                            stroke={2.2}
                        />

                        <span className="
                            font-semibold
                            text-3xl
                            tracking-wide
                        ">
                            SwayPay
                        </span>

                    </div>
                </div>

                {/* User */}
                <div className="
                    flex flex-col
                    items-center
                    mt-3 mb-8
                ">

                    <div className="
                        p-1
                        bg-white
                        rounded-full
                        shadow-lg
                    ">
                        <Avatar
                            src="/avatar.png"
                            size="xl"
                            radius="xl"
                        />
                    </div>

                    <span className="
                        font-medium
                        mt-2
                        text-white
                    ">
                        {user?.name || 'User'}
                    </span>

                    <Text
                        size="xs"
                        className="text-teal-200 uppercase"
                    >
                        {user?.userType || user?.role || 'ADMIN'}
                    </Text>

                </div>

                {/* Navigation */}
                <div className="
                    flex flex-col
                    gap-1
                    px-3
                ">

                    {links.map((link) => (

                        <NavLink
                            to={link.url}
                            key={link.url}
                            className={({ isActive }) => `
                                flex items-center
                                gap-3
                                w-full
                                px-4 py-3
                                rounded-lg
                                font-medium
                                transition-all
                                duration-200

                                ${isActive
                                    ? 'bg-teal-400 text-[#123c3a] shadow-md'
                                    : 'text-white hover:bg-white/10'
                                }
                            `}
                        >

                            {link.icon}

                            <span>
                                {link.name}
                            </span>

                        </NavLink>

                    ))}

                    {/* Logout */}
                    <button
                        type="button"
                        className="
                            flex items-center
                            gap-3
                            w-full
                            px-4 py-3
                            rounded-lg
                            font-medium
                            text-white
                            hover:bg-red-500/20
                            hover:text-red-300
                            transition-all
                            cursor-pointer
                            mt-4
                        "
                        onClick={handleLogout}
                    >
                        <IconLogout size={21} />

                        <span>

                            Logout
                        </span>
                    </button>

                </div>

            </aside>
        </>
    )
}

export default Sidebar