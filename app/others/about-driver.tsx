import { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Modal,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useGetUserQuery } from "@/redux/api/apiSlice";
import { useGetPartnerReviewsQuery } from "@/redux/features/reviewsApi/reviewsApi";

// Image View Modal Component
const ImageViewModal = ({ visible, imageUrl, onClose }: any) => (
  <Modal
    visible={visible}
    transparent={true}
    animationType="fade"
    onRequestClose={onClose}
  >
    <View className="flex-1 bg-black/90 justify-center items-center">
      <TouchableOpacity
        className="absolute top-12 right-4 z-10"
        onPress={onClose}
      >
        <Ionicons name="close" size={30} color="#FFFFFF" />
      </TouchableOpacity>

      {imageUrl ? (
        <Image
          source={{ uri: imageUrl }}
          className="w-full h-3/4"
          resizeMode="contain"
        />
      ) : (
        <View className="w-28 h-28 rounded-full bg-[#1969fe] items-center justify-center">
          <Text className="text-6xl font-bold text-white">D</Text>
        </View>
      )}
    </View>
  </Modal>
);

// Star Rating Component
const StarRating = ({ rating = 0, size = 20 }: any) => {
  return (
    <View className="flex-row items-center">
      {[1, 2, 3, 4, 5].map((index) => (
        <Ionicons
          key={index}
          name={index <= rating ? "star" : "star-outline"}
          size={size}
          color="#FFB800"
          style={{ marginRight: 2 }}
        />
      ))}
      <Text className="text-sm text-gray-600 ml-2">
        {rating.toFixed(1)}
      </Text>
    </View>
  );
};

