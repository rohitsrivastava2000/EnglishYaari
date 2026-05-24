import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { COLORS, SIZES, SHADOWS } from '../../constants/theme';
import api from '../../services/api';
import { Booking } from '../../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const BookingsScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');

  useEffect(() => {
    loadBookings();
  }, []);

  const loadBookings = async () => {
    try {
      const response = await api.getStudentBookings(0, 50);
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

  const handleCancelBooking = (bookingId: string) => {
    Alert.alert(
      'Cancel Booking',
      'Are you sure you want to cancel this booking?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.cancelBooking(bookingId, 'Student requested cancellation');
              loadBookings();
              Alert.alert('Success', 'Booking cancelled successfully');
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to cancel booking');
            }
          },
        },
      ]
    );
  };

  const upcomingBookings = bookings.filter(
    (b) =>
      b.sessionStatus === 'UPCOMING' ||
      b.sessionStatus === 'IN_PROGRESS'
  );

  const pastBookings = bookings.filter(
    (b) =>
      b.sessionStatus === 'COMPLETED' ||
      b.sessionStatus === 'CANCELLED' ||
      b.sessionStatus === 'MISSED'
  );

  const displayBookings = activeTab === 'upcoming' ? upcomingBookings : pastBookings;

  const renderBooking = ({ item }: { item: Booking }) => (
    <View style={styles.bookingCard}>
      <View style={styles.bookingHeader}>
        <View style={styles.tutorInfo}>
          <View style={styles.tutorAvatar}>
            <Text style={styles.tutorAvatarText}>
              {item.tutorName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View>
            <Text style={styles.tutorName}>{item.tutorName}</Text>
            <Text style={styles.sessionDate}>
              {new Date(item.sessionDate).toLocaleDateString('en-IN', {
                weekday: 'long',
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.statusBadge,
            item.bookingStatus === 'CONFIRMED' && styles.statusConfirmed,
            item.bookingStatus === 'PENDING' && styles.statusPending,
            item.bookingStatus === 'CANCELLED' && styles.statusCancelled,
          ]}
        >
          <Text style={styles.statusText}>{item.bookingStatus}</Text>
        </View>
      </View>

      <View style={styles.bookingDetails}>
        <View style={styles.detailRow}>
          <Text style={styles.detailIcon}>⏰</Text>
          <Text style={styles.detailText}>
            {item.sessionStartTime} - {item.sessionEndTime} ({item.sessionDurationMinutes} mins)
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailIcon}>💰</Text>
          <Text style={styles.detailText}>₹{item.finalAmount}</Text>
        </View>
      </View>

      {activeTab === 'upcoming' && item.bookingStatus !== 'CANCELLED' && (
        <View style={styles.bookingActions}>
          {item.bookingStatus === 'CONFIRMED' && (
            <TouchableOpacity
              style={styles.joinButton}
              onPress={() =>
                navigation.navigate('VideoCall', {
                  bookingId: item.id,
                  tutorName: item.tutorName,
                })
              }
            >
              <Text style={styles.joinButtonText}>Join Session</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => handleCancelBooking(item.id)}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}

      {activeTab === 'past' && item.sessionStatus === 'COMPLETED' && (
        <TouchableOpacity style={styles.reviewButton}>
          <Text style={styles.reviewButtonText}>Write Review</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'upcoming' && styles.tabActive]}
          onPress={() => setActiveTab('upcoming')}
        >
          <Text
            style={[styles.tabText, activeTab === 'upcoming' && styles.tabTextActive]}
          >
            Upcoming ({upcomingBookings.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'past' && styles.tabActive]}
          onPress={() => setActiveTab('past')}
        >
          <Text
            style={[styles.tabText, activeTab === 'past' && styles.tabTextActive]}
          >
            Past ({pastBookings.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Booking List */}
      <FlatList
        data={displayBookings}
        renderItem={renderBooking}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📅</Text>
            <Text style={styles.emptyText}>No {activeTab} bookings</Text>
            {activeTab === 'upcoming' && (
              <TouchableOpacity
                style={styles.findTutorButton}
                onPress={() => navigation.navigate('StudentTabs' as any, { screen: 'Tutors' })}
              >
                <Text style={styles.findTutorButtonText}>Find a Tutor</Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.backgroundSecondary,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    padding: SIZES.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: SIZES.radius.md,
  },
  tabActive: {
    backgroundColor: COLORS.primaryLight,
  },
  tabText: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  tabTextActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  listContent: {
    padding: SIZES.spacing.base,
  },
  bookingCard: {
    backgroundColor: COLORS.background,
    borderRadius: SIZES.radius.md,
    padding: SIZES.spacing.base,
    marginBottom: 12,
    ...SHADOWS.md,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  tutorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tutorAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  tutorAvatarText: {
    fontSize: SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  tutorName: {
    fontSize: SIZES.base,
    fontWeight: '600',
    color: COLORS.text,
  },
  sessionDate: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: SIZES.radius.sm,
  },
  statusConfirmed: {
    backgroundColor: COLORS.successLight,
  },
  statusPending: {
    backgroundColor: COLORS.warningLight,
  },
  statusCancelled: {
    backgroundColor: COLORS.errorLight,
  },
  statusText: {
    fontSize: SIZES.xs,
    fontWeight: '600',
    color: COLORS.text,
  },
  bookingDetails: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  detailText: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
  },
  bookingActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  joinButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: SIZES.radius.md,
    alignItems: 'center',
  },
  joinButtonText: {
    color: COLORS.textWhite,
    fontSize: SIZES.md,
    fontWeight: '600',
  },
  cancelButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: SIZES.radius.md,
    borderWidth: 1,
    borderColor: COLORS.error,
  },
  cancelButtonText: {
    color: COLORS.error,
    fontSize: SIZES.md,
    fontWeight: '500',
  },
  reviewButton: {
    marginTop: 16,
    backgroundColor: COLORS.backgroundSecondary,
    paddingVertical: 12,
    borderRadius: SIZES.radius.md,
    alignItems: 'center',
  },
  reviewButtonText: {
    color: COLORS.primary,
    fontSize: SIZES.md,
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: SIZES.lg,
    color: COLORS.textSecondary,
    marginBottom: 16,
  },
  findTutorButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: SIZES.radius.md,
  },
  findTutorButtonText: {
    color: COLORS.textWhite,
    fontSize: SIZES.md,
    fontWeight: '600',
  },
});

export default BookingsScreen;
