import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Dimensions,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import api from '../../services/api';
import { Booking } from '../../types';

const { width } = Dimensions.get('window');

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const TutorBookingsScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');

  useFocusEffect(
    useCallback(() => {
      loadBookings();
    }, [])
  );

  const loadBookings = async () => {
    try {
      const response = await api.getTutorBookings(0, 50);
      setBookings(response.data || []);
    } catch (error) {
      console.error('Error loading bookings:', error);
    }
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await loadBookings();
    setIsRefreshing(false);
  };

  const handleAcceptBooking = async (bookingId: string) => {
    try {
      await api.acceptBooking(bookingId);
      loadBookings();
      Alert.alert('Success! 🎉', 'Booking accepted successfully');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to accept booking');
    }
  };

  const handleRejectBooking = (bookingId: string) => {
    Alert.alert(
      'Reject Booking',
      'Are you sure you want to reject this booking?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.cancelBooking(bookingId, 'Tutor rejected');
              loadBookings();
            } catch (error: any) {
              Alert.alert('Error', error.message);
            }
          },
        },
      ]
    );
  };

  const pendingBookings = bookings.filter((b) => b.bookingStatus === 'PENDING');
  const upcomingBookings = bookings.filter(
    (b) =>
      (b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'PENDING') &&
      (b.sessionStatus === 'UPCOMING' || b.sessionStatus === 'IN_PROGRESS')
  );
  const pastBookings = bookings.filter(
    (b) =>
      b.sessionStatus === 'COMPLETED' ||
      b.sessionStatus === 'CANCELLED' ||
      b.sessionStatus === 'MISSED'
  );

  const getDisplayBookings = () => {
    switch (activeTab) {
      case 'upcoming':
        return upcomingBookings;
      case 'past':
        return pastBookings;
    }
  };

  const formatTime = (time: string) => {
    if (!time) return '';
    const [hours, minutes] = time.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`;
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return 'Tomorrow';
    }
    return date.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  };

  const getStatusBadge = (booking: Booking) => {
    if (booking.bookingStatus === 'PENDING') {
      return { label: 'Pending', color: '#F59E0B', bgColor: '#FEF3C7' };
    }
    if (booking.bookingStatus === 'CONFIRMED') {
      return { label: 'Confirmed', color: '#10B981', bgColor: '#D1FAE5' };
    }
    if (booking.sessionStatus === 'COMPLETED') {
      return { label: 'Completed', color: '#6366F1', bgColor: '#EEF2FF' };
    }
    if (booking.sessionStatus === 'CANCELLED') {
      return { label: 'Cancelled', color: '#EF4444', bgColor: '#FEE2E2' };
    }
    return { label: 'Unknown', color: '#6B7280', bgColor: '#F3F4F6' };
  };

  const renderBooking = ({ item, index }: { item: Booking; index: number }) => {
    const status = getStatusBadge(item);
    const isPending = item.bookingStatus === 'PENDING';
    const canJoin = item.bookingStatus === 'CONFIRMED';

    return (
      <View style={styles.bookingCard}>
        {/* Date Header */}
        <View style={styles.dateHeader}>
          <View style={styles.dateContainer}>
            <Text style={styles.dateEmoji}>📅</Text>
            <Text style={styles.dateText}>{formatDate(item.sessionDate)}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: status.bgColor }]}>
            <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
          </View>
        </View>

        {/* Session Card */}
        <View style={styles.sessionCard}>
          <View style={styles.sessionRow}>
            <View style={styles.studentSection}>
              <View style={styles.studentAvatar}>
                <Text style={styles.avatarText}>
                  {item.studentName?.charAt(0).toUpperCase() || 'S'}
                </Text>
              </View>
              <View style={styles.studentInfo}>
                <Text style={styles.studentName}>{item.studentName || 'Student'}</Text>
                <Text style={styles.sessionTime}>
                  🕐 {formatTime(item.sessionStartTime)} - {formatTime(item.sessionEndTime)}
                </Text>
              </View>
            </View>
            <View style={styles.earningsSection}>
              <Text style={styles.earningsLabel}>Earnings</Text>
              <Text style={styles.earningsAmount}>
                ₹{Math.round((item.finalAmount || 0) * 0.8)}
              </Text>
            </View>
          </View>

          {/* Duration Badge */}
          <View style={styles.durationRow}>
            <View style={styles.durationBadge}>
              <Text style={styles.durationText}>⏱️ {item.sessionDurationMinutes || 60} mins</Text>
            </View>
          </View>

          {/* Action Buttons */}
          {isPending && activeTab === 'upcoming' && (
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={styles.rejectButton}
                onPress={() => handleRejectBooking(item.id)}
              >
                <Text style={styles.rejectButtonText}>✕ Reject</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.acceptButton}
                onPress={() => handleAcceptBooking(item.id)}
              >
                <Text style={styles.acceptButtonText}>✓ Accept</Text>
              </TouchableOpacity>
            </View>
          )}

          {canJoin && (
            <TouchableOpacity
              style={styles.joinButton}
              onPress={() =>
                navigation.navigate('VideoCall', {
                  bookingId: item.id,
                  studentName: item.studentName,
                })
              }
            >
              <Text style={styles.joinButtonText}>🎥 Join Session</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Sessions</Text>
        <Text style={styles.headerSubtitle}>
          {upcomingBookings.length} upcoming • {pendingBookings.length} pending
        </Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'upcoming' && styles.tabActive]}
          onPress={() => setActiveTab('upcoming')}
        >
          <Text style={[styles.tabText, activeTab === 'upcoming' && styles.tabTextActive]}>
            Upcoming
          </Text>
          {upcomingBookings.length > 0 && (
            <View style={[styles.tabBadge, activeTab === 'upcoming' && styles.tabBadgeActive]}>
              <Text style={[styles.tabBadgeText, activeTab === 'upcoming' && styles.tabBadgeTextActive]}>
                {upcomingBookings.length}
              </Text>
            </View>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'past' && styles.tabActive]}
          onPress={() => setActiveTab('past')}
        >
          <Text style={[styles.tabText, activeTab === 'past' && styles.tabTextActive]}>
            Past
          </Text>
          {pastBookings.length > 0 && (
            <View style={[styles.tabBadge, activeTab === 'past' && styles.tabBadgeActive]}>
              <Text style={[styles.tabBadgeText, activeTab === 'past' && styles.tabBadgeTextActive]}>
                {pastBookings.length}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <FlatList
        data={getDisplayBookings()}
        renderItem={renderBooking}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl 
            refreshing={isRefreshing} 
            onRefresh={onRefresh}
            tintColor="#6366F1"
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>
              {activeTab === 'upcoming' ? '📅' : '📋'}
            </Text>
            <Text style={styles.emptyTitle}>
              No {activeTab} sessions
            </Text>
            <Text style={styles.emptySubtext}>
              {activeTab === 'upcoming' 
                ? 'Set your availability to get more bookings!'
                : 'Your completed sessions will appear here'
              }
            </Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  header: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#1E293B',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#334155',
    gap: 8,
  },
  tabActive: {
    backgroundColor: '#6366F1',
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#94A3B8',
  },
  tabTextActive: {
    color: '#fff',
  },
  tabBadge: {
    backgroundColor: '#475569',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  tabBadgeActive: {
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  tabBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
  },
  tabBadgeTextActive: {
    color: '#fff',
  },
  listContent: {
    padding: 16,
    paddingBottom: 100,
  },
  bookingCard: {
    marginBottom: 16,
  },
  dateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateEmoji: {
    fontSize: 16,
    marginRight: 6,
  },
  dateText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  sessionCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sessionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  studentSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  studentAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#6366F1',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  studentInfo: {
    flex: 1,
  },
  studentName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  sessionTime: {
    fontSize: 13,
    color: '#6B7280',
  },
  earningsSection: {
    alignItems: 'flex-end',
  },
  earningsLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  earningsAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10B981',
  },
  durationRow: {
    marginTop: 12,
  },
  durationBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  durationText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  rejectButton: {
    flex: 1,
    backgroundColor: '#FEE2E2',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  rejectButtonText: {
    color: '#DC2626',
    fontSize: 14,
    fontWeight: '600',
  },
  acceptButton: {
    flex: 1,
    backgroundColor: '#10B981',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  acceptButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  joinButton: {
    backgroundColor: '#6366F1',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  joinButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    paddingHorizontal: 40,
  },
});

export default TutorBookingsScreen;
