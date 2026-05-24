import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../constants/theme';

// Auth Screens
import LoginScreen from '../screens/auth/LoginScreen';
import OtpScreen from '../screens/auth/OtpScreen';
import RoleSelectionScreen from '../screens/auth/RoleSelectionScreen';

// Student Screens
import StudentHomeScreen from '../screens/student/HomeScreen';
import TutorListScreen from '../screens/student/TutorListScreen';
import TutorDetailScreen from '../screens/student/TutorDetailScreen';
import BookingScreen from '../screens/student/BookingScreen';
import StudentBookingsScreen from '../screens/student/BookingsScreen';
import StudentProfileScreen from '../screens/student/ProfileScreen';

// Tutor Screens
import TutorHomeScreen from '../screens/tutor/HomeScreen';
import TutorBookingsScreen from '../screens/tutor/BookingsScreen';
import TutorProfileScreen from '../screens/tutor/ProfileScreen';
import AvailabilityScreen from '../screens/tutor/AvailabilityScreen';

// Shared Screens
import NotificationsScreen from '../screens/shared/NotificationsScreen';
import SessionScreen from '../screens/shared/SessionScreen';
import VideoCallScreen from '../screens/shared/VideoCallScreen';

// Icons (using text for simplicity - you can replace with actual icons)
const TabIcon = ({ focused, label }: { focused: boolean; label: string }) => (
  <>{label}</>
);

export type RootStackParamList = {
  RoleSelection: undefined;
  Login: { role: 'STUDENT' | 'TUTOR' };
  Otp: { phoneNumber: string; fullName: string; role: 'STUDENT' | 'TUTOR' };
  StudentTabs: undefined;
  TutorTabs: undefined;
  TutorDetail: { tutorId: string };
  Booking: { tutorId: string; tutorName: string; hourlyRate: number };
  Session: { bookingId: string; meetingLink: string };
  VideoCall: { bookingId: string; tutorName?: string; studentName?: string };
  Notifications: undefined;
  Availability: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const StudentTab = createBottomTabNavigator();
const TutorTab = createBottomTabNavigator();

const StudentTabNavigator = () => (
  <StudentTab.Navigator
    screenOptions={{
      tabBarActiveTintColor: COLORS.primary,
      tabBarInactiveTintColor: COLORS.textSecondary,
      headerShown: false,
    }}
  >
    <StudentTab.Screen
      name="Home"
      component={StudentHomeScreen}
      options={{ tabBarLabel: '🏠 Home' }}
    />
    <StudentTab.Screen
      name="Tutors"
      component={TutorListScreen}
      options={{ tabBarLabel: '👨‍🏫 Tutors' }}
    />
    <StudentTab.Screen
      name="Bookings"
      component={StudentBookingsScreen}
      options={{ tabBarLabel: '📅 Bookings' }}
    />
    <StudentTab.Screen
      name="Profile"
      component={StudentProfileScreen}
      options={{ tabBarLabel: '👤 Profile' }}
    />
  </StudentTab.Navigator>
);

const TutorTabNavigator = () => (
  <TutorTab.Navigator
    screenOptions={{
      tabBarActiveTintColor: COLORS.primary,
      tabBarInactiveTintColor: COLORS.textSecondary,
      headerShown: false,
    }}
  >
    <TutorTab.Screen
      name="Dashboard"
      component={TutorHomeScreen}
      options={{ tabBarLabel: '🏠 Dashboard' }}
    />
    <TutorTab.Screen
      name="Bookings"
      component={TutorBookingsScreen}
      options={{ tabBarLabel: '📅 Bookings' }}
    />
    <TutorTab.Screen
      name="Profile"
      component={TutorProfileScreen}
      options={{ tabBarLabel: '👤 Profile' }}
    />
  </TutorTab.Navigator>
);

const AppNavigator = () => {
  const { isAuthenticated, userRole, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          // Auth Stack
          <>
            <Stack.Screen name="RoleSelection" component={RoleSelectionScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Otp" component={OtpScreen} />
          </>
        ) : userRole === 'STUDENT' ? (
          // Student Stack
          <>
            <Stack.Screen name="StudentTabs" component={StudentTabNavigator} />
            <Stack.Screen
              name="TutorDetail"
              component={TutorDetailScreen}
              options={{ headerShown: true, title: 'Tutor Profile' }}
            />
            <Stack.Screen
              name="Booking"
              component={BookingScreen}
              options={{ headerShown: true, title: 'Book Session' }}
            />
            <Stack.Screen
              name="Session"
              component={SessionScreen}
              options={{ headerShown: true, title: 'Session' }}
            />
            <Stack.Screen
              name="VideoCall"
              component={VideoCallScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="Notifications"
              component={NotificationsScreen}
              options={{ headerShown: true, title: 'Notifications' }}
            />
          </>
        ) : (
          // Tutor Stack
          <>
            <Stack.Screen name="TutorTabs" component={TutorTabNavigator} />
            <Stack.Screen
              name="Session"
              component={SessionScreen}
              options={{ headerShown: true, title: 'Session' }}
            />
            <Stack.Screen
              name="VideoCall"
              component={VideoCallScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="Availability"
              component={AvailabilityScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="Notifications"
              component={NotificationsScreen}
              options={{ headerShown: true, title: 'Notifications' }}
            />
          </>
        )}
      </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
});

export default AppNavigator;
