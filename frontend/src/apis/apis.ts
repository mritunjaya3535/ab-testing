import axios from "axios";
import { SignInRequest, SignUpRequest, PatientFormData, DoctorFormData, AppointmentDetails } from "@/types/type";

const baseURL = "http://localhost:8081";
const api = axios.create({ baseURL });

// Mapped Auth to Spring Boot A/B testing backend
export const signInApi = (signInRequest: SignInRequest, role: string) => {
  const username = signInRequest.email.includes('@') ? signInRequest.email.split('@')[0] : signInRequest.email;
  // Mapped roles: OWNER, VIEWER, ADMIN
  const backendRole = role.toUpperCase() === "ADMIN" ? "ADMIN" : role.toUpperCase() === "DOCTOR" || role.toUpperCase() === "OWNER" ? "OWNER" : "VIEWER";
  return api.post(`/api/auth/login?username=${username}&role=${backendRole}`);
};

export const signUpApi = (signUpRequest: Omit<SignUpRequest, 'role'>, role: string) => {
  const username = signUpRequest.email.includes('@') ? signUpRequest.email.split('@')[0] : signUpRequest.email;
  const backendRole = role.toUpperCase() === "ADMIN" ? "ADMIN" : role.toUpperCase() === "DOCTOR" || role.toUpperCase() === "OWNER" ? "OWNER" : "VIEWER";
  return api.post(`/api/auth/register?username=${username}&role=${backendRole}`);
};

export const signInByGoogleApi = (code: string, role: string) => {
  return Promise.resolve({ data: { success: true } });
};

export const userApi = () => {
  return api.get('/api/auth/users');
};

// Retained Medical/Clinic Exports to prevent NextJS compilation & runtime crashes
export const registerPatientApi = (registrationForm: PatientFormData) => {
  return Promise.resolve({ data: { success: true } });
};

export const registerDoctorApi = (registrationForm: DoctorFormData) => {
  return Promise.resolve({ data: { success: true } });
};

export const getDoctorsApi = () => {
  return Promise.resolve({ data: [] });
};

export const bookAppointmentApi = (appointment: Omit<AppointmentDetails, 'id'>) => {
  return Promise.resolve({ data: { success: true } });
};

export const getAppointmentApi = (id: string) => {
  return Promise.resolve({ data: { success: true } });
};

export const smartConsultApi = (symptoms: string) => {
  return Promise.resolve({ data: { success: true } });
};

export const adminGetStatsApi = () => {
  return Promise.resolve({ data: { success: true } });
};

export const adminGetAppointmentsApi = () => {
  return Promise.resolve({ data: [] });
};

export const doctorGetAppointmentsApi = () => {
  return Promise.resolve({ data: [] });
};

export const doctorSubmitSummaryApi = (appointmentId: string, summaryData: any) => {
  return Promise.resolve({ data: { success: true } });
};

export const adminCreateDoctorApi = (doctorData: any) => {
  return Promise.resolve({ data: { success: true } });
};

export const adminUpdateDoctorApi = (doctorId: string, doctorData: any) => {
  return Promise.resolve({ data: { success: true } });
};

export const getDoctorSlotsApi = (doctorId: string, date: string) => {
  return Promise.resolve({ data: [] });
};

export const getRecordApi = async (id: string) => {
  return {
    data: {
      success: true,
      record: {
        id,
        date: new Date().toISOString(),
        time: "10:00 AM",
        type: "Online",
        doctor: null,
        patientInfo: {
          name: "Mock Patient",
          age: "30",
          gender: "Male",
          address: "123 Main St",
          phone: "555-555-5555",
          email: "mock@patient.com",
          concern: "General checkup"
        },
        summary: {
          preVisitSummary: "Symptom checkup",
          doctorNotes: "Rest well",
          prescription: "None",
          postVisitSummary: "Healthy",
          urgencyLevel: "Low"
        }
      }
    }
  };
};