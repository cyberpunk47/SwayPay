import {
  ActionIcon,
  Avatar,
  Menu
} from '@mantine/core'

import {
  IconBell,
  IconLogout,
  IconSettings,
  IconUser
} from '@tabler/icons-react'

import { useDispatch, useSelector } from 'react-redux'
import { logout } from '../store/authSlice'

const Navbar = () => {
  const dispatch = useDispatch()
  const { user } = useSelector((state: any) => state.auth)

  const handleLogout = () => {
    dispatch(logout())
  }

  return (
    <nav className="
            h-20
            bg-white
            border-b border-gray-200
            flex items-center
            justify-between
            px-6
            sticky top-0
            z-30
        ">

      {/* Brand / Page */}
      <div>
        <h2 className="
                    text-lg
                    font-semibold
                    text-gray-800
                ">
          SwayPay
        </h2>

        <p className="
                    text-sm
                    text-gray-500
                ">
          Payment Management
        </p>
      </div>

      {/* Right */}
      <div className="
                flex items-center
                gap-4
            ">

        <ActionIcon
          variant="subtle"
          color="gray"
          size="lg"
        >
          <IconBell size={21} />
        </ActionIcon>

        <Menu
          shadow="md"
          width={180}
          position="bottom-end"
        >

          <Menu.Target>

            <button className="
                            flex items-center
                            gap-2
                            cursor-pointer
                        ">

              <Avatar
                src="/avatar.png"
                size="md"
                radius="xl"
              />

              <span className="
                                hidden sm:block
                                text-sm
                                font-medium
                                text-gray-700
                            ">
                {user?.name || 'User'}
              </span>

            </button>

          </Menu.Target>

          <Menu.Dropdown>

            <Menu.Item
              leftSection={
                <IconUser size={16} />
              }
            >
              Profile
            </Menu.Item>

            <Menu.Item
              leftSection={
                <IconSettings size={16} />
              }
            >
              Settings
            </Menu.Item>

            <Menu.Divider />

            <Menu.Item
              color="red"
              onClick={handleLogout}
              leftSection={
                <IconLogout size={16} />
              }
            >
              Logout
            </Menu.Item>

          </Menu.Dropdown>

        </Menu>

      </div>

    </nav>
  )
}

export default Navbar