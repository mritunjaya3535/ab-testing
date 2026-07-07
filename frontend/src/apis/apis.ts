import axios from "axios";
import { SignInRequest, SignUpRequest, PatientFormData, DoctorFormData, AppointmentDetails, Doctor } from "@/types/type";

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
  const mockDoctor: Doctor = {
    id: "doc-1",
    name: "Dr. Jane Smith",
    email: "janesmith@wellnest.com",
    password: "password",
    detailsComplete: true,
    specialty: "Cardiologist",
    qualifications: "MD, FACC",
    address: "456 Heartbeat Blvd, Wellness City",
    phone: "555-0199",
    experience: "10 years",
    profileUrl: "/images/doctor1.jpg",
    availability: ["Monday", "Wednesday"],
    timeSlots: ["09:00 AM", "10:00 AM"],
    upcomingAppointments: [],
    medicalRecords: [],
    lat: 40.7128,
    lng: -74.0060,
    notifications: {
      appointmentReminders: true,
      healthTips: true,
      promotionalUpdates: false
    }
  };
  return Promise.resolve({
    status: 200,
    data: { doctors: [mockDoctor] }
  } as any);
};

export const bookAppointmentApi = (appointment: Omit<AppointmentDetails, 'id'>) => {
  return Promise.resolve({ data: { success: true } });
};

export const getAppointmentApi = (id: string) => {
  return Promise.resolve({
    status: 200,
    data: {
      success: true,
      appointment: {
        _id: id,
        patientId: {
          name: "John Doe",
          age: "45",
          gender: "Male",
          phone: "555-0100",
          address: "789 Pine Rd, Wellness City"
        },
        scheduledTime: new Date().toISOString(),
        status: "pending",
        type: "New Consultation",
        doctor: null
      } as any,
      summary: {
        preVisitSummary: "Symptom checkup - patient reports mild chest discomfort and fatigue.",
        doctorNotes: "",
        prescription: "",
        postVisitSummary: "",
        urgencyLevel: "medium"
      } as any
    }
  } as any);
};

export const smartConsultApi = (symptoms: string) => {
  return Promise.resolve({ data: { success: true } });
};

export const adminGetStatsApi = () => {
  return Promise.resolve({
    status: 200,
    data: {
      success: true,
      stats: {
        totalAppointments: 12,
        completedAppointments: 8,
        totalDoctors: 4,
        totalPatients: 10
      }
    }
  } as any);
};

export const adminGetAppointmentsApi = () => {
  const mockAppointment = {
    _id: "appt-1",
    patientId: {
      name: "John Doe",
      age: "45",
      gender: "Male",
      phone: "555-0100",
      address: "789 Pine Rd, Wellness City"
    },
    scheduledTime: new Date().toISOString(),
    status: "pending",
    type: "New Consultation",
    doctor: null
  };
  return Promise.resolve({
    status: 200,
    data: { appointments: [mockAppointment] }
  } as any);
};

export const doctorGetAppointmentsApi = () => {
  const mockAppointment = {
    _id: "appt-1",
    patientId: {
      name: "John Doe",
      age: "45",
      gender: "Male",
      phone: "555-0100",
      address: "789 Pine Rd, Wellness City"
    },
    scheduledTime: new Date().toISOString(),
    status: "pending",
    type: "New Consultation",
    doctor: null
  };
  return Promise.resolve({
    status: 200,
    data: { appointments: [mockAppointment] }
  } as any);
};

export const doctorSubmitSummaryApi = (appointmentId: string, summaryData: any) => {
  return Promise.resolve({
    status: 200,
    data: {
      success: true,
      summary: {
        preVisitSummary: "Symptom checkup",
        doctorNotes: summaryData.doctorNotes,
        prescription: summaryData.prescription,
        postVisitSummary: "AI Generated Post-Visit summary based on your clinical notes:\nPatient is advised to rest and take the prescribed medications. Follow-up if symptoms persist.",
        urgencyLevel: "medium"
      }
    }
  } as any);
};

export const adminCreateDoctorApi = (doctorData: any) => {
  return Promise.resolve({ data: { success: true } });
};

export const adminUpdateDoctorApi = (doctorId: string, doctorData: any) => {
  return Promise.resolve({ data: { success: true } });
};

export const getDoctorSlotsApi = (doctorId: string, date: string) => {
  return Promise.resolve({
    status: 200,
    data: {
      slots: [
        { time: "09:00 AM", available: true },
        { time: "10:00 AM", available: true },
        { time: "11:00 AM", available: false },
        { time: "02:00 PM", available: true }
      ]
    }
  } as any);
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
        status: "completed",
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