export type UserRole = 'student' | 'admin';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  targetState: string;
  targetConcurso: string;
  downloadPassword: string;
  role: UserRole;
  saturdayAccess: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PlatformConfig {
  pixKey: string;
  pixReceiverName: string;
  pixBank: string;
  pixWhatsApp: string;
  pixEnabled: boolean;
  pixInstructions: string;
  saturdayMeetUrl: string;
  saturdaySchedule: string;
  saturdayTopic: string;
  saturdayLiveActive: boolean;
  updatedAt?: unknown;
}

export interface StudyPackage {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  priceCents: number;
  stateFocus: string;
  targetConcursos: string;
  includedMaterialIds: string[];
  includesSaturdayLive: boolean;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudyMaterial {
  id: string;
  title: string;
  subject: string;
  targetConcurso: string;
  targetState: string;
  banca: string;
  summary: string;
  lawsIncluded: string;
  packageId: string;
  priceCents: number;
  isFree: boolean;
  fileType: 'pdf' | 'word' | 'both';
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MaterialPayload {
  materialId: string;
  contentMarkdown: string;
  externalFileUrl: string;
  updatedAt?: unknown;
}

export interface PaymentOrder {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  itemType: 'package' | 'material';
  itemId: string;
  itemTitle: string;
  amountCents: number;
  receiptUrl: string;
  receiptNote: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserEntitlement {
  id: string;
  userId: string;
  itemType: 'package' | 'material';
  itemId: string;
  orderId: string;
  grantedBy: string;
  createdAt?: unknown;
}

export interface QuestionItem {
  id: string;
  subject: string;
  topic: string;
  recommendedFor: string;
  banca: string;
  year: number;
  statement: string;
  options: string[];
  correctIndex: number;
  commentary: string;
  createdAt?: unknown;
}

export interface ConcursoItem {
  id: string;
  title: string;
  organ: string;
  state: string;
  city?: string;
  vacancies: string;
  salary: string;
  education: string;
  deadline: string;
  status: string;
  link: string;
  previewSummary: string;
  mainLaws: string[];
  subjectsPreview: string[];
}

export interface EditalAnalysis {
  title: string;
  state: string;
  organ: string;
  banca: string;
  summary: string;
  mainLaws: string[];
  subjects: Array<{
    name: string;
    priority: string;
    topics: string[];
    keyLaws: string[];
  }>;
  aldoStudyTip: string;
  recommendedMaterialKeywords: string[];
}

export interface EditalComparison {
  commonSubjects: Array<{
    subject: string;
    description: string;
    sharedLaws: string[];
    appliesTo: string[];
  }>;
  exclusiveByConcurso: Array<{
    concursoTitle: string;
    state: string;
    exclusiveTopics: string[];
    specificLaws: string[];
    recommendedFocus: string;
  }>;
  studyPlanRecommendation: string;
}

export interface HonorCertificate {
  id: string;
  userId: string;
  studentName: string;
  studentEmail: string;
  concursoTitle: string;
  examDate: string;
  studyHours: number;
  honorNote: string;
  verificationCode: string;
  issuedBy: string;
  createdAt?: unknown;
}
