import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiResponse, AuthResponse, PaginatedResponse } from '../types';

const BASE_URL = 'http://10.0.2.2:8080/api'; // Android emulator localhost
// const BASE_URL = 'http://localhost:8080/api'; // iOS simulator

// Auth failure callback
type AuthFailureCallback = () => void;

class ApiService {
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private onAuthFailure: AuthFailureCallback | null = null;

  // Set callback for auth failures (e.g., to logout user)
  setAuthFailureCallback(callback: AuthFailureCallback) {
    this.onAuthFailure = callback;
  }

  async init() {
    this.accessToken = await AsyncStorage.getItem('accessToken');
    this.refreshToken = await AsyncStorage.getItem('refreshToken');
  }

  async setTokens(accessToken: string, refreshToken: string) {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    await AsyncStorage.setItem('accessToken', accessToken);
    await AsyncStorage.setItem('refreshToken', refreshToken);
  }

  async clearTokens() {
    this.accessToken = null;
    this.refreshToken = null;
    await AsyncStorage.removeItem('accessToken');
    await AsyncStorage.removeItem('refreshToken');
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${BASE_URL}${endpoint}`;
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.accessToken) {
      headers['Authorization'] = `Bearer ${this.accessToken}`;
    }

    console.log(`API Request: ${options.method || 'GET'} ${endpoint}`);

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      console.log(`API Response: ${response.status} ${response.statusText}`);

      // Handle 401 (Unauthorized) or 403 (Forbidden)
      if (response.status === 401 || response.status === 403) {
        // Try to refresh token if we have one
        if (this.refreshToken) {
          console.log('Token expired, attempting refresh...');
          const refreshed = await this.refreshAccessToken();
          if (refreshed) {
            headers['Authorization'] = `Bearer ${this.accessToken}`;
            const retryResponse = await fetch(url, { ...options, headers });
            if (retryResponse.ok) {
              return retryResponse.json();
            }
          }
        }
        
        // Refresh failed or no refresh token - trigger auth failure
        console.log('Authentication failed, triggering logout...');
        await this.clearTokens();
        if (this.onAuthFailure) {
          this.onAuthFailure();
        }
        throw new Error('Session expired. Please login again.');
      }

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`API Error: ${response.status} - ${errorText}`);
        let error;
        try {
          error = JSON.parse(errorText);
        } catch {
          error = { message: errorText || `HTTP ${response.status}` };
        }
        throw new Error(error.message || `Request failed: ${response.status}`);
      }

      return response.json();
    } catch (error: any) {
      console.error(`API Error for ${endpoint}:`, error.message);
      throw error;
    }
  }

  private async refreshAccessToken(): Promise<boolean> {
    try {
      const response = await fetch(`${BASE_URL}/v1/auth/refresh-token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.refreshToken}`,
        },
      });

      if (response.ok) {
        const data: ApiResponse<AuthResponse> = await response.json();
        this.accessToken = data.data.accessToken;
        await AsyncStorage.setItem('accessToken', data.data.accessToken);
        return true;
      }
    } catch (error) {
      console.error('Failed to refresh token:', error);
    }
    return false;
  }

  // Auth APIs
  async sendOtp(phoneNumber: string, userRole: 'STUDENT' | 'TUTOR') {
    return this.request<ApiResponse<{ phoneNumber: string; otpExpirySeconds: number; otp?: string }>>(
      '/v1/auth/send-otp',
      {
        method: 'POST',
        body: JSON.stringify({ phoneNumber, userRole }),
      }
    );
  }

  async verifyOtp(data: {
    phoneNumber: string;
    otp: string;
    fullName: string;
    userRole: 'STUDENT' | 'TUTOR';
    deviceId?: string;
  }) {
    const response = await this.request<ApiResponse<AuthResponse>>(
      '/v1/auth/verify-otp',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
    
    if (response.data.accessToken) {
      await this.setTokens(response.data.accessToken, response.data.refreshToken);
    }
    
    return response;
  }

  async logout() {
    await this.request<ApiResponse<void>>('/v1/auth/logout', { method: 'POST' });
    await this.clearTokens();
  }

  // Student APIs
  async getStudentProfile() {
    return this.request<ApiResponse<any>>('/v1/students/profile');
  }

  async updateStudentProfile(data: any) {
    return this.request<ApiResponse<any>>('/v1/students/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // Tutor APIs
  async getTutors(params?: {
    page?: number;
    size?: number;
    minPrice?: number;
    maxPrice?: number;
    sortBy?: string;
    sortDir?: string;
  }) {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, value.toString());
        }
      });
    }
    return this.request<PaginatedResponse<any>>(`/v1/tutors?${searchParams}`);
  }

  async getFeaturedTutors() {
    return this.request<ApiResponse<any[]>>('/v1/tutors/featured');
  }

  async getTutorById(tutorId: string) {
    return this.request<ApiResponse<any>>(`/v1/tutors/${tutorId}`);
  }

  async getTutorAvailability(tutorId: string) {
    return this.request<ApiResponse<any[]>>(`/v1/tutors/${tutorId}/availability`);
  }

  async getTutorReviews(tutorId: string, page = 0, size = 20) {
    return this.request<PaginatedResponse<any>>(
      `/v1/tutors/${tutorId}/reviews?page=${page}&size=${size}`
    );
  }

  async getTutorProfile() {
    return this.request<ApiResponse<any>>('/v1/tutors/profile');
  }

  async updateTutorProfile(data: any) {
    return this.request<ApiResponse<any>>('/v1/tutors/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async getAvailabilitySlots() {
    return this.request<ApiResponse<any[]>>('/v1/tutors/availability-slots');
  }

  async addAvailabilitySlot(data: any) {
    console.log('API: Adding availability slot:', JSON.stringify(data));
    try {
      const result = await this.request<ApiResponse<void>>('/v1/tutors/availability-slots', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      console.log('API: Slot added successfully');
      return result;
    } catch (error: any) {
      console.error('API: Failed to add slot:', error.message || error);
      throw error;
    }
  }

  async deleteAvailabilitySlot(slotId: string) {
    return this.request<ApiResponse<void>>(`/v1/tutors/availability-slots/${slotId}`, {
      method: 'DELETE',
    });
  }

  // Booking APIs
  async createBooking(data: any) {
    return this.request<ApiResponse<any>>('/v1/bookings', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getBooking(bookingId: string) {
    return this.request<ApiResponse<any>>(`/v1/bookings/${bookingId}`);
  }

  async getStudentBookings(page = 0, size = 20) {
    return this.request<PaginatedResponse<any>>(`/v1/bookings?page=${page}&size=${size}`);
  }

  async getUpcomingBookings() {
    return this.request<ApiResponse<any[]>>('/v1/bookings/upcoming');
  }

  async getTutorBookings(page = 0, size = 20) {
    return this.request<PaginatedResponse<any>>(`/v1/bookings/tutor?page=${page}&size=${size}`);
  }

  async cancelBooking(bookingId: string, reason?: string) {
    return this.request<ApiResponse<any>>(`/v1/bookings/${bookingId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  }

