import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { COLORS, SIZES, SHADOWS } from '../../constants/theme';
import api from '../../services/api';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Booking'>;
type BookingRouteProp = RouteProp<RootStackParamList, 'Booking'>;

interface AvailabilitySlot {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  isBooked: boolean;
  dayOfWeek: string;
}

const BookingScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<BookingRouteProp>();
  const { tutorId, tutorName, hourlyRate } = route.params;

  const [availabilitySlots, setAvailabilitySlots] = useState<AvailabilitySlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<AvailabilitySlot | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isBooking, setIsBooking] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    loadAvailability();
  }, []);

  const loadAvailability = async () => {
    try {
      const response = await api.getTutorAvailability(tutorId);
      const slots = (response.data || []).filter((slot: AvailabilitySlot) => !slot.isBooked);
      setAvailabilitySlots(slots);
    } catch (error) {
      console.error('Error loading availability:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await loadAvailability();
    setIsRefreshing(false);
  };

  // Group slots by date
  const groupedSlots = availabilitySlots.reduce((acc, slot) => {
    if (!acc[slot.date]) {
      acc[slot.date] = [];
    }
    acc[slot.date].push(slot);
    return acc;
  }, {} as { [key: string]: AvailabilitySlot[] });

  const sortedDates = Object.keys(groupedSlots).sort();

  const calculateDuration = (startTime: string, endTime: string) => {
    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);
    return (endHour * 60 + endMin) - (startHour * 60 + startMin);
  };

  const calculateTotal = () => {
    if (!selectedSlot) return 0;
    const duration = calculateDuration(selectedSlot.startTime, selectedSlot.endTime);
    return (hourlyRate * duration) / 60;
  };

  const formatDisplayDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  };

  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`;
  };

  const handleBookSession = async () => {
    if (!selectedSlot) {
      Alert.alert('Error', 'Please select a time slot');
      return;
    }

    setIsBooking(true);
    try {
      const duration = calculateDuration(selectedSlot.startTime, selectedSlot.endTime);
      
      await api.createBooking({
        tutorId,
        sessionDate: selectedSlot.date,
        sessionStartTime: selectedSlot.startTime,
        sessionEndTime: selectedSlot.endTime,
        sessionDurationMinutes: duration,
        availabilitySlotId: selectedSlot.id,
        couponCode: couponCode || undefined,
        notes: notes || undefined,
      });

      Alert.alert(
        'Booking Created! 🎉',
        'Your session has been booked successfully. The tutor will confirm soon.',
        [
          {
            text: 'OK',
            onPress: () => navigation.navigate('StudentTabs' as any),
          },
        ]
      );
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create booking');
    } finally {
      setIsBooking(false);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading availability...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />
        }
      >
        {/* Tutor Info */}
        <View style={styles.tutorInfo}>
          <View style={styles.tutorAvatar}>
            <Text style={styles.tutorAvatarText}>
              {tutorName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View>
            <Text style={styles.tutorName}>{tutorName}</Text>
            <Text style={styles.tutorPrice}>₹{hourlyRate}/hour</Text>
          </View>
        </View>

        {/* Available Slots Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📅 Available Time Slots</Text>
          
          {sortedDates.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>😕</Text>
              <Text style={styles.emptyText}>No available slots</Text>
              <Text style={styles.emptySubtext}>
                This tutor has no available time slots right now. Please check back later.
              </Text>
            </View>
          ) : (
            sortedDates.map((date) => {
              const dateSlots = groupedSlots[date].sort((a, b) =>
                a.startTime.localeCompare(b.startTime)
              );

              return (
                <View key={date} style={styles.dateGroup}>
                  <Text style={styles.dateHeader}>{formatDisplayDate(date)}</Text>
                  
                  <View style={styles.slotsContainer}>
                    {dateSlots.map((slot) => {
                      const isSelected = selectedSlot?.id === slot.id;
                      const duration = calculateDuration(slot.startTime, slot.endTime);
                      
                      return (
                        <TouchableOpacity
                          key={slot.id}
                          style={[
                            styles.slotCard,
                            isSelected && styles.slotCardSelected,
                          ]}
                          onPress={() => setSelectedSlot(slot)}
                        >
                          <Text
                            style={[
                              styles.slotTime,
                              isSelected && styles.slotTimeSelected,
                            ]}
                          >
                            {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                          </Text>
                          <Text
                            style={[
                              styles.slotDuration,
                              isSelected && styles.slotDurationSelected,
                            ]}
                          >
                            {duration} mins
                          </Text>
                          {isSelected && (
                            <View style={styles.selectedBadge}>
                              <Text style={styles.selectedBadgeText}>✓</Text>
                            </View>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Selected Slot Summary */}
        {selectedSlot && (
          <View style={styles.selectedSummary}>
            <Text style={styles.summaryTitle}>Selected Session</Text>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>📅 Date:</Text>
              <Text style={styles.summaryValue}>{formatDisplayDate(selectedSlot.date)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>🕐 Time:</Text>
              <Text style={styles.summaryValue}>
                {formatTime(selectedSlot.startTime)} - {formatTime(selectedSlot.endTime)}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>⏱️ Duration:</Text>
              <Text style={styles.summaryValue}>
                {calculateDuration(selectedSlot.startTime, selectedSlot.endTime)} minutes
              </Text>
            </View>
          </View>
        )}

        {/* Coupon Code */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🎁 Coupon Code (Optional)</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter coupon code"
            placeholderTextColor={COLORS.textLight}
            value={couponCode}
            onChangeText={setCouponCode}
            autoCapitalize="characters"
          />
        </View>

        {/* Notes */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📝 Notes for Tutor (Optional)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Any specific topics you want to focus on?"
            placeholderTextColor={COLORS.textLight}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
          />
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Footer */}
      {sortedDates.length > 0 && (
        <View style={styles.footer}>
          <View style={styles.totalContainer}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalPrice}>₹{calculateTotal()}</Text>
          </View>
          <TouchableOpacity
            style={[
              styles.bookButton,
              (!selectedSlot || isBooking) && styles.bookButtonDisabled,
            ]}
            onPress={handleBookSession}
            disabled={!selectedSlot || isBooking}
          >
            {isBooking ? (
              <ActivityIndicator color={COLORS.textWhite} />
            ) : (
              <Text style={styles.bookButtonText}>Confirm Booking</Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.backgroundSecondary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: SIZES.spacing.md,
    color: COLORS.textSecondary,
    fontSize: SIZES.md,
  },
  tutorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: SIZES.spacing.base,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tutorAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  tutorAvatarText: {
    fontSize: SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  tutorName: {
    fontSize: SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  tutorPrice: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
  },
  section: {
    backgroundColor: COLORS.background,
    padding: SIZES.spacing.base,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: SIZES.base,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 12,
  },
  emptyState: {
    alignItems: 'center',
    padding: SIZES.spacing.xl,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: SIZES.spacing.md,
  },
  emptyText: {
    fontSize: SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SIZES.spacing.xs,
  },
  emptySubtext: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  dateGroup: {
    marginBottom: SIZES.spacing.lg,
  },
  dateHeader: {
    fontSize: SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SIZES.spacing.sm,
    backgroundColor: COLORS.primaryLight,
    paddingVertical: SIZES.spacing.xs,
    paddingHorizontal: SIZES.spacing.sm,
    borderRadius: SIZES.radius.sm,
    overflow: 'hidden',
  },
  slotsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  slotCard: {
    backgroundColor: COLORS.backgroundSecondary,
    paddingVertical: SIZES.spacing.sm,
    paddingHorizontal: SIZES.spacing.md,
    borderRadius: SIZES.radius.md,
    borderWidth: 2,
    borderColor: 'transparent',
    position: 'relative',
  },
  slotCardSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
  },
  slotTime: {
    fontSize: SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  slotTimeSelected: {
    color: COLORS.textWhite,
  },
  slotDuration: {
    fontSize: SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  slotDurationSelected: {
    color: COLORS.textWhite,
    opacity: 0.9,
  },
  selectedBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.success,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedBadgeText: {
    color: COLORS.textWhite,
    fontSize: 12,
    fontWeight: 'bold',
  },
  selectedSummary: {
    backgroundColor: COLORS.successLight,
    margin: SIZES.spacing.base,
    marginTop: 0,
    padding: SIZES.spacing.md,
    borderRadius: SIZES.radius.md,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.success,
  },
  summaryTitle: {
    fontSize: SIZES.md,
    fontWeight: 'bold',
    color: COLORS.success,
    marginBottom: SIZES.spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: SIZES.sm,
    color: COLORS.text,
    width: 80,
  },
  summaryValue: {
    fontSize: SIZES.sm,
    color: COLORS.text,
    fontWeight: '500',
    flex: 1,
  },
  dateList: {
    gap: 8,
  },
  dateCard: {
    width: 64,
    paddingVertical: 12,
    borderRadius: SIZES.radius.md,
    backgroundColor: COLORS.backgroundSecondary,
    alignItems: 'center',
    marginRight: 8,
  },
  dateCardSelected: {
    backgroundColor: COLORS.primary,
  },
  dateDay: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  dateDaySelected: {
    color: COLORS.textWhite,
  },
  dateNum: {
    fontSize: SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  dateNumSelected: {
    color: COLORS.textWhite,
  },
  timeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeSlot: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: SIZES.radius.md,
    backgroundColor: COLORS.backgroundSecondary,
  },
  timeSlotSelected: {
    backgroundColor: COLORS.primary,
  },
  timeText: {
    fontSize: SIZES.md,
    color: COLORS.text,
  },
  timeTextSelected: {
    color: COLORS.textWhite,
  },
  durationContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  durationButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: SIZES.radius.md,
    backgroundColor: COLORS.backgroundSecondary,
    alignItems: 'center',
  },
  durationButtonSelected: {
    backgroundColor: COLORS.primary,
  },
  durationText: {
    fontSize: SIZES.md,
    fontWeight: '500',
    color: COLORS.text,
  },
  durationTextSelected: {
    color: COLORS.textWhite,
  },
  input: {
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: SIZES.radius.md,
    padding: SIZES.spacing.md,
    fontSize: SIZES.base,
    color: COLORS.text,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SIZES.spacing.base,
    backgroundColor: COLORS.background,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    ...SHADOWS.lg,
  },
  totalContainer: {},
  totalLabel: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
  },
  totalPrice: {
    fontSize: SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  bookButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: SIZES.radius.md,
  },
  bookButtonDisabled: {
    backgroundColor: COLORS.primaryLight,
  },
  bookButtonText: {
    color: COLORS.textWhite,
    fontSize: SIZES.base,
    fontWeight: '600',
  },
});

export default BookingScreen;
