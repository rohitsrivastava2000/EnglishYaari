import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, RouteProp, useNavigation } from '@react-navigation/native';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { COLORS, SIZES } from '../../constants/theme';

type SessionRouteProp = RouteProp<RootStackParamList, 'Session'>;

const SessionScreen: React.FC = () => {
  const route = useRoute<SessionRouteProp>();
  const navigation = useNavigation();
  const { bookingId, meetingLink } = route.params;

  const handleJoinMeeting = () => {
    Linking.openURL(meetingLink);
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>📹</Text>
        </View>
        
        <Text style={styles.title}>Ready to Join?</Text>
        <Text style={styles.subtitle}>
          Your video session is ready. Click below to join the meeting.
        </Text>

        <View style={styles.meetingInfo}>
          <Text style={styles.meetingLabel}>Meeting Link</Text>
          <Text style={styles.meetingLink} numberOfLines={1}>
            {meetingLink}
          </Text>
        </View>

        <TouchableOpacity style={styles.joinButton} onPress={handleJoinMeeting}>
          <Text style={styles.joinButtonText}>Join Video Session</Text>
        </TouchableOpacity>

        <View style={styles.tips}>
          <Text style={styles.tipsTitle}>📝 Quick Tips</Text>
          <Text style={styles.tipItem}>• Ensure you have a stable internet connection</Text>
          <Text style={styles.tipItem}>• Find a quiet place with good lighting</Text>
          <Text style={styles.tipItem}>• Test your camera and microphone before joining</Text>
          <Text style={styles.tipItem}>• Have your materials ready</Text>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    padding: SIZES.spacing.xl,
    alignItems: 'center',
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 40,
    marginBottom: 24,
  },
  icon: {
    fontSize: 60,
  },
  title: {
    fontSize: SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  meetingInfo: {
    width: '100%',
    backgroundColor: COLORS.backgroundSecondary,
    padding: SIZES.spacing.base,
    borderRadius: SIZES.radius.md,
    marginBottom: 24,
  },
  meetingLabel: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  meetingLink: {
    fontSize: SIZES.md,
    color: COLORS.primary,
  },
  joinButton: {
    width: '100%',
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: SIZES.radius.md,
    alignItems: 'center',
    marginBottom: 32,
  },
  joinButtonText: {
    color: COLORS.textWhite,
    fontSize: SIZES.lg,
    fontWeight: '600',
  },
  tips: {
    width: '100%',
    backgroundColor: COLORS.warningLight,
    padding: SIZES.spacing.base,
    borderRadius: SIZES.radius.md,
  },
  tipsTitle: {
    fontSize: SIZES.base,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  tipItem: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: 4,
    lineHeight: 20,
  },
});

export default SessionScreen;
