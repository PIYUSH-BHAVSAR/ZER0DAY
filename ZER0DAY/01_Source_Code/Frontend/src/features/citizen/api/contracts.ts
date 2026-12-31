// Local proposals only. Replace with shared generated DTOs once published.
export type Message = {
  session_id: string | null;
  message_id: string;
  channel: "web" | "ivr" | "whatsapp";
  language: "en" | "hi" | "mr";
  text: string;
  attachments: AttachmentRef[];
  location?: DeviceLocation;
  update?: { revision: number; schema_version: string } & (
    { field: string } | { contact: ContactPreferences }
  );
};
export type DeviceLocation = {
  latitude: number;
  longitude: number;
  accuracy_m: number;
  device_timestamp: string;
};
export type AttachmentRef = {
  attachment_id: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  device_timestamp: string;
  simulated?: boolean;
};

// Proposed guest and consent contracts. Only the backend can verify a contact.
export type NotificationChannel =
  "whatsapp" | "sms" | "email" | "voice" | "manual";
export type ContactPreferences = {
  phone?: string;
  email?: string;
  preferred_language: Message["language"];
  preferred_channel: NotificationChannel;
  notification_consent: boolean;
};
export type ContactVerification = Partial<
  Record<"phone" | "email", "unverified" | "pending" | "verified">
>;
export type GuestSession = {
  session_id: string;
  channel: Message["channel"];
  contact?: ContactPreferences;
  verification?: ContactVerification;
};
export type TrackingAccess =
  | { method: "recovery_code"; recovery_code: string }
  | { method: "secure_link"; token: string }
  | { method: "verified_account" };

type Result = { simulated?: boolean };
export type Session = Result & {
  session_id: string;
  response_text: string;
  draft: Record<string, unknown>;
  // Only these fields are approved for display and correction by intake.
  review_fields?: {
    key: string;
    label: string;
    editable: boolean;
    display_value?: string;
  }[];
  contact?: ContactPreferences;
  verification?: ContactVerification;
  missing_fields: string[];
  schema_version: string;
  revision: number;
  ready_for_confirmation: boolean;
  correlation_id: string;
};

export type Confirmation = {
  confirmed: true;
  revision: number;
  schema_version: string;
  client_submission_id: string;
};
export type Receipt = Result & {
  reference?: string;
  demo_recovery_code?: string;
  submitted_at?: string;
  grievance_id: string;
  status: string;
  message: string;
};
export type Grievance = Result & {
  grievance_id: string;
  status: string;
  description: string;
  category: string | null;
  department: string | null;
  priority?: string | null;
  registered_at?: string | null;
  sla_deadline_at?: string | null;
  escalation_level?: number | null;
  timeline: {
    event_id: string;
    occurred_at: string;
    status: string;
    note?: string;
  }[];
  department_updates?: {
    update_id: string;
    occurred_at: string;
    text: string;
  }[];
  information_requests?: {
    request_id: string;
    occurred_at: string;
    question: string;
    answered: boolean;
  }[];
  evidence?: {
    evidence_id: string;
    label: string;
    received_at: string;
    mime_type: string;
  }[];
  municipal_citations?: { title: string; page: number }[];
};
export type Categories = Result & {
  items: string[];
  total: number;
  page: number;
  page_size: number;
};
export type Acknowledgement = Result & { accepted: boolean };
export type ResolutionFeedback = {
  resolved: boolean;
  comment?: string;
  attachments?: AttachmentRef[];
  location?: DeviceLocation;
};
export interface CitizenApi {
  sendMessage(payload: Message): Promise<Session>;
  getSession(sessionId: string): Promise<Session>;
  confirmGrievance(sessionId: string, payload: Confirmation): Promise<Receipt>;
  getCategories(): Promise<Categories>;
  getGrievance(
    grievanceId: string,
    access?: TrackingAccess,
  ): Promise<Grievance>;
  submitEvidence(
    grievanceId: string,
    payload: { attachment_id: string },
  ): Promise<Acknowledgement>;
  submitFeedback(
    token: string,
    payload: ResolutionFeedback,
  ): Promise<Acknowledgement>;
}

export class CitizenApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public retryable = false,
    public fields: string[] | Record<string, string> = [],
    public correlation_id?: string,
    public status?: number,
  ) {
    super(message);
  }
}
