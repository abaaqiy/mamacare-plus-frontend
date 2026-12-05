export type AppointmentStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'COMPLETED' | 'CANCELLED';

export interface Appointment {
  id: string;
  motherName: string; // We'll mock this for now until the backend gives us a way to fetch mother details
  date: string;
  time: string;
  type: 'Antenatal' | 'Postnatal';
  status: AppointmentStatus;
}
// Add to the bottom of src/types/index.ts
export type AttendanceStatus = 'ATTENDED' | 'MISSED' | 'CANCELLED' | 'PENDING';

export interface AttendanceRecord {
  id: string;
  motherName: string;
  date: string;
  time: string;
  type: 'Antenatal' | 'Postnatal';
  status: AttendanceStatus;
  followUpStatus: 'NONE' | 'REQUIRED' | 'COMPLETED';
}