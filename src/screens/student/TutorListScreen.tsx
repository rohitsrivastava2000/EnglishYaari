import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { COLORS, SIZES, SHADOWS } from '../../constants/theme';
import api from '../../services/api';
import { TutorListItem } from '../../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const TutorListScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  
  const [tutors, setTutors] = useState<TutorListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [sortBy, setSortBy] = useState<'averageRating' | 'hourlyRate'>('averageRating');

  useEffect(() => {
    loadTutors(true);
  }, [sortBy]);

  const loadTutors = async (reset = false) => {
    if (isLoading && !reset) return;
    
    const currentPage = reset ? 0 : page;
    
    try {
      const response = await api.getTutors({
        page: currentPage,
        size: 20,
        sortBy,
        sortDir: sortBy === 'hourlyRate' ? 'asc' : 'desc',
      });
      
      if (reset) {
        setTutors(response.data);
      } else {
        setTutors((prev) => [...prev, ...response.data]);
      }
      
      setPage(currentPage + 1);
      setHasMore(response.pagination.hasNextPage);
    } catch (error) {
      console.error('Error loading tutors:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const onRefresh = () => {
    setIsRefreshing(true);
    loadTutors(true);
  };

  const loadMore = () => {
    if (hasMore && !isLoading) {
      loadTutors();
    }
  };

  const filteredTutors = tutors.filter((tutor) =>
    tutor.fullName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderTutorCard = ({ item }: { item: TutorListItem }) => (
    <TouchableOpacity
      style={styles.tutorCard}
      onPress={() => navigation.navigate('TutorDetail', { tutorId: item.tutorId })}
    >
      <View style={styles.tutorInfo}>
        <View style={styles.tutorAvatar}>
          {item.profileImageUrl ? (
            <Image source={{ uri: item.profileImageUrl }} style={styles.tutorImage} />
          ) : (
            <Text style={styles.tutorAvatarText}>
              {item.fullName.charAt(0).toUpperCase()}
            </Text>
          )}
        </View>
        <View style={styles.tutorDetails}>
          <View style={styles.tutorHeader}>
            <Text style={styles.tutorName}>{item.fullName}</Text>
            {item.isFeatured && <Text style={styles.featuredBadge}>⭐ Featured</Text>}
          </View>
          <View style={styles.tutorStats}>
            <Text style={styles.rating}>⭐ {item.averageRating.toFixed(1)}</Text>
            <Text style={styles.statDivider}>•</Text>
            <Text style={styles.sessions}>{item.totalCompletedSessions} sessions</Text>
            {item.yearsOfExperience && (
              <>
                <Text style={styles.statDivider}>•</Text>
                <Text style={styles.experience}>{item.yearsOfExperience} yrs exp</Text>
              </>
            )}
          </View>
          {item.bio && (
            <Text style={styles.bio} numberOfLines={2}>
              {item.bio}
            </Text>
          )}
        </View>
      </View>
      <View style={styles.tutorPriceSection}>
        <Text style={styles.price}>₹{item.hourlyRate}</Text>
        <Text style={styles.priceLabel}>/hour</Text>
        <TouchableOpacity
          style={styles.bookButton}
          onPress={() =>
            navigation.navigate('Booking', {
              tutorId: item.tutorId,
              tutorName: item.fullName,
              hourlyRate: item.hourlyRate,
            })
          }
        >
          <Text style={styles.bookButtonText}>Book</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  const renderFooter = () => {
    if (!hasMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={COLORS.primary} />
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Search and Filter */}
      <View style={styles.header}>
        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search tutors..."
            placeholderTextColor={COLORS.textLight}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        <View style={styles.sortContainer}>
          <TouchableOpacity
            style={[styles.sortButton, sortBy === 'averageRating' && styles.sortButtonActive]}
            onPress={() => setSortBy('averageRating')}
          >
            <Text
              style={[
                styles.sortButtonText,
                sortBy === 'averageRating' && styles.sortButtonTextActive,
              ]}
            >
              Top Rated
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.sortButton, sortBy === 'hourlyRate' && styles.sortButtonActive]}
            onPress={() => setSortBy('hourlyRate')}
          >
            <Text
              style={[
                styles.sortButtonText,
                sortBy === 'hourlyRate' && styles.sortButtonTextActive,
              ]}
            >
              Price: Low-High
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Tutor List */}
      {isLoading && tutors.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading tutors...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredTutors}
          renderItem={renderTutorCard}
          keyExtractor={(item) => item.tutorId}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />
          }
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={renderFooter}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>👨‍🏫</Text>
              <Text style={styles.emptyText}>No tutors found</Text>
              <Text style={styles.emptySubtext}>Try adjusting your search</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.backgroundSecondary,
  },
  header: {
    backgroundColor: COLORS.background,
    padding: SIZES.spacing.base,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: SIZES.radius.md,
    paddingHorizontal: SIZES.spacing.md,
    marginBottom: 12,
  },
  searchIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: SIZES.spacing.md,
    fontSize: SIZES.base,
    color: COLORS.text,
  },
  sortContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  sortButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: SIZES.radius.full,
    backgroundColor: COLORS.backgroundSecondary,
  },
  sortButtonActive: {
    backgroundColor: COLORS.primary,
  },
  sortButtonText: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  sortButtonTextActive: {
    color: COLORS.textWhite,
  },
  listContent: {
    padding: SIZES.spacing.base,
  },
  tutorCard: {
    backgroundColor: COLORS.background,
    borderRadius: SIZES.radius.md,
    padding: SIZES.spacing.base,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    ...SHADOWS.md,
  },
  tutorInfo: {
    flexDirection: 'row',
    flex: 1,
  },
  tutorAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  tutorImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  tutorAvatarText: {
    fontSize: SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  tutorDetails: {
    flex: 1,
  },
  tutorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  tutorName: {
    fontSize: SIZES.base,
    fontWeight: '600',
    color: COLORS.text,
  },
  featuredBadge: {
    fontSize: SIZES.xs,
    color: COLORS.warning,
    fontWeight: '500',
  },
  tutorStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  rating: {
    fontSize: SIZES.sm,
    color: COLORS.text,
    fontWeight: '500',
  },
  statDivider: {
    marginHorizontal: 6,
    color: COLORS.textLight,
  },
  sessions: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
  },
  experience: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
  },
  bio: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  tutorPriceSection: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginLeft: 12,
  },
  price: {
    fontSize: SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  priceLabel: {
    fontSize: SIZES.xs,
    color: COLORS.textSecondary,
  },
  bookButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: SIZES.radius.md,
    marginTop: 8,
  },
  bookButtonText: {
    color: COLORS.textWhite,
    fontSize: SIZES.sm,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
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
    fontWeight: '600',
    color: COLORS.text,
  },
  emptySubtext: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  footerLoader: {
    paddingVertical: 20,
  },
});

export default TutorListScreen;
