// API Types for EnglishYaari
export interface ApiResponse<T> {
  status: 'success' | 'error';
  message?: string;
  data: T;
  timestamp?: string;
}

export interface PaginatedResponse<T> {
  status: 'success' | 'error';
  data: T[];
  pagination: {
    totalItems: number;
    totalPages: number;
    currentPage: number;
    pageSize: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export interface User {
  id: string;
  phoneNumber: string;
  email?: string;
  fullName: string;
  profileImageUrl?: string;
  role: 'STUDENT' | 'TUTOR' | 'ADMIN';
}

export interface AuthResponse {
  userId: string;
  phoneNumber: string;
  fullName: string;
  role: string;
  isProfileComplete: boolean;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: string;
}

export interface StudentProfile {
  studentId: string;
  userId: string;
  fullName: string;
  phoneNumber: string;
  email?: string;
  profileImageUrl?: string;
  bio?: string;
  learningLevel: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'FLUENT';
  country?: string;
  timezone?: string;
  preferredSessionDuration: number;
  completedSessionsCount: number;
  totalSessionsCount: number;
  averageRating: number;
  walletBalance: number;
  createdAt: string;
  updatedAt: string;
}

export interface TutorProfile {
  tutorId: string;
  userId: string;
  fullName: string;
  phoneNumber: string;
  email?: string;
  profileImageUrl?: string;
  bio?: string;
  yearsOfExperience?: number;
  hourlyRate: number;
  totalCompletedSessions: number;
  averageRating: number;
  totalReviews: number;
  introVideoUrl?: string;
  verificationStatus: 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
  isFeatured: boolean;
  languagesSpoken?: string[];
  specializations?: string[];
  availabilityStatus: 'AVAILABLE' | 'BUSY' | 'ON_LEAVE';
  country?: string;
  timezone?: string;
  createdAt: string;
  updatedAt: string;
  isFavorite?: boolean;
}

export interface TutorListItem {
  tutorId: string;
  userId: string;
  fullName: string;
  profileImageUrl?: string;
  bio?: string;
  yearsOfExperience?: number;
  hourlyRate: number;
  averageRating: number;
  totalReviews: number;
  totalCompletedSessions: number;
  verificationStatus: string;
  isFeatured: boolean;
  availabilityStatus: string;
  isFavorite?: boolean;
}

export interface Booking {
  id: string;
  studentId: string;
  studentName: string;
  studentProfileImage?: string;
  tutorId: string;
  tutorName: string;
  tutorProfileImage?: string;
  sessionDate: string;
  sessionStartTime: string;
  sessionEndTime: string;
  sessionDurationMinutes: number;
  bookingStatus: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'NO_SHOW';
  sessionStatus: 'UPCOMING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'MISSED';
  totalAmount: number;
  discountAmount: number;
  finalAmount: number;
  couponCode?: string;
  meetingRoomId?: string;
  meetingLink?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  bookingId: string;
  reviewerId: string;
  reviewerName: string;
  reviewerProfileImage?: string;
  rating: number;
  reviewText?: string;
  aspects?: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  notificationType: string;
  title: string;
  message: string;
  data?: string;
  isRead: boolean;
  readAt?: string;
  actionUrl?: string;
  createdAt: string;
}

export interface AvailabilitySlot {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isRecurring: boolean;
  recurringUntil?: string;
  maxSlotsPerDay: number;
  isActive: boolean;
}

// Request Types
export interface SendOtpRequest {
  phoneNumber: string;
  userRole: 'STUDENT' | 'TUTOR';
}

export interface VerifyOtpRequest {
  phoneNumber: string;
  otp: string;
  deviceId?: string;
  fullName: string;
  userRole: 'STUDENT' | 'TUTOR';
}

export interface UpdateStudentProfileRequest {
  bio?: string;
  learningLevel?: string;
  country?: string;
  timezone?: string;
  preferredSessionDuration?: number;
  notificationPreferences?: {
    emailNotifications?: boolean;
    pushNotifications?: boolean;
    smsNotifications?: boolean;
  };
}

export interface UpdateTutorProfileRequest {
  bio?: string;
  yearsOfExperience?: number;
  hourlyRate?: number;
  introVideoUrl?: string;
  languagesSpoken?: string[];
  certifications?: Array<{
    name: string;
    fileUrl: string;
    expiryDate?: string;
  }>;
  education?: {
    degree: string;
    institution: string;
    year: number;
  };
  specializations?: string[];
  country?: string;
  timezone?: string;
}

export interface CreateBookingRequest {
  tutorId: string;
  sessionDate: string;
  sessionStartTime: string;
  sessionEndTime: string;
  sessionDurationMinutes?: number;
  couponCode?: string;
  notes?: string;
}

export interface CreateReviewRequest {
  bookingId: string;
  rating: number;
  reviewText?: string;
  aspects?: Record<string, number>;
}

export interface CreateAvailabilitySlotRequest {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isRecurring?: boolean;
  recurringUntil?: string;
  maxSlotsPerDay?: number;
}
