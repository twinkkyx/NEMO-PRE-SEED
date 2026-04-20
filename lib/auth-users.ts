import type { MockUser } from "@/lib/types";

/** Demo accounts — replace with DB + hashed passwords in production. */
export const DEMO_USERS: MockUser[] = [
  {
    id: "usr_tpa_1",
    email: "tpa@nemo.demo",
    password: "demo",
    name: "Meera Nair",
    role: "admin",
    hospitalName: "City General Hospital — Forwarding desk",
  },
  {
    id: "usr_admin_1",
    email: "admin@nemo.demo",
    password: "demo",
    name: "Priya Sharma",
    role: "admin",
    hospitalName: "City General Hospital",
  },
  {
    id: "usr_doctor_1",
    email: "doctor@nemo.demo",
    password: "demo",
    name: "Dr. Arvind Menon",
    role: "doctor",
    hospitalName: "City General Hospital",
  },
  {
    id: "usr_patient_1",
    email: "patient@nemo.demo",
    password: "demo",
    name: "Ananya Mehta",
    role: "patient",
    hospitalName: "City General Hospital",
  },
  {
    id: "usr_manager_1",
    email: "manager@nemo.demo",
    password: "demo",
    name: "Rahul Kapoor",
    role: "manager",
    hospitalName: "City General Hospital",
  },
];

export function findDemoUser(email: string, password: string): MockUser | null {
  const u = DEMO_USERS.find(
    (x) => x.email.toLowerCase() === email.trim().toLowerCase() && x.password === password,
  );
  return u ?? null;
}

export function getUserById(id: string): MockUser | null {
  return DEMO_USERS.find((x) => x.id === id) ?? null;
}
