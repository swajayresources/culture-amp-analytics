import type {
  UserRole,
  SurveyCategory,
  SurveyStatus,
  NavigationItem,
  ThemeConfig,
  SelectOption
} from '@/types';

// API Configuration
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api';
export const WS_BASE_URL = import.meta.env.VITE_WS_BASE_URL || 'ws://localhost:3001';

// Application Configuration
export const APP_NAME = 'Culture Amp Analytics Dashboard';
export const APP_VERSION = '1.0.0';
export const APP_DESCRIPTION = 'Professional employee survey analytics platform';

// Authentication
export const TOKEN_KEY = 'culture_amp_token';
export const REFRESH_TOKEN_KEY = 'culture_amp_refresh_token';
export const USER_KEY = 'culture_amp_user';

// API Timeouts (in milliseconds)
export const API_TIMEOUT = 30000;
export const UPLOAD_TIMEOUT = 120000;
export const WEBSOCKET_RECONNECT_DELAY = 5000;

// Pagination
export const DEFAULT_PAGE_SIZE = 20;
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

// Chart Colors
export const CHART_COLORS = {
  primary: ['#3B82F6', '#1D4ED8', '#1E40AF', '#1E3A8A'],
  sentiment: {
    positive: '#10B981',
    neutral: '#F59E0B',
    negative: '#EF4444'
  },
  departments: [
    '#3B82F6', '#10B981', '#F59E0B', '#EF4444',
    '#8B5CF6', '#06B6D4', '#84CC16', '#F97316',
    '#EC4899', '#6B7280', '#14B8A6', '#A855F7'
  ],
  gradient: {
    blue: ['#3B82F6', '#1E40AF'],
    green: ['#10B981', '#059669'],
    orange: ['#F59E0B', '#D97706'],
    red: ['#EF4444', '#DC2626'],
    purple: ['#8B5CF6', '#7C3AED']
  }
};

// User Roles
export const USER_ROLES: Record<UserRole, string> = {
  EMPLOYEE: 'Employee',
  MANAGER: 'Manager',
  HR_ADMIN: 'HR Admin',
  SUPER_ADMIN: 'Super Admin'
};

export const ROLE_HIERARCHY: Record<UserRole, number> = {
  EMPLOYEE: 1,
  MANAGER: 2,
  HR_ADMIN: 3,
  SUPER_ADMIN: 4
};

// Survey Categories
export const SURVEY_CATEGORIES: Record<SurveyCategory, string> = {
  ENGAGEMENT: 'Employee Engagement',
  SATISFACTION: 'Job Satisfaction',
  PULSE: 'Pulse Survey',
  ONBOARDING: 'Onboarding',
  EXIT: 'Exit Interview',
  FEEDBACK: '360 Feedback',
  WELLNESS: 'Wellness Check',
  CUSTOM: 'Custom Survey'
};

export const SURVEY_CATEGORY_COLORS: Record<SurveyCategory, string> = {
  ENGAGEMENT: '#3B82F6',
  SATISFACTION: '#10B981',
  PULSE: '#F59E0B',
  ONBOARDING: '#8B5CF6',
  EXIT: '#EF4444',
  FEEDBACK: '#06B6D4',
  WELLNESS: '#84CC16',
  CUSTOM: '#6B7280'
};

// Survey Status
export const SURVEY_STATUSES: Record<SurveyStatus, string> = {
  DRAFT: 'Draft',
  ACTIVE: 'Active',
  PAUSED: 'Paused',
  COMPLETED: 'Completed',
  ARCHIVED: 'Archived'
};

export const SURVEY_STATUS_COLORS: Record<SurveyStatus, string> = {
  DRAFT: '#6B7280',
  ACTIVE: '#10B981',
  PAUSED: '#F59E0B',
  COMPLETED: '#3B82F6',
  ARCHIVED: '#9CA3AF'
};

