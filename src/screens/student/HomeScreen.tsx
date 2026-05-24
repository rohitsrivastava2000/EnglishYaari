import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { COLORS, SIZES, SHADOWS } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { TutorListItem, Booking } from '../../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const HomeScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { user } = useAuth();
  
  const [featuredTutors, setFeaturedTutors] = useState<TutorListItem[]>([]);
  const [upcomingBookings, setUpcomingBookings] = useState<Booking[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [tutorsResponse, bookingsResponse, notifResponse] = await Promise.all([
        api.getFeaturedTutors(),
        api.getUpcomingBookings(),
        api.getUnreadCount(),
      ]);
      
      setFeaturedTutors(tutorsResponse.data || []);
      setUpcomingBookings(bookingsResponse.data || []);
      setUnreadCount(notifResponse.data?.count || 0);
    } catch (error) {
      console.error('Error loading home data:', error);
    }
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await loadData();
    setIsRefreshing(false);
  };

  const renderTutorCard = ({ item }: { item: TutorListItem }) => (
    <TouchableOpacity
      style={styles.tutorCard}
      onPress={() => navigation.navigate('TutorDetail', { tutorId: item.tutorId })}
    >
      <View style={styles.tutorAvatar}>
        {item.profileImageUrl ? (
          <Image source={{ uri: item.profileImageUrl }} style={styles.tutorImage} />
        ) : (
          <Text style={styles.tutorAvatarText}>
            {item.fullName.charAt(0).toUpperCase()}
          </Text>
        )}
        {item.isFeatured && <Text style={styles.featuredBadge}>⭐</Text>}
      </View>
      <Text style={styles.tutorName} numberOfLines={1}>
        {item.fullName}
      </Text>
      <View style={styles.tutorRating}>
        <Text style={styles.starIcon}>⭐</Text>
        <Text style={styles.ratingText}>{item.averageRating.toFixed(1)}</Text>
      </View>
      <Text style={styles.tutorPrice}>₹{item.hourlyRate}/hr</Text>
    </TouchableOpacity>
  );

  const renderUpcomingBooking = ({ item }: { item: Booking }) => (
    <TouchableOpacity
      style={styles.bookingCard}
      onPress={() =>
        item.meetingLink &&
        navigation.navigate('Session', {
          bookingId: item.id,
          meetingLink: item.meetingLink,
        })
      }
    >
      <View style={styles.bookingHeader}>
        <View style={styles.bookingTutor}>
          <View style={styles.bookingAvatar}>
            <Text style={styles.bookingAvatarText}>
              {item.tutorName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View>
            <Text style={styles.bookingTutorName}>{item.tutorName}</Text>
            <Text style={styles.bookingDate}>
              {new Date(item.sessionDate).toLocaleDateString('en-IN', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              })}
            </Text>
          </View>
        </View>
        <View style={styles.bookingTime}>
          <Text style={styles.bookingTimeText}>{item.sessionStartTime}</Text>
          <Text
            style={[
              styles.bookingStatus,
              item.bookingStatus === 'CONFIRMED' && styles.statusConfirmed,
              item.bookingStatus === 'PENDING' && styles.statusPending,
            ]}
          >
            {item.bookingStatus}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hello,</Text>
            <Text style={styles.userName}>{user?.fullName || 'Student'} 👋</Text>
          </View>
          <TouchableOpacity
            style={styles.notificationButton}
            onPress={() => navigation.navigate('Notifications')}
          >
            <Text style={styles.notificationIcon}>🔔</Text>
            {unreadCount > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>{unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={styles.quickActionCard}
            onPress={() => navigation.navigate('StudentTabs', { screen: 'Tutors' } as any)}
          >
            <Text style={styles.quickActionIcon}>🔍</Text>
            <Text style={styles.quickActionText}>Find Tutors</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickActionCard}
            onPress={() => navigation.navigate('StudentTabs', { screen: 'Bookings' } as any)}
          >
            <Text style={styles.quickActionIcon}>📅</Text>
            <Text style={styles.quickActionText}>My Bookings</Text>
          </TouchableOpacity>
        </View>

        {/* Upcoming Sessions */}
        {upcomingBookings.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Upcoming Sessions</Text>
            <FlatList
              data={upcomingBookings}
              renderItem={renderUpcomingBooking}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
            />
          </View>
        )}

        {/* Featured Tutors */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Featured Tutors</Text>
            <TouchableOpacity onPress={() => navigation.navigate('StudentTabs', { screen: 'Tutors' } as any)}>
              <Text style={styles.seeAllText}>See All →</Text>
            </TouchableOpacity>
          </View>
          <FlatList
            data={featuredTutors}
            renderItem={renderTutorCard}
            keyExtractor={(item) => item.tutorId}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tutorList}
          />
        </View>

        {/* Promotional Banner */}
        <View style={styles.promoBanner}>
          <Text style={styles.promoText}>🎉 Get 50% OFF on your first session!</Text>
          <Text style={styles.promoSubtext}>Use code: FIRST50</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.backgroundSecondary,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SIZES.spacing.xl,
    backgroundColor: COLORS.background,
  },
  greeting: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
  },
  userName: {
    fontSize: SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  notificationButton: {
    position: 'relative',
    padding: 8,
  },
  notificationIcon: {
    fontSize: 24,
  },
  notificationBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: COLORS.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationBadgeText: {
    color: COLORS.textWhite,
    fontSize: 12,
    fontWeight: 'bold',
  },
  quickActions: {
    flexDirection: 'row',
    padding: SIZES.spacing.base,
    gap: 12,
  },
  quickActionCard: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: SIZES.radius.md,
    padding: SIZES.spacing.lg,
    alignItems: 'center',
    ...SHADOWS.md,
  },
  quickActionIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  quickActionText: {
    fontSize: SIZES.md,
    fontWeight: '500',
    color: COLORS.text,
  },
  section: {
    padding: SIZES.spacing.base,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 12,
  },
  seeAllText: {
    fontSize: SIZES.md,
    color: COLORS.primary,
    fontWeight: '500',
  },
  tutorList: {
    paddingRight: SIZES.spacing.base,
  },
  tutorCard: {
    width: 140,
    backgroundColor: COLORS.background,
    borderRadius: SIZES.radius.md,
    padding: SIZES.spacing.md,
    marginRight: 12,
    alignItems: 'center',
    ...SHADOWS.md,
  },
  tutorAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  tutorImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  tutorAvatarText: {
    fontSize: SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  featuredBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    fontSize: 16,
  },
  tutorName: {
    fontSize: SIZES.md,
    fontWeight: '500',
    color: COLORS.text,
    textAlign: 'center',
  },
  tutorRating: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  starIcon: {
    fontSize: 14,
    marginRight: 4,
  },
  ratingText: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
  },
  tutorPrice: {
    fontSize: SIZES.md,
    fontWeight: '600',
    color: COLORS.primary,
    marginTop: 4,
  },
  bookingCard: {
    backgroundColor: COLORS.background,
    borderRadius: SIZES.radius.md,
    padding: SIZES.spacing.base,
    marginBottom: 8,
    ...SHADOWS.sm,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bookingTutor: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bookingAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  bookingAvatarText: {
    fontSize: SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  bookingTutorName: {
    fontSize: SIZES.base,
    fontWeight: '600',
    color: COLORS.text,
  },
  bookingDate: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  bookingTime: {
    alignItems: 'flex-end',
  },
  bookingTimeText: {
    fontSize: SIZES.base,
    fontWeight: '600',
    color: COLORS.text,
  },
  bookingStatus: {
    fontSize: SIZES.xs,
    fontWeight: '500',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 4,
    overflow: 'hidden',
  },
  statusConfirmed: {
    backgroundColor: COLORS.successLight,
    color: COLORS.success,
  },
  statusPending: {
    backgroundColor: COLORS.warningLight,
    color: COLORS.warning,
  },
  promoBanner: {
    margin: SIZES.spacing.base,
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radius.md,
    padding: SIZES.spacing.xl,
    alignItems: 'center',
  },
  promoText: {
    fontSize: SIZES.lg,
    fontWeight: '600',
    color: COLORS.textWhite,
  },
  promoSubtext: {
    fontSize: SIZES.md,
    color: COLORS.textWhite,
    opacity: 0.9,
    marginTop: 4,
  },
});

export default HomeScreen;
