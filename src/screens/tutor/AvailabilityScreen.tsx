import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import api from '../../services/api';
import { useNavigation, useFocusEffect } from '@react-navigation/native';

const { width } = Dimensions.get('window');

interface TimeSlot {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  isBooked: boolean;
  dayOfWeek: string;
}

// One-hour time slots (6 AM to 10 PM)
const ONE_HOUR_SLOTS = [
  { startTime: '06:00', endTime: '07:00', label: '6 AM' },
  { startTime: '07:00', endTime: '08:00', label: '7 AM' },
  { startTime: '08:00', endTime: '09:00', label: '8 AM' },
  { startTime: '09:00', endTime: '10:00', label: '9 AM' },
  { startTime: '10:00', endTime: '11:00', label: '10 AM' },
  { startTime: '11:00', endTime: '12:00', label: '11 AM' },
  { startTime: '12:00', endTime: '13:00', label: '12 PM' },
  { startTime: '13:00', endTime: '14:00', label: '1 PM' },
  { startTime: '14:00', endTime: '15:00', label: '2 PM' },
  { startTime: '15:00', endTime: '16:00', label: '3 PM' },
  { startTime: '16:00', endTime: '17:00', label: '4 PM' },
  { startTime: '17:00', endTime: '18:00', label: '5 PM' },
  { startTime: '18:00', endTime: '19:00', label: '6 PM' },
  { startTime: '19:00', endTime: '20:00', label: '7 PM' },
  { startTime: '20:00', endTime: '21:00', label: '8 PM' },
  { startTime: '21:00', endTime: '22:00', label: '9 PM' },
];