// Navigation Configuration
export const NAVIGATION_ITEMS: NavigationItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/dashboard',
    icon: 'BarChart3',
    roles: ['EMPLOYEE', 'MANAGER', 'HR_ADMIN', 'SUPER_ADMIN']
  },
  {
    id: 'surveys',
    label: 'Surveys',
    path: '/surveys',
    icon: 'FileText',
    roles: ['MANAGER', 'HR_ADMIN', 'SUPER_ADMIN'],
    children: [
      {
        id: 'survey-list',
        label: 'All Surveys',
        path: '/surveys',
        roles: ['MANAGER', 'HR_ADMIN', 'SUPER_ADMIN']
      },
      {
        id: 'survey-create',
        label: 'Create Survey',
        path: '/surveys/create',
        roles: ['MANAGER', 'HR_ADMIN', 'SUPER_ADMIN']
      },
      {
        id: 'survey-templates',
        label: 'Templates',
        path: '/surveys/templates',
        roles: ['HR_ADMIN', 'SUPER_ADMIN']
      }
    ]
  },
  {
    id: 'analytics',
    label: 'Analytics',
    path: '/analytics',
    icon: 'TrendingUp',
    roles: ['MANAGER', 'HR_ADMIN', 'SUPER_ADMIN'],
    children: [
      {
        id: 'analytics-overview',
        label: 'Overview',
        path: '/analytics',
        roles: ['MANAGER', 'HR_ADMIN', 'SUPER_ADMIN']
      },
      {
        id: 'analytics-sentiment',
        label: 'Sentiment Analysis',
        path: '/analytics/sentiment',
        roles: ['MANAGER', 'HR_ADMIN', 'SUPER_ADMIN']
      },
      {
        id: 'analytics-engagement',
        label: 'Engagement Risks',
        path: '/analytics/engagement',
        roles: ['HR_ADMIN', 'SUPER_ADMIN']
      },
      {
        id: 'analytics-recommendations',
        label: 'Recommendations',
        path: '/analytics/recommendations',
        roles: ['MANAGER', 'HR_ADMIN', 'SUPER_ADMIN']
      }
    ]
  },
  {
    id: 'reports',
    label: 'Reports',
    path: '/reports',
    icon: 'FileBarChart',
    roles: ['MANAGER', 'HR_ADMIN', 'SUPER_ADMIN']
  },
  {
    id: 'employees',
    label: 'Employees',
    path: '/employees',
    icon: 'Users',
    roles: ['HR_ADMIN', 'SUPER_ADMIN']
  },
  {
    id: 'departments',
    label: 'Departments',
    path: '/departments',
    icon: 'Building2',
    roles: ['HR_ADMIN', 'SUPER_ADMIN']
  },
  {
    id: 'settings',
    label: 'Settings',
    path: '/settings',
    icon: 'Settings',
    roles: ['HR_ADMIN', 'SUPER_ADMIN']
  }
];

// Form Options
export const TIMEZONE_OPTIONS: SelectOption[] = [
  { label: 'UTC', value: 'UTC' },
  { label: 'Eastern Time (ET)', value: 'America/New_York' },
  { label: 'Central Time (CT)', value: 'America/Chicago' },
  { label: 'Mountain Time (MT)', value: 'America/Denver' },
  { label: 'Pacific Time (PT)', value: 'America/Los_Angeles' },
  { label: 'European Time (CET)', value: 'Europe/Berlin' },
  { label: 'British Time (GMT)', value: 'Europe/London' },
  { label: 'Australian Eastern (AEST)', value: 'Australia/Sydney' }
];

export const LANGUAGE_OPTIONS: SelectOption[] = [
  { label: 'English', value: 'en' },
  { label: 'Spanish', value: 'es' },
  { label: 'French', value: 'fr' },
  { label: 'German', value: 'de' },
  { label: 'Italian', value: 'it' },
  { label: 'Portuguese', value: 'pt' },
  { label: 'Dutch', value: 'nl' },
  { label: 'Japanese', value: 'ja' },
  { label: 'Chinese (Simplified)', value: 'zh-CN' },
  { label: 'Chinese (Traditional)', value: 'zh-TW' }
];

export const DEPARTMENT_COLORS = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444',
  '#8B5CF6', '#06B6D4', '#84CC16', '#F97316',
  '#EC4899', '#6B7280', '#14B8A6', '#A855F7',
  '#F87171', '#60A5FA', '#34D399', '#FBBF24'
];

// Export Formats
export const EXPORT_FORMATS: SelectOption[] = [
  { label: 'CSV', value: 'csv' },
  { label: 'Excel (XLSX)', value: 'xlsx' },
  { label: 'PDF Report', value: 'pdf' },
  { label: 'JSON Data', value: 'json' }
];

// Date Range Presets
export const DATE_RANGE_PRESETS = [
  { label: 'Last 7 days', value: '7d' },
  { label: 'Last 30 days', value: '30d' },
  { label: 'Last 3 months', value: '3m' },
  { label: 'Last 6 months', value: '6m' },
  { label: 'Last year', value: '1y' },
  { label: 'All time', value: 'all' }
];

// File Upload
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
export const ACCEPTED_DOCUMENT_TYPES = ['application/pdf', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

// Validation
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/;

// Animation Durations
export const ANIMATION_DURATION = {
  fast: 150,
  normal: 300,
  slow: 500
};

// Breakpoints (matching Tailwind CSS)
export const BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536
};

