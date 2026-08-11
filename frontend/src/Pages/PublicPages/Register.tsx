import {
    Button,
    PasswordInput,
    SegmentedControl,
    TextInput,
} from '@mantine/core'

import { useForm } from '@mantine/form'
import { useMutation } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom'
import { register } from '../../api/authApi';
import { notifications } from '@mantine/notifications';

const Register = () => {
    const navigate = useNavigate();

    const form = useForm({
        initialValues: {
            userType: 'INDIVIDUAL',
            email: '',
            name: '',
            password: '',
            confirmPassword: '',
        },

        validate: {
            email: (value) =>
                /^\S+@\S+$/.test(value)
                    ? null
                    : 'Invalid email',

            password: (value) =>
                value.length >= 8
                    ? null
                    : 'Password must be at least 8 characters',
            confirmPassword: (value, values) =>
                value === values.password
                    ? null
                    : 'Passwords do not match',
        },
    })

    const registerMutation = useMutation({
        mutationFn: register,
        onSuccess : () =>{
            notifications.show({
                title:"Success",
                message:"Registration successful",
                color:"green"
            })
            navigate('/login')
        },
        onError: () =>{
            notifications.show({
                title:"Error",
                message:"Registration failed",
                color:"red"
            })
        }

    });

    const handleSubmit = (values: typeof form.values) => {
        registerMutation.mutate(values)
    }

    return (
        <div className="min-h-screen flex items-center justify-center
                        bg-gradient-to-br from-teal-400 via-black to-blue-400 p-4">

            <div className="w-full max-w-md bg-white rounded-2xl
                            shadow-xl p-8">

                <form
                    onSubmit={form.onSubmit(handleSubmit)}
                    className="flex flex-col gap-5"
                >

                    <h1 className="text-3xl font-bold text-center">
                        Create Account
                    </h1>

                    <SegmentedControl
                        fullWidth
                        data={[
                            {
                                label: 'Individual',
                                value: 'INDIVIDUAL'
                            },
                            {
                                label: 'Merchant',
                                value: 'MERCHANT'
                            },
                            {
                                label: 'Admin',
                                value: 'ADMIN'
                            },
                        ]}
                        {...form.getInputProps('userType')}
                    />

                    <TextInput
                        label="Email"
                        placeholder="Enter your email"
                        {...form.getInputProps('email')}
                    />
                    <TextInput
                        label="Full Name"
                        placeholder="Enter your full name"
                        {...form.getInputProps('name')}
                    />

                    <PasswordInput
                        label="Password"
                        placeholder="Create a password"
                        {...form.getInputProps('password')}
                    />
                    <PasswordInput
                        label="Confirm Password"
                        placeholder="Confirm password"
                        {...form.getInputProps('confirmPassword')}
                    />

                    <Button
                        type="submit"
                        color="teal"
                        fullWidth
                    >
                        Register
                    </Button>

                    <div className="text-center text-sm text-gray-500">
                        Already registered?{' '}

                        <Link
                            to="/login"
                            className="text-teal-600 font-medium"
                        >
                            Login here
                        </Link>
                    </div>

                </form>

            </div>
        </div>
    )
}

export default Register