export interface Patient {
  id: string;
  name: string;
  dateOfBirth: string;
  patientId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Note {
  id: string;
  patientId: string;
  patient?: Patient;
  rawInput: string | null;
  transcribedText: string | null;
  summary: string | null;
  createdAt: string;
  updatedAt: string;
}
