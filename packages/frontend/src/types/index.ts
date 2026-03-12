// Core API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// User and Authentication Types
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  organizationId: string;
  departmentId?: string;
  avatarUrl?: string;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
  department?: Department;
}

export type UserRole = 'EMPLOYEE' | 'MANAGER' | 'HR_ADMIN' | 'SUPER_ADMIN';

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// Organization and Department Types
export interface Organization {
  id: string;
  name: string;
  domain: string;
  settings: OrganizationSettings;
  createdAt: string;
  updatedAt: string;
  _count?: {
    users: number;
    surveys: number;
    departments: number;
  };
}

export interface OrganizationSettings {
  allowAnonymousResponses: boolean;
  requireManagerApproval: boolean;
  defaultSurveyVisibility: 'PUBLIC' | 'PRIVATE' | 'DEPARTMENT';
  emailNotifications: boolean;
  slackIntegration?: {
    webhookUrl: string;
    channel: string;
    enabled: boolean;
  };
}

export interface Department {
  id: string;
  name: string;
  description?: string;
  organizationId: string;
  managerId?: string;
  createdAt: string;
  updatedAt: string;
  manager?: User;
  _count?: {
    users: number;
    surveys: number;
  };
}

// Survey Types
export interface Survey {
  id: string;
  title: string;
  description?: string;
  category: SurveyCategory;
  status: SurveyStatus;
  visibility: SurveyVisibility;
  organizationId: string;
  createdBy: string;
  departmentId?: string;
  startDate?: string;
  endDate?: string;
  isAnonymous: boolean;
  allowMultipleResponses: boolean;
  requiresApproval: boolean;
  surveyData: SurveyDefinition;
  createdAt: string;
  updatedAt: string;
  creator?: User;
  department?: Department;
  analytics?: SurveyAnalytics;
  _count?: {
    responses: number;
    targets: number;
  };
}

export type SurveyCategory =
  | 'ENGAGEMENT'
  | 'SATISFACTION'
  | 'PULSE'
  | 'ONBOARDING'
  | 'EXIT'
  | 'FEEDBACK'
  | 'WELLNESS'
  | 'CUSTOM';

export type SurveyStatus = 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'ARCHIVED';
export type SurveyVisibility = 'PUBLIC' | 'PRIVATE' | 'DEPARTMENT';

export interface SurveyDefinition {
  title: string;
  description?: string;
  pages: SurveyPage[];
  showProgressBar?: boolean;
  showQuestionNumbers?: boolean;
  showCompletedPage?: boolean;
  completedHtml?: string;
  loadingHtml?: string;
  maxTimeToFinish?: number;
  firstPageIsStarted?: boolean;
  showPreviewBeforeComplete?: boolean;
  checkErrorsMode?: 'onNextPage' | 'onValueChanged' | 'onComplete';
}

export interface SurveyPage {
  name: string;
  title?: string;
  description?: string;
  elements: SurveyElement[];
  visibleIf?: string;
  enableIf?: string;
}

export interface SurveyElement {
  type: SurveyElementType;
  name: string;
  title: string;
  description?: string;
  isRequired?: boolean;
  visibleIf?: string;
  enableIf?: string;
  defaultValue?: any;
  correctAnswer?: any;
  choices?: SurveyChoice[];
  hasOther?: boolean;
  otherText?: string;
  colCount?: number;
  minValue?: number;
  maxValue?: number;
  step?: number;
  inputType?: string;
  placeholder?: string;
  maxLength?: number;
  rows?: number;
  autoGrow?: boolean;
  acceptedTypes?: string;
  storeDataAsText?: boolean;
  maxSize?: number;
  waitForUpload?: boolean;
  allowMultiple?: boolean;
  showPreview?: boolean;
  imageHeight?: string;
  imageWidth?: string;
}

export type SurveyElementType =
  | 'text'
  | 'textarea'
  | 'radiogroup'
  | 'checkbox'
  | 'dropdown'
  | 'rating'
  | 'ranking'
  | 'imagepicker'
  | 'boolean'
  | 'file'
  | 'html'
  | 'expression'
  | 'panel'
  | 'paneldynamic'
  | 'matrix'
  | 'matrixdropdown'
  | 'matrixdynamic'
  | 'multipletext'
  | 'image'
  | 'signaturepad';

export interface SurveyChoice {
  value: string | number;
  text: string;
  visibleIf?: string;
  enableIf?: string;
}

// Survey Response Types
export interface SurveyResponse {
  id: string;
  surveyId: string;
  userId?: string;
  status: ResponseStatus;
  submittedAt?: string;
  startedAt: string;
  completionTime?: number;
  ipAddress?: string;
  userAgent?: string;
  responseData: SurveyResponseData[];
  createdAt: string;
  updatedAt: string;
  user?: User;
  survey?: Survey;
}

