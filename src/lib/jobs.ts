export type JobCategory =
  | "Trainer & Jugend"
  | "Spielbetrieb"
  | "Media & Marketing"
  | "Organisation & Events"
  | "Vorstand & Verwaltung";

export type JobStatus = "open" | "paused" | "filled";

export interface VolunteerJob {
  id: string;
  title: string;
  category: JobCategory;
  commitment: string;
  location: string;
  summary: string;
  tasks: string[];
  benefits: string[];
  requirements?: string[];
  contactEmail?: string;
  status: JobStatus;
  createdAt: string;
}

export type ApplicationStatus = "neu" | "kontaktiert" | "eingeladen" | "erledigt";

export interface JobApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  name: string;
  email: string;
  phone?: string;
  availability?: string;
  message: string;
  status: ApplicationStatus;
  read: boolean;
  mailSent: boolean;
  createdAt: string;
}

export const JOB_CATEGORIES: JobCategory[] = [
  "Trainer & Jugend",
  "Spielbetrieb",
  "Media & Marketing",
  "Organisation & Events",
  "Vorstand & Verwaltung",
];