// Review Item Component (read-only)
const ReviewItem = ({ review }: any) => {
  return (
    <View className="mb-4 pb-4 border-b border-gray-100">
      <View className="flex-row justify-between items-start mb-2">
        <View className="flex-row items-center flex-1">
          <View className="w-10 h-10 rounded-full bg-gray-200 items-center justify-center mr-3">
            {review.user?.avatar ? (
              <Image source={{ uri: review.user.avatar }} className="w-10 h-10 rounded-full" />
            ) : (
              <Text className="text-lg font-bold text-gray-600">
                {review.user?.name?.charAt(0) || "U"}
              </Text>
            )}
          </View>
          <View className="flex-1">
            <Text className="text-sm font-semibold text-gray-900">
              {review.user?.name || "Anonymous"}
            </Text>
            <Text className="text-xs text-gray-500">{review.timeAgo}</Text>
          </View>
        </View>
      </View>

      <View className="flex-row items-center mb-2 ml-13 pl-13">
        <StarRating rating={review.rating} size={14} />
      </View>

      <Text className="text-sm text-gray-600 ml-13 pl-13">{review.comment}</Text>

      {/* Review Images */}
      {review.images && review.images.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-2 ml-13 pl-13">
          {review.images.map((image: any, index: any) => (
            <TouchableOpacity key={index} className="mr-2">
              <Image source={{ uri: image }} className="w-16 h-16 rounded-lg" />
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
};

export default function AboutDriverScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  // Get current user from Redux store
  const { data: user, isLoading: userLoading }: any = useGetUserQuery();

  // Get driver ID from params
  const driverId = params.driverId;

  // RTK Query hooks
  const {
    data: reviewsData,
    isLoading: loadingReviews,
  } = useGetPartnerReviewsQuery(
    { partnerId: driverId, page: 1, limit: 20 },
    { skip: !driverId }
  );

  // Extract data from API response
  const reviews = reviewsData?.data?.reviews || [];
  const stats = reviewsData?.data?.stats || {
    averageRating: 0,
    totalReviews: 0,
    ratingDistribution: [],
  };

  // Driver data from params
  const driverData = {
    id: driverId,
    name: params.driverName,
    avatar: params.driverAvatar,
    rating: stats.averageRating,
    memberSince: params.memberSince || "March 2025",
  };

  // Handle view profile image
  const handleViewImage = () => {
    setSelectedImage(driverData.avatar || null);
    setShowImageModal(true);
  };

  if (loadingReviews || userLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#1969fe" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="flex-row justify-between items-center px-4 py-3">
        <View className="flex-row gap-2 items-center">
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back-outline" size={24} color="#242526" />
          </TouchableOpacity>
          <Text className="text-lg font-bold text-[#242526]">Back</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View className="items-center px-4 py-6">
          <TouchableOpacity onPress={handleViewImage} className="relative">
            <View className="w-28 h-28 rounded-full bg-gray-200 items-center justify-center border-4 border-white shadow-lg">
              {driverData.avatar ? (
                <Image
                  source={{ uri: driverData.avatar }}
                  className="w-28 h-28 rounded-full"
                />
              ) : (
                <View className="w-28 h-28 rounded-full bg-[#1969fe] items-center justify-center">
                  <Text className="text-4xl font-bold text-white">
                    {driverData.name?.charAt(0) || "D"}
                  </Text>
                </View>
              )}
            </View>
            <View className="absolute bottom-0 right-0 bg-green-500 w-6 h-6 rounded-full border-2 border-white" />

            {/* Zoom icon */}
            <View className="absolute -bottom-1 -right-1 bg-[#1969fe] rounded-full p-1 border-2 border-white">
              <Ionicons name="search" size={14} color="#FFFFFF" />
            </View>
          </TouchableOpacity>

          <Text className="text-2xl font-bold text-gray-900 mt-4">
            {driverData.name}
          </Text>
          <Text className="text-sm text-gray-500 mt-1">
            Member since {driverData.memberSince}
          </Text>

          <View className="flex-row items-center mt-2">
            <StarRating rating={driverData.rating} />
            <Text className="text-sm text-gray-500 ml-2">
              ({stats.totalReviews} reviews)
            </Text>
          </View>
        </View>

        {/* Reviews Section */}
        <View className="px-4 pb-6">
          {/* Reviews Summary */}
          <View className="bg-gray-50 rounded-xl p-4 mb-4 flex-row items-center">
            <View className="items-center mr-4">
              <Text className="text-3xl font-bold text-gray-900">
                {driverData.rating.toFixed(1)}
              </Text>
              <View className="flex-row mt-1">
                <StarRating rating={driverData.rating} size={14} />
              </View>
              <Text className="text-xs text-gray-500 mt-1">
                {stats.totalReviews} reviews
              </Text>
            </View>

            <View className="flex-1">
              {[5, 4, 3, 2, 1].map((star) => {
                const stat = stats.ratingDistribution.find((r) => r.rating === star);
                const count = stat?.count || 0;
                const percentage = stats.totalReviews
                  ? (count / stats.totalReviews) * 100
                  : 0;

                return (
                  <View key={star} className="flex-row items-center mb-1">
                    <Text className="text-xs text-gray-600 w-6">{star}★</Text>
                    <View className="flex-1 h-2 bg-gray-200 rounded-full mx-2">
                      <View
                        className="h-2 bg-[#FFB800] rounded-full"
                        style={{ width: `${percentage}%` }}
                      />
                    </View>
                    <Text className="text-xs text-gray-600 w-8">{count}</Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Reviews List */}
          {reviews.length > 0 ? (
            reviews.map((review) => (
              <ReviewItem
                key={review.id}
                review={review}
              />
            ))
          ) : (
            <View className="py-8 items-center">
              <Ionicons name="chatbubble-outline" size={48} color="#D1D5DB" />
              <Text className="text-gray-400 text-center mt-2">
                No reviews yet
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Image View Modal */}
      <ImageViewModal
        visible={showImageModal}
        imageUrl={selectedImage}
        onClose={() => {
          setShowImageModal(false);
          setSelectedImage(null);
        }}
      />
    </SafeAreaView>
  );
}