const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const AvailabilityScreen: React.FC = () => {
  const navigation = useNavigation();
  const [existingSlots, setExistingSlots] = useState<TimeSlot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedSlots, setSelectedSlots] = useState<Set<string>>(new Set());
  const [isSaving, setIsSaving] = useState(false);
  
  const dateScrollRef = useRef<ScrollView>(null);

  // Generate next 14 days for date selection
  const getNext14Days = () => {
    const days = [];
    for (let i = 0; i < 14; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);
      days.push(date);
    }
    return days;
  };

  const [availableDates] = useState(getNext14Days());

  useFocusEffect(
    useCallback(() => {
      loadSlots();
    }, [])
  );

  const loadSlots = async () => {
    try {
      const response = await api.getAvailabilitySlots();
      console.log('Loaded slots:', response.data);
      setExistingSlots(response.data || []);
    } catch (error) {
      console.error('Error loading slots:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await loadSlots();
    setIsRefreshing(false);
  };

  const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  // Check if a slot already exists for the selected date
  const isSlotExisting = (startTime: string) => {
    const dateStr = formatDate(selectedDate);
    return existingSlots.some(
      (slot) => slot.date === dateStr && slot.startTime === startTime
    );
  };

  // Check if a slot is booked
  const isSlotBooked = (startTime: string) => {
    const dateStr = formatDate(selectedDate);
    const slot = existingSlots.find(
      (s) => s.date === dateStr && s.startTime === startTime
    );
    return slot?.isBooked || false;
  };

  // Get existing slot ID
  const getSlotId = (startTime: string) => {
    const dateStr = formatDate(selectedDate);
    const slot = existingSlots.find(
      (s) => s.date === dateStr && s.startTime === startTime
    );
    return slot?.id;
  };

  const toggleSlotSelection = (slotKey: string) => {
    const newSelection = new Set(selectedSlots);
    if (newSelection.has(slotKey)) {
      newSelection.delete(slotKey);
    } else {
      newSelection.add(slotKey);
    }
    setSelectedSlots(newSelection);
  };

  const handleSaveSlots = async () => {
    if (selectedSlots.size === 0) {
      Alert.alert('No Slots Selected', 'Please select at least one time slot');
      return;
    }

    setIsSaving(true);
    const dateStr = formatDate(selectedDate);
    const dayOfWeek = DAYS_OF_WEEK[selectedDate.getDay()].toUpperCase();
    
    let successCount = 0;
    let errorCount = 0;

    console.log('Saving slots for date:', dateStr, 'dayOfWeek:', dayOfWeek);

    for (const slotKey of selectedSlots) {
      const slot = ONE_HOUR_SLOTS.find((s) => s.startTime === slotKey);
      if (!slot) continue;

      // Skip if slot already exists
      if (isSlotExisting(slotKey)) {
        console.log('Slot already exists:', slotKey);
        continue;
      }

      try {
        const payload = {
          date: dateStr,
          startTime: slot.startTime,
          endTime: slot.endTime,
          dayOfWeek: dayOfWeek,
        };
        console.log('Adding slot:', payload);
        await api.addAvailabilitySlot(payload);
        successCount++;
      } catch (error: any) {
        console.error('Error adding slot:', error?.message || error);
        errorCount++;
      }
    }

    setIsSaving(false);
    setSelectedSlots(new Set());
    await loadSlots();

    if (successCount > 0) {
      Alert.alert(
        'Success! 🎉',
        `${successCount} time slot${successCount > 1 ? 's' : ''} added!\n\nStudents can now book these slots.`,
        [{ text: 'Great!' }]
      );
    } else if (errorCount > 0) {
      Alert.alert('Error', 'Failed to add slots. Please check your connection and try again.');
    } else {
      Alert.alert('Info', 'All selected slots already exist.');
    }
  };

  const handleDeleteSlot = (slotId: string, slotTime: string) => {
    Alert.alert(
      'Remove Time Slot',
      `Are you sure you want to remove the ${slotTime} slot?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.deleteAvailabilitySlot(slotId);
              loadSlots();
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to delete slot');
            }
          },
        },
      ]
    );
  };

  // Get slots for selected date
  const getSlotsForSelectedDate = () => {
    const dateStr = formatDate(selectedDate);
    return existingSlots
      .filter((slot) => slot.date === dateStr)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  };

  // Count existing slots for a date
  const getSlotCountForDate = (date: Date) => {
    const dateStr = formatDate(date);
    return existingSlots.filter((slot) => slot.date === dateStr).length;
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366F1" />
          <Text style={styles.loadingText}>Loading availability...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const selectedDateSlots = getSlotsForSelectedDate();
  const dayName = DAYS_OF_WEEK[selectedDate.getDay()];
  const monthName = MONTHS[selectedDate.getMonth()];
  const dateNum = selectedDate.getDate();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Set Availability</Text>
          <Text style={styles.headerSubtitle}>Let students book your time</Text>
        </View>
        <View style={{ width: 44 }} />
      </View>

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
        {/* Date Selector */}
        <View style={styles.dateSection}>
          <Text style={styles.sectionLabel}>📅 Select Date</Text>
          <ScrollView
            ref={dateScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dateScrollContent}
          >
            {availableDates.map((date, index) => {
              const isSelected = formatDate(date) === formatDate(selectedDate);
              const slotCount = getSlotCountForDate(date);
              const today = isToday(date);

              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.dateCard,
                    isSelected && styles.dateCardSelected,
                    today && !isSelected && styles.dateCardToday,
                  ]}
                  onPress={() => {
                    setSelectedDate(date);
                    setSelectedSlots(new Set());
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    styles.dateDayText,
                    isSelected && styles.dateTextSelected,
                  ]}>
                    {DAYS_SHORT[date.getDay()]}
                  </Text>
                  <Text style={[
                    styles.dateNumText,
                    isSelected && styles.dateTextSelected,
                  ]}>
                    {date.getDate()}
                  </Text>
                  {slotCount > 0 && (
                    <View style={[
                      styles.slotBadge,
                      isSelected && styles.slotBadgeSelected,
                    ]}>
                      <Text style={[
                        styles.slotBadgeText,
                        isSelected && styles.slotBadgeTextSelected,
                      ]}>
                        {slotCount}
                      </Text>
                    </View>
                  )}
                  {today && (
                    <Text style={[
                      styles.todayLabel,
                      isSelected && styles.todayLabelSelected,
                    ]}>Today</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Selected Date Display */}
        <View style={styles.selectedDateDisplay}>
          <View style={styles.selectedDateCard}>
            <Text style={styles.selectedDateEmoji}>📆</Text>
            <Text style={styles.selectedDateText}>
              {dayName}, {monthName} {dateNum}
            </Text>
            {selectedDateSlots.length > 0 && (
              <View style={styles.existingCountBadge}>
                <Text style={styles.existingCountText}>
                  {selectedDateSlots.length} slot{selectedDateSlots.length > 1 ? 's' : ''}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Time Slots Grid */}
        <View style={styles.timeSlotsSection}>
          <Text style={styles.sectionLabel}>⏰ Select Time Slots</Text>
          <Text style={styles.sectionHint}>
            Tap to select • Tap existing slot to remove
          </Text>

          <View style={styles.timeSlotsGrid}>
            {ONE_HOUR_SLOTS.map((slot) => {
              const isExisting = isSlotExisting(slot.startTime);
              const isBooked = isSlotBooked(slot.startTime);
              const isNewSelection = selectedSlots.has(slot.startTime);
              const slotId = getSlotId(slot.startTime);

              return (
                <TouchableOpacity
                  key={slot.startTime}
                  style={[
                    styles.timeSlotCard,
                    isExisting && !isBooked && styles.timeSlotExisting,
                    isBooked && styles.timeSlotBooked,
                    isNewSelection && !isExisting && styles.timeSlotSelected,
                  ]}
                  onPress={() => {
                    if (isBooked) {
                      Alert.alert('Slot Booked', 'This slot has been booked by a student');
                      return;
                    }
                    if (isExisting && slotId) {
                      handleDeleteSlot(slotId, slot.label);
                      return;
                    }
                    toggleSlotSelection(slot.startTime);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    styles.timeSlotText,
                    isExisting && !isBooked && styles.timeSlotTextExisting,
                    isBooked && styles.timeSlotTextBooked,
                    isNewSelection && !isExisting && styles.timeSlotTextSelected,
                  ]}>
                    {slot.label}
                  </Text>
                  {isExisting && !isBooked && (
                    <View style={styles.checkMark}>
                      <Text style={styles.checkMarkText}>✓</Text>
                    </View>
                  )}
                  {isBooked && (
                    <View style={styles.bookedMark}>
                      <Text style={styles.bookedMarkText}>🔒</Text>
                    </View>
                  )}
                  {isNewSelection && !isExisting && (
                    <View style={styles.selectedMark}>
                      <Text style={styles.selectedMarkText}>+</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Legend */}
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#E5E7EB' }]} />
            <Text style={styles.legendText}>Available</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#6366F1' }]} />
            <Text style={styles.legendText}>Selected</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#10B981' }]} />
            <Text style={styles.legendText}>Added</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#F59E0B' }]} />
            <Text style={styles.legendText}>Booked</Text>
          </View>
        </View>

        {/* Current Slots for Selected Date */}
        {selectedDateSlots.length > 0 && (
          <View style={styles.currentSlotsSection}>
            <Text style={styles.sectionLabel}>
              Your Slots for {DAYS_OF_WEEK[selectedDate.getDay()]}
            </Text>
            {selectedDateSlots.map((slot) => {
              const slotInfo = ONE_HOUR_SLOTS.find((s) => s.startTime === slot.startTime);
              return (
                <View
                  key={slot.id}
                  style={[
                    styles.existingSlotCard,
                    slot.isBooked && styles.existingSlotBooked,
                  ]}
                >
                  <View style={styles.existingSlotInfo}>
                    <Text style={styles.existingSlotTime}>
                      🕐 {slotInfo?.label || `${slot.startTime} - ${slot.endTime}`}
                    </Text>
                    {slot.isBooked ? (
                      <View style={styles.statusBadgeBooked}>
                        <Text style={styles.statusBadgeText}>Booked</Text>
                      </View>
                    ) : (
                      <View style={styles.statusBadgeAvailable}>
                        <Text style={styles.statusBadgeTextAvailable}>Available</Text>
                      </View>
                    )}
                  </View>
                  {!slot.isBooked && (
                    <TouchableOpacity
                      style={styles.removeButton}
                      onPress={() => handleDeleteSlot(slot.id, slotInfo?.label || slot.startTime)}
                    >
                      <Text style={styles.removeButtonText}>✕</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </View>
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Save Button */}
      {selectedSlots.size > 0 && (
        <View style={styles.saveButtonContainer}>
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSaveSlots}
            disabled={isSaving}
            activeOpacity={0.8}
          >
            {isSaving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Text style={styles.saveButtonText}>
                  Add {selectedSlots.size} Slot{selectedSlots.size > 1 ? 's' : ''}
                </Text>
                <Text style={styles.saveButtonIcon}>→</Text>
              </>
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
    backgroundColor: '#0F172A',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#94A3B8',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 22,
    color: '#fff',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  dateSection: {
    paddingTop: 8,
    paddingBottom: 16,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 14,
    paddingHorizontal: 16,
  },
  sectionHint: {
    fontSize: 13,
    color: '#64748B',
    marginTop: -8,
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  dateScrollContent: {
    paddingHorizontal: 16,
    gap: 10,
  },
  dateCard: {
    width: 68,
    paddingVertical: 14,
    paddingHorizontal: 10,
    backgroundColor: '#1E293B',
    borderRadius: 16,
    alignItems: 'center',
    marginRight: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  dateCardSelected: {
    backgroundColor: '#6366F1',
    borderColor: '#818CF8',
  },
  dateCardToday: {
    borderColor: '#6366F1',
  },
  dateDayText: {
    fontSize: 13,
    color: '#94A3B8',
    fontWeight: '500',
  },
  dateNumText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 4,
  },
  dateTextSelected: {
    color: '#fff',
  },
  slotBadge: {
    backgroundColor: '#10B981',
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  slotBadgeSelected: {
    backgroundColor: '#fff',
  },
  slotBadgeText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#fff',
  },
  slotBadgeTextSelected: {
    color: '#6366F1',
  },
  todayLabel: {
    fontSize: 10,
    color: '#6366F1',
    fontWeight: '600',
    marginTop: 6,
  },
  todayLabelSelected: {
    color: '#fff',
  },
  selectedDateDisplay: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  selectedDateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  selectedDateEmoji: {
    fontSize: 20,
    marginRight: 10,
  },
  selectedDateText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
    flex: 1,
  },
  existingCountBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  existingCountText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600',
  },
  timeSlotsSection: {
    backgroundColor: '#fff',
    paddingVertical: 20,
    marginHorizontal: 16,
    borderRadius: 20,
    marginBottom: 16,
  },
  timeSlotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    gap: 10,
  },
  timeSlotCard: {
    width: (width - 76) / 3,
    paddingVertical: 16,
    paddingHorizontal: 8,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  timeSlotExisting: {
    backgroundColor: '#D1FAE5',
    borderColor: '#10B981',
  },
  timeSlotBooked: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
  },
  timeSlotSelected: {
    backgroundColor: '#EEF2FF',
    borderColor: '#6366F1',
  },
  timeSlotText: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '600',
  },
  timeSlotTextExisting: {
    color: '#065F46',
  },
  timeSlotTextBooked: {
    color: '#92400E',
  },
  timeSlotTextSelected: {
    color: '#4338CA',
  },
  existingMark: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
  },
  existingMarkText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  bookedMark: {
    position: 'absolute',
    top: 4,
    right: 4,
  },
  bookedMarkText: {
    fontSize: 12,
  },
  selectedMark: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#6366F1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedMarkText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    paddingVertical: 16,
    paddingHorizontal: 16,
    gap: 20,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginRight: 6,
  },
  legendText: {
    fontSize: 13,
    color: '#94A3B8',
  },
  currentSlotsSection: {
    backgroundColor: '#fff',
    paddingVertical: 20,
    paddingHorizontal: 16,
    marginHorizontal: 16,
    borderRadius: 20,
    marginBottom: 16,
  },
  existingSlotCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F0FDF4',
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
  },
  existingSlotBooked: {
    backgroundColor: '#FEF3C7',
    borderLeftColor: '#F59E0B',
  },
  existingSlotInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  slotTimeBox: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  slotTimeIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  existingSlotTime: {
    fontSize: 15,
    color: '#1F2937',
    fontWeight: '600',
  },
  statusBadgeBooked: {
    backgroundColor: '#FDE68A',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
  },
  statusBadgeAvailable: {
    backgroundColor: '#A7F3D0',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
  },
  statusBadgeTextBooked: {
    fontSize: 12,
    color: '#92400E',
    fontWeight: '600',
  },
  statusBadgeTextAvailable: {
    fontSize: 12,
    color: '#065F46',
    fontWeight: '600',
  },
  removeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  removeButtonText: {
    fontSize: 16,
    color: '#DC2626',
    fontWeight: 'bold',
  },
  saveButtonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#0F172A',
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
  },
  saveButton: {
    flexDirection: 'row',
    backgroundColor: '#6366F1',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
  saveButtonIcon: {
    color: '#fff',
    fontSize: 20,
    marginLeft: 8,
  },
});

export default AvailabilityScreen;
