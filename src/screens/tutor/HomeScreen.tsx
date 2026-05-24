import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import LinearGradient from 'react-native-linear-gradient';

const { width } = Dimensions.get('window');

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface AvailabilitySlot {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  isBooked: boolean;
  dayOfWeek: string;
}

interface Booking {
  id: string;
  sessionDate: string;
  sessionStartTime: string;
  sessionEndTime: string;
  studentName: string;
  studentImage?: string;
  bookingStatus: string;
  sessionStatus: string;
  totalAmount: number;
}

const TutorHomeScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { user } = useAuth();
  
  const [profile, setProfile] = useState<any>(null);
  const [todaySlots, setTodaySlots] = useState<AvailabilitySlot[]>([]);
  const [todayBookings, setTodayBookings] = useState<Booking[]>([]);
  const [upcomingBookings, setUpcomingBookings] = useState<Booking[]>([]);
  const [pendingBookings, setPendingBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [totalSlots, setTotalSlots] = useState(0);
  
  const [stats, setStats] = useState({
    todaySessions: 0,
    totalEarnings: 0,
    completedSessions: 0,
    pendingBookings: 0,
    availableSlots: 0,
  });

  const today = new Date();
  const currentDate = today.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const getGreeting = () => {
    const hour = today.getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    try {
      const todayStr = today.toISOString().split('T')[0];
      
      const [profileRes, slotsRes, bookingsRes] = await Promise.all([
        api.getTutorProfile().catch(() => ({ data: null })),
        api.getAvailabilitySlots().catch(() => ({ data: [] })),
        api.getTutorBookings(0, 50).catch(() => ({ data: [] })),
      ]);
      
      setProfile(profileRes.data);
      
      // Process availability slots
      const allSlots = slotsRes.data || [];
      setTotalSlots(allSlots.length);
      
      const todaysSlots = allSlots.filter((s: AvailabilitySlot) => s.date === todayStr);
      setTodaySlots(todaysSlots);
      
      // Process bookings
      const allBookings = Array.isArray(bookingsRes.data) 
        ? bookingsRes.data 
        : (bookingsRes as any).content || [];
      
      const todaysBookings = allBookings.filter(
        (b: Booking) => b.sessionDate === todayStr
      );
      setTodayBookings(todaysBookings);
      
      const upcoming = allBookings.filter(
        (b: Booking) => 
          (b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'PENDING') && 
          b.sessionDate >= todayStr
      ).slice(0, 5);
      setUpcomingBookings(upcoming);
      
      const pending = allBookings.filter((b: Booking) => b.bookingStatus === 'PENDING');
      setPendingBookings(pending);
      
      setStats({
        todaySessions: todaysBookings.length,
        totalEarnings: profileRes.data?.totalEarnings || 0,
        completedSessions: profileRes.data?.totalCompletedSessions || 0,
        pendingBookings: pending.length,
        availableSlots: allSlots.filter((s: AvailabilitySlot) => !s.isBooked).length,
      });
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await loadData();
    setIsRefreshing(false);
  };

  const formatTime = (time: string) => {
    if (!time) return '';
    const [hours, minutes] = time.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    return `${displayHours}:${minutes?.toString().padStart(2, '0') || '00'} ${period}`;
  };

  const formatDateShort = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366F1" />
        <Text style={styles.loadingText}>Loading dashboard...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
      <ScrollView
        refreshControl={
          <RefreshControl 
            refreshing={isRefreshing} 
            onRefresh={onRefresh}
            tintColor="#6366F1"
            colors={['#6366F1']}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoText}>E</Text>
            </View>
            <View>
              <Text style={styles.brandName}>EnglishYaari</Text>
              <Text style={styles.roleText}>Tutor Dashboard</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.earningsButton}>
              <Text style={styles.earningsIcon}>💰</Text>
              <Text style={styles.earningsText}>₹{stats.totalEarnings.toLocaleString()}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.notificationBtn}
              onPress={() => navigation.navigate('Notifications')}
            >
              <Text style={styles.notifIcon}>🔔</Text>
              {stats.pendingBookings > 0 && (
                <View style={styles.notifBadge}>
                  <Text style={styles.notifBadgeText}>{stats.pendingBookings}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Welcome Card */}
        <View style={styles.welcomeCard}>
          <View>
            <Text style={styles.greeting}>{getGreeting()},</Text>
            <Text style={styles.userName}>{user?.fullName?.split(' ')[0] || 'Tutor'} 👋</Text>
            <Text style={styles.dateText}>{currentDate}</Text>
          </View>
          <View style={styles.welcomeIllustration}>
            <Text style={styles.welcomeEmoji}>👨‍🏫</Text>
          </View>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsContainer}>
          <View style={styles.statsRow}>
            <View style={[styles.statCard, styles.statCardPurple]}>
              <View style={styles.statIconBg}>
                <Text style={styles.statIcon}>📅</Text>
              </View>
              <Text style={styles.statNumber}>{stats.todaySessions}</Text>
              <Text style={styles.statLabel}>Today's Sessions</Text>
            </View>
            <View style={[styles.statCard, styles.statCardGreen]}>
              <View style={styles.statIconBg}>
                <Text style={styles.statIcon}>✅</Text>
              </View>
              <Text style={styles.statNumber}>{stats.completedSessions}</Text>
              <Text style={styles.statLabel}>Completed</Text>
            </View>
          </View>
          <View style={styles.statsRow}>
            <View style={[styles.statCard, styles.statCardOrange]}>
              <View style={styles.statIconBg}>
                <Text style={styles.statIcon}>⏳</Text>
              </View>
              <Text style={styles.statNumber}>{stats.pendingBookings}</Text>
              <Text style={styles.statLabel}>Pending Requests</Text>
            </View>
            <View style={[styles.statCard, styles.statCardBlue]}>
              <View style={styles.statIconBg}>
                <Text style={styles.statIcon}>📆</Text>
              </View>
              <Text style={styles.statNumber}>{stats.availableSlots}</Text>
              <Text style={styles.statLabel}>Available Slots</Text>
            </View>
          </View>
        </View>

        {/* Availability CTA */}
        <TouchableOpacity 
          style={styles.availabilityCta}
          onPress={() => navigation.navigate('Availability')}
        >
          <View style={styles.ctaLeft}>
            <View style={styles.ctaIconBox}>
              <Text style={styles.ctaMainIcon}>📅</Text>
            </View>
            <View style={styles.ctaTextBox}>
              <Text style={styles.ctaTitle}>Manage Availability</Text>
              <Text style={styles.ctaSubtitle}>
                {totalSlots > 0 
                  ? `${totalSlots} slots created • ${stats.availableSlots} available`
                  : 'Set your time slots for students to book'
                }
              </Text>
            </View>
          </View>
          <View style={styles.ctaArrow}>
            <Text style={styles.ctaArrowText}>→</Text>
          </View>
        </TouchableOpacity>

        {/* Today's Slots Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>📋 Today's Schedule</Text>
            <Text style={styles.sectionCount}>{todaySlots.length + todayBookings.length} items</Text>
          </View>

          {todaySlots.length === 0 && todayBookings.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>📭</Text>
              <Text style={styles.emptyTitle}>No schedule for today</Text>
              <Text style={styles.emptySubtitle}>Set your availability to start getting bookings!</Text>
              <TouchableOpacity 
                style={styles.emptyButton}
                onPress={() => navigation.navigate('Availability')}
              >
                <Text style={styles.emptyButtonText}>Set Availability</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View>
              {/* Show availability slots */}
              {todaySlots.map((slot, index) => (
                <View 
                  key={slot.id || index} 
                  style={[
                    styles.scheduleItem,
                    slot.isBooked ? styles.scheduleBooked : styles.scheduleAvailable
                  ]}
                >
                  <View style={styles.scheduleTime}>
                    <Text style={styles.scheduleTimeText}>{formatTime(slot.startTime)}</Text>
                    <Text style={styles.scheduleTimeSeparator}>to</Text>
                    <Text style={styles.scheduleTimeText}>{formatTime(slot.endTime)}</Text>
                  </View>
                  <View style={styles.scheduleDetails}>
                    <Text style={styles.scheduleStatus}>
                      {slot.isBooked ? '🔒 Booked' : '✓ Available'}
                    </Text>
                  </View>
                  <View style={[
                    styles.statusDot,
                    slot.isBooked ? styles.statusDotBooked : styles.statusDotAvailable
                  ]} />
                </View>
              ))}
              
              {/* Show bookings */}
              {todayBookings.map((booking, index) => (
                <View key={booking.id || index} style={styles.bookingItem}>
                  <View style={styles.bookingAvatar}>
                    <Text style={styles.avatarText}>
                      {booking.studentName?.[0]?.toUpperCase() || 'S'}
                    </Text>
                  </View>
                  <View style={styles.bookingDetails}>
                    <Text style={styles.bookingName}>{booking.studentName || 'Student'}</Text>
                    <Text style={styles.bookingTime}>
                      {formatTime(booking.sessionStartTime)} - {formatTime(booking.sessionEndTime)}
                    </Text>
                  </View>
                  <View style={styles.bookingAction}>
                    {booking.bookingStatus === 'PENDING' ? (
                      <View style={styles.pendingBadge}>
                        <Text style={styles.pendingText}>Pending</Text>
                      </View>
                    ) : (
                      <TouchableOpacity style={styles.joinBtn}>
                        <Text style={styles.joinText}>Join</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚡ Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity 
              style={styles.actionItem}
              onPress={() => navigation.navigate('Availability')}
            >
              <View style={[styles.actionIcon, { backgroundColor: '#EEF2FF' }]}>
                <Text style={styles.actionEmoji}>📅</Text>
              </View>
              <Text style={styles.actionLabel}>Availability</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.actionItem}
              onPress={() => navigation.navigate('TutorTabs', { screen: 'Bookings' } as any)}
            >
              <View style={[styles.actionIcon, { backgroundColor: '#FEF3C7' }]}>
                <Text style={styles.actionEmoji}>📚</Text>
              </View>
              <Text style={styles.actionLabel}>Sessions</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.actionItem}
              onPress={() => navigation.navigate('TutorTabs', { screen: 'Profile' } as any)}
            >
              <View style={[styles.actionIcon, { backgroundColor: '#FCE7F3' }]}>
                <Text style={styles.actionEmoji}>👤</Text>
              </View>
              <Text style={styles.actionLabel}>Profile</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionItem}>
              <View style={[styles.actionIcon, { backgroundColor: '#D1FAE5' }]}>
                <Text style={styles.actionEmoji}>💰</Text>
              </View>
              <Text style={styles.actionLabel}>Earnings</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Pending Requests */}
        {pendingBookings.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>🔔 Pending Requests</Text>
              <View style={styles.pendingCount}>
                <Text style={styles.pendingCountText}>{pendingBookings.length}</Text>
              </View>
            </View>
            {pendingBookings.slice(0, 3).map((booking, index) => (
              <View key={booking.id || index} style={styles.pendingItem}>
                <View style={styles.pendingAvatar}>
                  <Text style={styles.pendingAvatarText}>
                    {booking.studentName?.[0]?.toUpperCase() || 'S'}
                  </Text>
                </View>
                <View style={styles.pendingDetails}>
                  <Text style={styles.pendingName}>{booking.studentName || 'Student'}</Text>
                  <Text style={styles.pendingInfo}>
                    {formatDateShort(booking.sessionDate)} • {formatTime(booking.sessionStartTime)}
                  </Text>
                </View>
                <View style={styles.pendingActions}>
                  <TouchableOpacity style={styles.acceptBtn}>
                    <Text style={styles.acceptText}>Accept</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Upcoming Sessions */}
        {upcomingBookings.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>📆 Upcoming Sessions</Text>
            {upcomingBookings.map((booking, index) => (
              <View key={booking.id || index} style={styles.upcomingItem}>
                <View style={styles.upcomingDateBox}>
                  <Text style={styles.upcomingDay}>
                    {new Date(booking.sessionDate).getDate()}
                  </Text>
                  <Text style={styles.upcomingMonth}>
                    {new Date(booking.sessionDate).toLocaleDateString('en-IN', { month: 'short' })}
                  </Text>
                </View>
                <View style={styles.upcomingDetails}>
                  <Text style={styles.upcomingName}>{booking.studentName || 'Student'}</Text>
                  <Text style={styles.upcomingTime}>
                    {formatTime(booking.sessionStartTime)} - {formatTime(booking.sessionEndTime)}
                  </Text>
                </View>
                <Text style={styles.upcomingAmount}>₹{booking.totalAmount || 0}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#94A3B8',
    marginTop: 12,
    fontSize: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#6366F1',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  logoText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
  },
  brandName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  roleText: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  earningsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  earningsIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  earningsText: {
    color: '#10B981',
    fontWeight: '700',
    fontSize: 14,
  },
  notificationBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  notifIcon: {
    fontSize: 20,
  },
  notifBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#EF4444',
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notifBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  welcomeCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 8,
    padding: 20,
    backgroundColor: '#1E293B',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  greeting: {
    color: '#94A3B8',
    fontSize: 16,
  },
  userName: {
    color: '#fff',
    fontSize: 26,
    fontWeight: 'bold',
    marginTop: 4,
  },
  dateText: {
    color: '#64748B',
    fontSize: 14,
    marginTop: 8,
  },
  welcomeIllustration: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#334155',
    justifyContent: 'center',
    alignItems: 'center',
  },
  welcomeEmoji: {
    fontSize: 36,
  },
  statsContainer: {
    paddingHorizontal: 16,
    marginTop: 20,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 16,
  },
  statCardPurple: {
    backgroundColor: '#6366F1',
  },
  statCardGreen: {
    backgroundColor: '#10B981',
  },
  statCardOrange: {
    backgroundColor: '#F59E0B',
  },
  statCardBlue: {
    backgroundColor: '#3B82F6',
  },
  statIconBg: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  statIcon: {
    fontSize: 18,
  },
  statNumber: {
    color: '#fff',
    fontSize: 28,
    fontWeight: 'bold',
  },
  statLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    marginTop: 4,
  },
  availabilityCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginTop: 20,
    padding: 16,
    backgroundColor: '#1E293B',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  ctaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  ctaIconBox: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#6366F1',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  ctaMainIcon: {
    fontSize: 26,
  },
  ctaTextBox: {
    flex: 1,
  },
  ctaTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  ctaSubtitle: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 4,
  },
  ctaArrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#334155',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ctaArrowText: {
    color: '#fff',
    fontSize: 18,
  },
  section: {
    backgroundColor: '#fff',
    marginTop: 20,
    marginHorizontal: 16,
    borderRadius: 20,
    padding: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  sectionCount: {
    color: '#6B7280',
    fontSize: 13,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#374151',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
    textAlign: 'center',
  },
  emptyButton: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    marginTop: 16,
  },
  emptyButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  scheduleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    borderLeftWidth: 4,
  },
  scheduleAvailable: {
    backgroundColor: '#F0FDF4',
    borderLeftColor: '#10B981',
  },
  scheduleBooked: {
    backgroundColor: '#FEF3C7',
    borderLeftColor: '#F59E0B',
  },
  scheduleTime: {
    marginRight: 16,
  },
  scheduleTimeText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  scheduleTimeSeparator: {
    fontSize: 11,
    color: '#9CA3AF',
    marginVertical: 2,
  },
  scheduleDetails: {
    flex: 1,
  },
  scheduleStatus: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statusDotAvailable: {
    backgroundColor: '#10B981',
  },
  statusDotBooked: {
    backgroundColor: '#F59E0B',
  },
  bookingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 10,
  },
  bookingAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#6366F1',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  bookingDetails: {
    flex: 1,
  },
  bookingName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
  },
  bookingTime: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  bookingAction: {},
  pendingBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  pendingText: {
    color: '#92400E',
    fontSize: 12,
    fontWeight: '600',
  },
  joinBtn: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 15,
  },
  joinText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
    gap: 12,
  },
  actionItem: {
    width: (width - 76) / 4,
    alignItems: 'center',
  },
  actionIcon: {
    width: 54,
    height: 54,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionEmoji: {
    fontSize: 24,
  },
  actionLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#4B5563',
    textAlign: 'center',
  },
  pendingCount: {
    backgroundColor: '#EF4444',
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pendingCountText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  pendingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  pendingAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F59E0B',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  pendingAvatarText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  pendingDetails: {
    flex: 1,
  },
  pendingName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  pendingInfo: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  pendingActions: {
    flexDirection: 'row',
    gap: 8,
  },
  acceptBtn: {
    backgroundColor: '#10B981',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 15,
  },
  acceptText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  upcomingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 10,
  },
  upcomingDateBox: {
    width: 50,
    height: 50,
    backgroundColor: '#6366F1',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  upcomingDay: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  upcomingMonth: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
    textTransform: 'uppercase',
  },
  upcomingDetails: {
    flex: 1,
  },
  upcomingName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
  },
  upcomingTime: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  upcomingAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#10B981',
  },
});

export default TutorHomeScreen;
