import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { COLORS, SIZES, SHADOWS } from '../../constants/theme';
import api from '../../services/api';
import { TutorProfile, Review } from '../../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'TutorDetail'>;
type TutorDetailRouteProp = RouteProp<RootStackParamList, 'TutorDetail'>;

const TutorDetailScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<TutorDetailRouteProp>();
  const { tutorId } = route.params;

  const [tutor, setTutor] = useState<TutorProfile | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadTutorData();
  }, [tutorId]);

  const loadTutorData = async () => {
    try {
      const [tutorResponse, reviewsResponse] = await Promise.all([
        api.getTutorById(tutorId),
        api.getTutorReviews(tutorId, 0, 10),
      ]);
      
      setTutor(tutorResponse.data);
      setReviews(reviewsResponse.data || []);
    } catch (error) {
      console.error('Error loading tutor:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const renderReview = ({ item }: { item: Review }) => (
    <View style={styles.reviewCard}>
      <View style={styles.reviewHeader}>
        <View style={styles.reviewerInfo}>
          <View style={styles.reviewerAvatar}>
            <Text style={styles.reviewerAvatarText}>
              {item.reviewerName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View>
            <Text style={styles.reviewerName}>{item.reviewerName}</Text>
            <Text style={styles.reviewDate}>
              {new Date(item.createdAt).toLocaleDateString()}
            </Text>
          </View>
        </View>
        <View style={styles.reviewRating}>
          <Text style={styles.starIcon}>⭐</Text>
          <Text style={styles.reviewRatingText}>{item.rating}</Text>
        </View>
      </View>
      {item.reviewText && (
        <Text style={styles.reviewText}>{item.reviewText}</Text>
      )}
    </View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </SafeAreaView>
    );
  }

  if (!tutor) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <Text>Tutor not found</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            {tutor.profileImageUrl ? (
              <Image source={{ uri: tutor.profileImageUrl }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarText}>
                {tutor.fullName.charAt(0).toUpperCase()}
              </Text>
            )}
          </View>
          <Text style={styles.name}>{tutor.fullName}</Text>
          {tutor.isFeatured && (
            <View style={styles.featuredBadge}>
              <Text style={styles.featuredText}>⭐ Featured Tutor</Text>
            </View>
          )}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>⭐ {tutor.averageRating.toFixed(1)}</Text>
              <Text style={styles.statLabel}>{tutor.totalReviews} reviews</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{tutor.totalCompletedSessions}</Text>
              <Text style={styles.statLabel}>sessions</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{tutor.yearsOfExperience || 0}</Text>
              <Text style={styles.statLabel}>years exp</Text>
            </View>
          </View>
        </View>

        {/* About */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <Text style={styles.bio}>{tutor.bio || 'No bio available'}</Text>
        </View>

        {/* Languages */}
        {tutor.languagesSpoken && tutor.languagesSpoken.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Languages</Text>
            <View style={styles.tagsContainer}>
              {tutor.languagesSpoken.map((lang, index) => (
                <View key={index} style={styles.tag}>
                  <Text style={styles.tagText}>{lang}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Specializations */}
        {tutor.specializations && tutor.specializations.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Specializations</Text>
            <View style={styles.tagsContainer}>
              {tutor.specializations.map((spec, index) => (
                <View key={index} style={[styles.tag, styles.specializationTag]}>
                  <Text style={[styles.tagText, styles.specializationTagText]}>
                    {spec}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Reviews */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Reviews ({tutor.totalReviews})</Text>
          {reviews.length > 0 ? (
            <FlatList
              data={reviews}
              renderItem={renderReview}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
            />
          ) : (
            <Text style={styles.noReviews}>No reviews yet</Text>
          )}
        </View>
      </ScrollView>

      {/* Book Button */}
      <View style={styles.footer}>
        <View style={styles.priceContainer}>
          <Text style={styles.priceLabel}>Price per hour</Text>
          <Text style={styles.price}>₹{tutor.hourlyRate}</Text>
        </View>
        <TouchableOpacity
          style={styles.bookButton}
          onPress={() =>
            navigation.navigate('Booking', {
              tutorId: tutor.tutorId,
              tutorName: tutor.fullName,
              hourlyRate: tutor.hourlyRate,
            })
          }
        >
          <Text style={styles.bookButtonText}>Book Session</Text>
        </TouchableOpacity>
      </View>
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
    backgroundColor: COLORS.background,
  },
  profileHeader: {
    backgroundColor: COLORS.background,
    padding: SIZES.spacing.xl,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarText: {
    fontSize: 40,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  name: {
    fontSize: SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 8,
  },
  featuredBadge: {
    backgroundColor: COLORS.warningLight,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: SIZES.radius.full,
    marginBottom: 16,
  },
  featuredText: {
    fontSize: SIZES.sm,
    color: COLORS.warning,
    fontWeight: '500',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  statValue: {
    fontSize: SIZES.lg,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  statLabel: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: COLORS.border,
  },
  section: {
    backgroundColor: COLORS.background,
    padding: SIZES.spacing.base,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 12,
  },
  bio: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    backgroundColor: COLORS.backgroundSecondary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: SIZES.radius.full,
  },
  tagText: {
    fontSize: SIZES.sm,
    color: COLORS.text,
  },
  specializationTag: {
    backgroundColor: COLORS.primaryLight,
  },
  specializationTagText: {
    color: COLORS.primary,
  },
  reviewCard: {
    backgroundColor: COLORS.backgroundSecondary,
    padding: SIZES.spacing.md,
    borderRadius: SIZES.radius.md,
    marginBottom: 8,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  reviewerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reviewerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  reviewerAvatarText: {
    fontSize: SIZES.base,
    fontWeight: 'bold',
    color: COLORS.textWhite,
  },
  reviewerName: {
    fontSize: SIZES.md,
    fontWeight: '500',
    color: COLORS.text,
  },
  reviewDate: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
  },
  reviewRating: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  starIcon: {
    fontSize: 14,
    marginRight: 4,
  },
  reviewRatingText: {
    fontSize: SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  reviewText: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  noReviews: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingVertical: 20,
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
  priceContainer: {},
  priceLabel: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
  },
  price: {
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
  bookButtonText: {
    color: COLORS.textWhite,
    fontSize: SIZES.base,
    fontWeight: '600',
  },
});

export default TutorDetailScreen;
