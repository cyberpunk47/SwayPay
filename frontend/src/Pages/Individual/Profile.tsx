import {
    Paper,
    Title,
    Text,
    Group,
    Stack,
    TextInput,
    Select,
    Button,
    Badge,
    Divider,
    PasswordInput,
} from "@mantine/core";

import { useForm } from "@mantine/form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { IconCheck, IconEdit, IconX } from "@tabler/icons-react";
import { useState } from "react";

import {
    getProfile,
    updateProfile,
    updateAccount,
    updatePassword,
} from "../../api/authApi";

interface UserDTO {
    id?: string;
    name?: string;
    email?: string;
    token?: string;
    userType?: "INDIVIDUAL" | "MERCHANT" | "ADMIN";
    bankName?: string;
    accountNumber?: string;
    balance?: number;
    createdAt?: string;
}

interface UserAccountDTO {
    accountNumber: string;
    bankName: string;
}

interface UpdatePasswordDTO {
    oldPassword: string;
    newPassword: string;
}


const BANKS = [
    "STATE_BANK_OF_INDIA",
    "PUNJAB_NATIONAL_BANK",
    "HDFC_BANK",
    "ICICI_BANK",
    "AXIS_BANK",
    "IDFC_BANK",
    "BANK_OF_BARODA",
    "YES_BANK",
    "KOTAK_BANK",
    "UNION_BANK_OF_INDIA",
    "INDIAN_BANK",
    "CANARA_BANK",
    "PUNJAB_AND_SIND_BANK",
    "UCO_BANK",
];


