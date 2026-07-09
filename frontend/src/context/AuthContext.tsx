'use client';
import { signInApi, signUpApi, signInByGoogleApi } from "@/apis/apis";
import { SignInRequest, SignUpRequest, UserSession } from "@/types/type";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";

interface AuthContextType {
    userSession: UserSession | null;
    isAuthenticated: boolean;
    isAdmin: boolean;
    login: (SignInRequest: SignInRequest, role: string) => Promise<boolean>;
    signup: (SignUpRequest: SignUpRequest) => Promise<boolean>;
    logout: () => void;
    googleLogin: (codeResponse: any, role: string) => Promise<boolean>;
    getUser: () => Promise<any>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [userSession, setUserSession] = useState<UserSession | null>(null);

    useEffect(() => {
        const storedSession = localStorage.getItem("userSession");
        if (storedSession) {
            setUserSession(JSON.parse(storedSession));
        }
    }, []);

    const login = async (signInRequest: SignInRequest, role: string): Promise<boolean> => {
        try {
            const response = await signInApi(signInRequest, role);

            if (response && response.data) {
                const user = response.data; // Mapped from Spring Boot User model
                
                // Map Spring Boot roles (ADMIN, OWNER, VIEWER) to WellNest clinic roles (Admin, Doctor, Patient)
                let mappedRole = "Patient";
                if (user.role === "ADMIN") mappedRole = "Admin";
                else if (user.role === "OWNER") mappedRole = "Doctor";
                else if (user.role === "VIEWER") mappedRole = "Patient";

                const userDetails: UserSession = {
                    email: user.email || (user.username + "@wellnest.com"),
                    name: user.username,
                    role: mappedRole,
                    token: user.verificationToken || "mock-jwt-token",
                    profile: user.profile || "/images/user-default.png"
                };

                setUserSession(userDetails);
                localStorage.setItem("userSession", JSON.stringify(userDetails));
                return true;
            }
            return false;
        } catch (error) {
            console.error("Login failed:", error);
            return false;
        }
    };

    const signup = async (signUpRequest: SignUpRequest): Promise<boolean> => {
        try {
            const response = await signUpApi(signUpRequest, signUpRequest.role);

            if (response && response.data) {
                const user = response.data;
                
                let mappedRole = "Patient";
                if (user.role === "ADMIN") mappedRole = "Admin";
                else if (user.role === "OWNER") mappedRole = "Doctor";

                const userDetails: UserSession = {
                    email: user.email || (user.username + "@wellnest.com"),
                    name: user.username,
                    role: mappedRole,
                    token: user.verificationToken || "mock-jwt-token",
                    profile: user.profile || "/images/user-default.png"
                };

                setUserSession(userDetails);
                localStorage.setItem("userSession", JSON.stringify(userDetails));
                return true;
            }
            return false;
        } catch (error) {
            console.error("Signup failed:", error);
            return false;
        }
    };

    const googleLogin = async (codeResponse: any, role: string): Promise<boolean> => {
        try {
            const code = codeResponse?.code || codeResponse;
            if (!code) {
                console.error("No authorization code in codeResponse");
                return false;
            }
            const response = await signInByGoogleApi(code, role);

            if (response && response.data) {
                const user = response.data;
                
                let mappedRole = "Patient";
                if (user.role === "ADMIN") mappedRole = "Admin";
                else if (user.role === "OWNER") mappedRole = "Doctor";
                else if (user.role === "VIEWER") mappedRole = "Patient";

                const userDetails: UserSession = {
                    email: user.email || (user.username + "@wellnest.com"),
                    name: user.username,
                    role: mappedRole,
                    token: user.verificationToken || "mock-google-token",
                    profile: user.profile || "/images/user-default.png"
                };

                setUserSession(userDetails);
                localStorage.setItem("userSession", JSON.stringify(userDetails));
                return true;
            }
            return false;
        } catch (error) {
            console.error("Google login failed:", error);
            return false;
        }
    };

    const logout = (): void => {
        try {
            localStorage.removeItem("userSession");
            setUserSession(null);
            console.log("User logged out successfully");
        } catch (error) {
            console.error("Logout failed:", error);
        }
    };

    const getUser = async (): Promise<any> => {
        if (!userSession) return null;
        const isDoctor = userSession.role === "Doctor";
        return {
            id: isDoctor ? "DOC-mock" : "PAT-mock",
            name: userSession.name,
            email: userSession.email,
            detailsComplete: true,
            status: "active",
            isVerified: true,
            profileUrl: userSession.profile,
            age: 35,
            phone: "555-0199",
            address: "123 Medical Way",
            upcomingAppointments: [],
            medicalRecords: [],
            specialty: "General Medicine",
            qualifications: "MD, MBBS",
            experience: "8 years",
            availability: ["Monday", "Wednesday", "Friday"],
            timeSlots: ["09:00 AM", "10:00 AM", "11:00 AM"],
            notifications: {
                appointmentReminders: true,
                healthTips: true,
                promotionalUpdates: false
            }
        };
    };

    const value = {
        userSession,
        isAuthenticated: !!userSession,
        isAdmin: userSession?.role === 'Admin',
        login,
        signup,
        logout,
        googleLogin,
        getUser
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error("⚠️ useAuth() called outside of <AuthProvider>.");
    } else {
        return context;
    }
};