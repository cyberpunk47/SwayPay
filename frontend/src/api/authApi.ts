import api from "./axios";

export const register = async (userData: any) => {
    const response = await api.post("/auth/register", userData);
    return response.data;
};

export const login = async (userData: any) => {
    const response = await api.post("/auth/login", userData);
    return response.data;
};

export const getProfile = async () => {
    const response = await api.get("/user/profile");
    return response.data;
};

export const updateProfile = async (userData: any) => {
    const response = await api.put("/user/profile/update", userData);
    return response.data;
};

export const updatePassword = async (userData: any) => {
    const response = await api.put("/user/password/update", null, {
        params: {
            oldPassword: userData.oldPassword,
            newPassword: userData.newPassword,
        },
    });
    return response.data;
};

export const updateAccount = async (userData: any) => {
    const response = await api.put("/user/account/update", userData);
    return response.data;
};

export const getAllUsers = async () => {
    const response = await api.get("/user/admin/allUsers");
    return response.data;
};

export const getAllMerchants = async () => {
    const response = await api.get("/user/admin/allMerchants");
    return response.data;
};

export const getAllIndividuals = async () => {
    const response = await api.get("/user/admin/allIndividuals");
    return response.data;
};

export const getPayees = async () => {
    const response = await api.get("/user/payees");
    return response.data;
};