const IndividualProfile = () => {

    const queryClient = useQueryClient();

    const [isEditing, setIsEditing] = useState(false);
    const [isAccountEditing, setIsAccountEditing] = useState(false);


    const {
        data: user,
        isLoading,
        isError,
    } = useQuery<UserDTO>({
        queryKey: ["profile"],
        queryFn: getProfile,
    });


    const profileForm = useForm<Pick<UserDTO, "name">>({
        initialValues: {
            name: "",
        },

        validate: {
            name: (value) =>
                value && value.trim().length > 0
                    ? null
                    : "Name is required",
        },
    });


    const accountForm = useForm<UserAccountDTO>({
        initialValues: {
            bankName: "",
            accountNumber: "",
        },

        validate: {
            bankName: (value) =>
                value ? null : "Select a bank",

            accountNumber: (value) =>
                /^[0-9]{9,18}$/.test(value)
                    ? null
                    : "Account number must contain 9-18 digits",
        },
    });


    const profileMutation = useMutation({
        mutationFn: (data: Pick<UserDTO, "name">) => updateProfile(data),

        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["profile"] });
            setIsEditing(false);
        },
    });


    const accountMutation = useMutation({
        mutationFn: (data: UserAccountDTO) => updateAccount(data),

        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["profile"] });
            setIsAccountEditing(false);
        },
    });


    const passwordForm = useForm<UpdatePasswordDTO>({
        initialValues: {
            oldPassword: "",
            newPassword: "",
        },

        validate: {
            oldPassword: (value) =>
                value.length > 0
                    ? null
                    : "Enter old password",

            newPassword: (value) =>
                value.length >= 8
                    ? null
                    : "Password must be at least 8 characters",
        },
    });


    const passwordMutation = useMutation({
        mutationFn: (data: UpdatePasswordDTO) => updatePassword(data),

        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["profile"] });
            passwordForm.reset();
        },
    });


    if (isLoading) {
        return (
            <div className="flex justify-center p-10">
                Loading profile...
            </div>
        );
    }


    if (isError || !user) {
        return (
            <div className="flex justify-center p-10">
                Failed to load profile.
            </div>
        );
    }


    const startEditing = () => {
        profileForm.setValues({ name: user.name ?? "" });
        setIsEditing(true);
    };

    const cancelEditing = () => {
        profileForm.reset();
        setIsEditing(false);
    };

    const startAccountEditing = () => {
        accountForm.setValues({
            bankName: user.bankName ?? "",
            accountNumber: user.accountNumber ?? "",
        });
        setIsAccountEditing(true);
    };

    const cancelAccountEditing = () => {
        accountForm.reset();
        setIsAccountEditing(false);
    };


    return (
        <Paper
            shadow="md"
            radius="lg"
            p="xl"
            withBorder
            maw={800}
            mx="auto"
            mt={40}
        >

            <Group
                justify="space-between"
                align="flex-start"
                mb="xl"
            >

                <div>

                    <Title order={2}>
                        Account Settings
                    </Title>

                    <Text
                        size="sm"
                        c="dimmed"
                        mt={4}
                    >
                        Manage your personal information and bank account.
                    </Text>

                </div>

                <Badge
                    variant="light"
                    color="blue"
                    size="lg"
                >
                    {user.userType}
                </Badge>

            </Group>


            <Stack gap="xl">


                <div>

                    <Text fw={600} mb="md">
                        Personal Information
                    </Text>

                    <form
                        onSubmit={profileForm.onSubmit((values) => {
                            profileMutation.mutate({ name: values.name });
                        })}
                    >

                        <Stack>

                            <TextInput
                                label="Full Name"
                                placeholder="Enter your name"
                                disabled={!isEditing}
                                {...profileForm.getInputProps("name")}
                            />

                            <TextInput
                                label="Email Address"
                                value={user.email ?? ""}
                                disabled
                            />

                            <Group justify="flex-end">

                                {isEditing ? (
                                    <>
                                        <Button
                                            variant="default"
                                            onClick={cancelEditing}
                                            leftSection={<IconX size={16} />}
                                        >
                                            Cancel
                                        </Button>

                                        <Button
                                            type="submit"
                                            loading={profileMutation.isPending}
                                            leftSection={<IconCheck size={16} />}
                                        >
                                            Save Changes
                                        </Button>
                                    </>
                                ) : (
                                    <Button
                                        onClick={startEditing}
                                        leftSection={<IconEdit size={16} />}
                                    >
                                        Edit Profile
                                    </Button>
                                )}

                            </Group>

                        </Stack>

                    </form>

                </div>


                <Divider />


                <div>

                    <Group justify="space-between" mb="md">

                        <div>

                            <Text fw={600}>
                                Bank Account <Text span size="sm" c="dimmed">(optional)</Text>
                            </Text>

                            <Text
                                size="sm"
                                c="dimmed"
                            >
                                Where money would settle in the real world. Not required —
                                your SwayPay balance is what sends and receives payments.
                            </Text>

                        </div>

                        {!isAccountEditing && (
                            <Button
                                variant="light"
                                onClick={startAccountEditing}
                            >
                                {user.accountNumber ? "Edit details" : "Add details"}
                            </Button>
                        )}

                    </Group>


                    <form
                        onSubmit={accountForm.onSubmit((values) => {
                            accountMutation.mutate({
                                bankName: values.bankName,
                                accountNumber: values.accountNumber,
                            });
                        })}
                    >

                        <Stack>

                            <Group grow>

                                <Select
                                    label="Bank Name"
                                    data={BANKS}
                                    disabled={!isAccountEditing}
                                    {...accountForm.getInputProps("bankName")}
                                />

                                <TextInput
                                    label="Account Number"
                                    disabled={!isAccountEditing}
                                    {...accountForm.getInputProps("accountNumber")}
                                />

                            </Group>


                            <TextInput
                                label="Current Balance"
                                value={`₹ ${Number(
                                    user.balance ?? 0
                                ).toLocaleString("en-IN")}`}
                                disabled
                            />


                            {isAccountEditing && (

                                <Group justify="flex-end">

                                    <Button
                                        variant="default"
                                        onClick={cancelAccountEditing}
                                    >
                                        Cancel
                                    </Button>

                                    <Button
                                        type="submit"
                                        loading={accountMutation.isPending}
                                    >
                                        Save details
                                    </Button>

                                </Group>

                            )}

                        </Stack>

                    </form>

                </div>


                <Divider />


                <div>

                    <Text fw={600} mb="md">
                        Change Password
                    </Text>

                    <form
                        onSubmit={passwordForm.onSubmit((values) => {
                            passwordMutation.mutate(values);
                        })}
                    >

                        <Stack>

                            <PasswordInput
                                label="Current Password"
                                {...passwordForm.getInputProps("oldPassword")}
                            />

                            <PasswordInput
                                label="New Password"
                                {...passwordForm.getInputProps("newPassword")}
                            />

                            <Group justify="flex-end">

                                <Button
                                    type="submit"
                                    loading={passwordMutation.isPending}
                                >
                                    Update Password
                                </Button>

                            </Group>

                        </Stack>

                    </form>

                </div>


                <Divider />


                <Group justify="space-between">

                    <Text
                        size="sm"
                        c="dimmed"
                    >
                        Account created
                    </Text>

                    <Text size="sm">
                        {user.createdAt
                            ? new Date(
                                user.createdAt
                            ).toLocaleDateString("en-IN", {
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                            })
                            : "-"}
                    </Text>

                </Group>

            </Stack>

        </Paper>
    );
};


export default IndividualProfile;