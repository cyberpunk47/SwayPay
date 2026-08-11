import { Button, PasswordInput, TextInput } from '@mantine/core'
import { useForm } from '@mantine/form'
import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { login } from '../../api/authApi'
import { notifications } from '@mantine/notifications'
import { useDispatch } from 'react-redux'
import { setCredentials } from '../../store/authSlice'

const Login = () => {

    const navigate = useNavigate();
    const dispatch = useDispatch();

    const form = useForm({
        initialValues: {
            email: '',
            password: '',
        },

        validate: {
            email: (value) =>
                /^\S+@\S+$/.test(value)
                    ? null
                    : 'Invalid email',

            password: (value) =>
                value.length > 0
                    ? null
                    : 'Password is required',
        },
    })
    const loginMutation = useMutation({
        mutationFn: login,
        onSuccess: (data) => {
            dispatch(setCredentials({ user: data, token: data.token }));
            notifications.show({
                title: "Success",
                message: "Login successful",
                color: "green",
            })
            if (data?.userType === 'ADMIN') {
                navigate('/admin/dashboard');
            } else if (data?.userType === 'MERCHANT') {
                navigate('/merchant/dashboard');
            } else if (data?.userType === 'INDIVIDUAL') {
                navigate('/individual/dashboard');
            } else {
                navigate('/dashboard');
            }
        },
        onError: () => {
            notifications.show({
                title: "Error",
                message: "Login failed",
                color: "red",
            })
        },
    })

    const handleSubmit = (values: typeof form.values) => {
        loginMutation.mutate(values);
    }

    return (
        <div className="min-h-screen w-full flex items-center justify-center
                        bg-gradient-to-br from-teal-400 via-black to-blue-400 p-4">

            <div className="w-full max-w-md bg-white rounded-2xl
                            shadow-xl p-8">

                <form
                    onSubmit={form.onSubmit(handleSubmit)}
                    className="flex flex-col gap-5"
                >

                    {/* Heading */}
                    <div className="text-center mb-3">
                        <h1 className="text-3xl font-bold text-gray-800">
                            Welcome Back
                        </h1>

                        <p className="text-gray-500 mt-2">
                            Login to your account
                        </p>
                    </div>

                    {/* Email */}
                    <TextInput
                        label="Email"
                        placeholder="Enter your email"
                        size="md"
                        radius="md"
                        {...form.getInputProps('email')}
                    />

                    {/* Password */}
                    <PasswordInput
                        label="Password"
                        placeholder="Enter your password"
                        size="md"
                        radius="md"
                        {...form.getInputProps('password')}
                    />

                    {/* Login */}
                    <Button
                        type="submit"
                        color="teal"
                        size="md"
                        radius="md"
                        fullWidth
                        className="cursor-pointer"
                    >
                        Login
                    </Button>

                    {/* Register */}
                    <p className="text-center text-sm text-gray-500 mt-2">
                        New user?{' '}

                        <Link
                            to="/register"
                            className="text-teal-600 font-medium
                                       hover:underline"
                        >
                            Register here
                        </Link>
                    </p>

                </form>

            </div>
        </div>
    )
}

export default Login