export type ResponseStatus = 'DRAFT' | 'IN_PROGRESS' | 'SUBMITTED' | 'ABANDONED';

export interface SurveyResponseData {
  id: string;
  surveyResponseId: string;
  questionId: string;
  questionType: SurveyElementType;
  value: any;
  textValue?: string;
  numberValue?: number;
  booleanValue?: boolean;
  dateValue?: string;
  fileValue?: FileUpload[];
  createdAt: string;
  updatedAt: string;
}

export interface FileUpload {
  name: string;
  type: string;
  content: string;
  size?: number;
}

// Analytics Types
export interface SurveyAnalytics {
  id: string;
  surveyId: string;
  totalInvited: number;
  totalStarted: number;
  totalCompleted: number;
  completionRate: number;
  averageCompletionTime: number;
  responsesByDepartment: Record<string, number>;
  responsesByRole: Record<string, number>;
  responseDistribution: Record<string, any>;
  sentimentScores: Record<string, SentimentScore>;
  keyInsights: string[];
  lastCalculatedAt: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface SentimentScore {
  score: number;
  label: 'positive' | 'neutral' | 'negative';
  confidence: number;
}

export interface DashboardStats {
  summary: {
    totalSurveys: number;
    activeSurveys: number;
    totalResponses: number;
    averageCompletionRate: number;
    totalAnalyzedSurveys?: number;
    avgSentiment?: string;
    topInsights?: string[];
    hasAiInsights?: boolean;
  };
  recentSurveys: Array<{
    id: string;
    title: string;
    status: SurveyStatus;
    createdAt: string;
    _count: {
      surveyResponses: number;
    };
  }>;
  topCategories: Array<{
    category: SurveyCategory;
    _count: {
      category: number;
    };
  }>;
  completionRates: Array<{
    week: string;
    surveys: number;
    responses: number;
  }>;
}

// AI Analytics Types
export interface AIAnalyticsRequest {
  responses: string[];
  surveyId: string;
  organizationId: string;
  options?: {
    includeKeywords?: boolean;
    includeTrends?: boolean;
    includeRiskFactors?: boolean;
  };
}

export interface SentimentAnalysisResult {
  overallSentiment: {
    score: number;
    label: 'positive' | 'neutral' | 'negative';
    distribution: {
      positive: number;
      neutral: number;
      negative: number;
    };
  };
  sentimentScores: Record<string, SentimentScore>;
  keyThemes: Array<{
    theme: string;
    frequency: number;
    sentiment: number;
    examples: string[];
  }>;
  riskAreas: Array<{
    area: string;
    riskLevel: 'low' | 'medium' | 'high';
    description: string;
    affectedCount: number;
  }>;
  confidenceScore: number;
}

export interface EngagementRiskAssessment {
  riskLevel: 'low' | 'medium' | 'high' | 'unknown';
  riskFactors: Array<{
    factor: string;
    impact: 'low' | 'medium' | 'high';
    description: string;
    recommendation: string;
  }>;
  recommendations: Array<{
    priority: 'high' | 'medium' | 'low';
    action: string;
    description: string;
    timeline: string;
    impact: string;
  }>;
  affectedDepartments: string[];
  confidenceScore: number;
}

export interface ManagerRecommendations {
  actionItems: Array<{
    id: string;
    title: string;
    description: string;
    priority: 'high' | 'medium' | 'low';
    category: 'engagement' | 'communication' | 'development' | 'recognition' | 'workload';
    estimatedImpact: string;
    timeline: string;
    resources: string[];
  }>;
  priorities: Array<{
    area: string;
    urgency: number;
    description: string;
  }>;
  trends: Array<{
    metric: string;
    trend: 'improving' | 'stable' | 'declining';
    change: number;
    timeframe: string;
  }>;
}

// Chart and Visualization Types
export interface ChartData {
  labels: string[];
  datasets: ChartDataset[];
}

export interface ChartDataset {
  label: string;
  data: number[];
  backgroundColor?: string | string[];
  borderColor?: string | string[];
  borderWidth?: number;
  fill?: boolean;
  tension?: number;
}

export interface KPICard {
  id: string;
  title: string;
  value: string | number;
  change?: {
    value: number;
    trend: 'up' | 'down' | 'neutral';
    period: string;
  };
  icon?: string;
  color?: 'blue' | 'green' | 'red' | 'yellow' | 'purple' | 'gray';
  description?: string;
}

// Form and Validation Types
export interface FormField {
  name: string;
  label: string;
  type: 'text' | 'email' | 'password' | 'select' | 'textarea' | 'checkbox' | 'radio' | 'date' | 'number';
  placeholder?: string;
  required?: boolean;
  validation?: ValidationRule[];
  options?: Array<{ label: string; value: string | number }>;
  description?: string;
  disabled?: boolean;
}

export interface ValidationRule {
  type: 'required' | 'email' | 'min' | 'max' | 'pattern' | 'custom';
  value?: any;
  message: string;
}

// UI Component Types
export interface SelectOption {
  label: string;
  value: string | number;
  disabled?: boolean;
  group?: string;
}

export interface TableColumn<T = any> {
  key: keyof T;
  label: string;
  sortable?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
  render?: (value: any, row: T) => React.ReactNode;
}

export interface TableProps<T = any> {
  data: T[];
  columns: TableColumn<T>[];
  loading?: boolean;
  error?: string;
  onSort?: (column: keyof T, direction: 'asc' | 'desc') => void;
  onRowClick?: (row: T) => void;
  pagination?: {
    current: number;
    total: number;
    pageSize: number;
    onChange: (page: number) => void;
  };
}

// Error and Loading States
export interface AsyncState<T = any> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

export interface ErrorInfo {
  message: string;
  code?: string;
  field?: string;
  details?: Record<string, any>;
}

// WebSocket Types
export interface WebSocketMessage {
  type: string;
  data: any;
  timestamp: string;
  userId?: string;
  surveyId?: string;
}

export interface RealTimeUpdate {
  type: 'survey_response' | 'survey_status' | 'analytics_update' | 'user_activity';
  payload: any;
}

// Filter and Search Types
export interface FilterOptions {
  departments?: string[];
  roles?: UserRole[];
  surveyCategories?: SurveyCategory[];
  dateRange?: {
    start: string;
    end: string;
  };
  status?: string[];
}

export interface SearchParams {
  query?: string;
  filters?: FilterOptions;
  sort?: {
    field: string;
    direction: 'asc' | 'desc';
  };
  pagination?: {
    page: number;
    limit: number;
  };
}

// Export Types
export interface ExportOptions {
  format: 'csv' | 'xlsx' | 'pdf' | 'json';
  includeMetadata?: boolean;
  includeAnalytics?: boolean;
  dateRange?: {
    start: string;
    end: string;
  };
  filters?: FilterOptions;
}

export interface ExportResult {
  success: boolean;
  downloadUrl?: string;
  filename?: string;
  error?: string;
}

// Component Props Types
export interface BaseComponentProps {
  className?: string;
  children?: React.ReactNode;
  id?: string;
}

export interface ButtonProps extends BaseComponentProps {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  disabled?: boolean;
  loading?: boolean;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  fullWidth?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
}

export interface InputProps extends BaseComponentProps {
  type?: string;
  placeholder?: string;
  value?: string | number;
  defaultValue?: string | number;
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur?: (event: React.FocusEvent<HTMLInputElement>) => void;
  onFocus?: (event: React.FocusEvent<HTMLInputElement>) => void;
  disabled?: boolean;
  required?: boolean;
  error?: string;
  label?: string;
  description?: string;
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
}

// Route and Navigation Types
export interface RouteConfig {
  path: string;
  component: React.ComponentType;
  exact?: boolean;
  private?: boolean;
  roles?: UserRole[];
  title?: string;
  icon?: React.ReactNode;
  hidden?: boolean;
}

export interface NavigationItem {
  id: string;
  label: string;
  path: string;
  icon?: React.ReactNode;
  badge?: string | number;
  children?: NavigationItem[];
  roles?: UserRole[];
  external?: boolean;
}

// Theme and Styling Types
export interface ThemeConfig {
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    surface: string;
    text: string;
    textSecondary: string;
    border: string;
    error: string;
    warning: string;
    success: string;
    info: string;
  };
  fonts: {
    primary: string;
    secondary: string;
    mono: string;
  };
  spacing: {
    xs: string;
    sm: string;
    md: string;
    lg: string;
    xl: string;
  };
  borderRadius: {
    sm: string;
    md: string;
    lg: string;
    xl: string;
  };
  shadows: {
    sm: string;
    md: string;
    lg: string;
    xl: string;
  };
}

// Utility Types
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export type RequiredOnly<T, K extends keyof T> = Partial<T> & Required<Pick<T, K>>;

export type ArrayElement<ArrayType extends readonly unknown[]> =
  ArrayType extends readonly (infer ElementType)[] ? ElementType : never;

export type KeysOfType<T, U> = {
  [K in keyof T]: T[K] extends U ? K : never;
}[keyof T];

export type NonNullableObject<T> = {
  [K in keyof T]: NonNullable<T[K]>;
};