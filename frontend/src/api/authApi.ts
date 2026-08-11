import api from "./axios"

export const register = async (userData: any)=>{
    const response = await api.post("/auth/register", userData);
    return response.data;
}

export const login = async (userData: any)=>{
    const response = await api.post("/auth/login", userData);
    return response.data;
}

export const updateProfile = async (userData: any)=>{
    const response = await api.put("/user/profile/update", userData);
    return response.data;
}

export const updatePassword = async (userData: any)=>{
    const response = await api.put("/user/password/update", userData);
    return response.data;
}

export const getProfile = async ()=>{
    const response = await api.get("/user/profile");
    return response.data;
}
export const getAllUsers = async ()=>{
    const response = await api.get("/user/admin/allUsers");
    return response.data;
}
export const getAllMerchants = async ()=>{
    const response = await api.get("/user/admin/allMerchants");
    return response.data;
}
export const getAllIndividuals = async ()=>{
    const response = await api.get("/user/admin/allIndividuals");
    return response.data;
}


//  // Current user's profile
//     @GetMapping("/profile")
//     public ResponseEntity<UserDTO> getProfile(Authentication authentication) {
//         String email = authentication.getName();
//         return ResponseEntity.ok(userService.getProfile(email));
//     }

//     // Update profile
//     @PutMapping("/profile/update")
//     public ResponseEntity<UserDTO> updateProfile(Authentication authentication, @RequestBody UserDTO userDTO) {
//         String email = authentication.getName();
//         return ResponseEntity.ok(userService.updateProfile(email, userDTO));
//     }

//     // Update password
//     @PutMapping("/password/update")
//     public ResponseEntity<String> updatePassword(
//             Authentication authentication,
//             @RequestParam String oldPassword,
//             @RequestParam String newPassword) {
//         String email = authentication.getName();
//         return ResponseEntity.ok(
//                 userService.updatePassword(email, oldPassword, newPassword)
//         );
//     }

//     // Admin user management
//     @GetMapping("/admin/allUsers")
//     public ResponseEntity<List<UserDTO>> getAllUsers() {
//         return ResponseEntity.ok(userService.getAllUsers());
//     }

//     @GetMapping("/admin/allMerchants")
//     public ResponseEntity<List<UserDTO>> getAllMerchants() {
//         return ResponseEntity.ok(userService.getAllMerchants());
//     }

//     @GetMapping("/admin/allIndividuals")
//     public ResponseEntity<List<UserDTO>> getAllIndividuals() {
//         return ResponseEntity.ok(userService.getAllIndividuals());
//     }