// Theme Configuration
export const THEME_CONFIG: ThemeConfig = {
  colors: {
    primary: '#3B82F6',
    secondary: '#6B7280',
    accent: '#10B981',
    background: '#FFFFFF',
    surface: '#F9FAFB',
    text: '#111827',
    textSecondary: '#6B7280',
    border: '#E5E7EB',
    error: '#EF4444',
    warning: '#F59E0B',
    success: '#10B981',
    info: '#3B82F6'
  },
  fonts: {
    primary: 'Inter, system-ui, sans-serif',
    secondary: 'Inter, system-ui, sans-serif',
    mono: 'JetBrains Mono, Menlo, monospace'
  },
  spacing: {
    xs: '0.25rem',
    sm: '0.5rem',
    md: '1rem',
    lg: '1.5rem',
    xl: '2rem'
  },
  borderRadius: {
    sm: '0.25rem',
    md: '0.375rem',
    lg: '0.5rem',
    xl: '0.75rem'
  },
  shadows: {
    sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
    lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
    xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)'
  }
};

// WebSocket Events
export const WS_EVENTS = {
  CONNECT: 'connect',
  DISCONNECT: 'disconnect',
  SURVEY_RESPONSE_UPDATE: 'survey_response_update',
  SURVEY_STATUS_CHANGE: 'survey_status_change',
  ANALYTICS_UPDATE: 'analytics_update',
  USER_ACTIVITY: 'user_activity',
  NOTIFICATION: 'notification'
};

// Local Storage Keys
export const STORAGE_KEYS = {
  THEME: 'culture_amp_theme',
  SIDEBAR_COLLAPSED: 'culture_amp_sidebar_collapsed',
  DASHBOARD_LAYOUT: 'culture_amp_dashboard_layout',
  TABLE_PREFERENCES: 'culture_amp_table_preferences',
  FILTER_PREFERENCES: 'culture_amp_filter_preferences'
};

// Error Messages
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error. Please check your connection.',
  UNAUTHORIZED: 'You are not authorized to access this resource.',
  FORBIDDEN: 'Access denied. Insufficient permissions.',
  NOT_FOUND: 'The requested resource was not found.',
  VALIDATION_ERROR: 'Please check your input and try again.',
  SERVER_ERROR: 'Something went wrong. Please try again later.',
  TIMEOUT: 'Request timed out. Please try again.',
  UNKNOWN: 'An unknown error occurred.'
};

// Success Messages
export const SUCCESS_MESSAGES = {
  SURVEY_CREATED: 'Survey created successfully!',
  SURVEY_UPDATED: 'Survey updated successfully!',
  SURVEY_DELETED: 'Survey deleted successfully!',
  RESPONSE_SUBMITTED: 'Response submitted successfully!',
  DATA_EXPORTED: 'Data exported successfully!',
  SETTINGS_SAVED: 'Settings saved successfully!',
  USER_INVITED: 'User invitation sent successfully!',
  PASSWORD_CHANGED: 'Password changed successfully!'
};

// Chart Configuration
export const CHART_CONFIG = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: true,
      position: 'bottom' as const,
      labels: {
        usePointStyle: true,
        padding: 20
      }
    },
    tooltip: {
      backgroundColor: '#1F2937',
      titleColor: '#F9FAFB',
      bodyColor: '#F9FAFB',
      borderColor: '#374151',
      borderWidth: 1,
      cornerRadius: 8,
      displayColors: true,
      padding: 12
    }
  },
  scales: {
    x: {
      grid: {
        display: false
      },
      ticks: {
        color: '#6B7280'
      }
    },
    y: {
      grid: {
        color: '#F3F4F6'
      },
      ticks: {
        color: '#6B7280'
      }
    }
  }
};

// AI Analytics Constants
export const AI_CONFIDENCE_THRESHOLDS = {
  HIGH: 0.8,
  MEDIUM: 0.6,
  LOW: 0.4
};

export const SENTIMENT_LABELS = {
  positive: 'Positive',
  neutral: 'Neutral',
  negative: 'Negative'
};

export const RISK_LEVELS = {
  low: 'Low Risk',
  medium: 'Medium Risk',
  high: 'High Risk',
  unknown: 'Unknown'
};

export const RECOMMENDATION_PRIORITIES = {
  high: 'High Priority',
  medium: 'Medium Priority',
  low: 'Low Priority'
};

// Feature Flags
export const FEATURE_FLAGS = {
  AI_ANALYTICS: import.meta.env.VITE_FEATURE_AI_ANALYTICS === 'true',
  REAL_TIME_UPDATES: import.meta.env.VITE_FEATURE_REAL_TIME === 'true',
  ADVANCED_EXPORTS: import.meta.env.VITE_FEATURE_ADVANCED_EXPORTS === 'true',
  SURVEY_TEMPLATES: import.meta.env.VITE_FEATURE_SURVEY_TEMPLATES === 'true',
  DEPARTMENT_MANAGEMENT: import.meta.env.VITE_FEATURE_DEPARTMENT_MGMT === 'true'
};

// WebSocket Configuration
export const WEBSOCKET_CONFIG = {
  url: WS_BASE_URL,
  reconnectInterval: 1000,
  maxReconnectAttempts: 5,
  heartbeatInterval: 30000, // 30 seconds
  timeout: 10000 // 10 seconds
};