  async acceptBooking(bookingId: string) {
    return this.request<ApiResponse<any>>(`/v1/bookings/${bookingId}/accept`, {
      method: 'POST',
    });
  }

  async completeSession(bookingId: string) {
    return this.request<ApiResponse<any>>(`/v1/bookings/${bookingId}/complete`, {
      method: 'POST',
    });
  }

  // Review APIs
  async createReview(data: any) {
    return this.request<ApiResponse<any>>('/v1/reviews', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Notification APIs
  async getNotifications(page = 0, size = 20) {
    return this.request<PaginatedResponse<any>>(`/v1/notifications?page=${page}&size=${size}`);
  }

  async getUnreadNotifications() {
    return this.request<ApiResponse<any[]>>('/v1/notifications/unread');
  }

  async getUnreadCount() {
    return this.request<ApiResponse<{ count: number }>>('/v1/notifications/unread-count');
  }

  async markNotificationAsRead(notificationId: string) {
    return this.request<ApiResponse<void>>(`/v1/notifications/${notificationId}/read`, {
      method: 'PUT',
    });
  }

  async markAllNotificationsAsRead() {
    return this.request<ApiResponse<void>>('/v1/notifications/read-all', {
      method: 'PUT',
    });
  }

  // Home API
  async getHomeData() {
    return this.request<ApiResponse<any>>('/v1/home');
  }
}

export const api = new ApiService();
export default api;
