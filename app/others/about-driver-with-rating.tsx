import { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useGetUserQuery } from "@/redux/api/apiSlice";
import { 
  useCreateReviewMutation, 
  useDeleteReviewMutation, 
  useGetPartnerReviewsQuery, 
  useUpdateReviewMutation 
} from "@/redux/features/reviewsApi/reviewsApi";

// Image View Modal Component
const ImageViewModal = ({ visible, imageUrl, onClose }:any) => (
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

// Star Rating Component (used in reviews)
const StarRating = ({ rating = 0, size = 20, editable = false, onRatingChange }: any) => {
  const [selectedRating, setSelectedRating] = useState(rating);

  const handlePress = (index: any) => {
    if (editable && onRatingChange) {
      setSelectedRating(index);
      onRatingChange(index);
    }
  };

  return (
    <View className="flex-row items-center">
      {[1, 2, 3, 4, 5].map((index) => (
        <TouchableOpacity
          key={index}
          onPress={() => handlePress(index)}
          disabled={!editable}
        >
          <Ionicons
            name={index <= (editable ? selectedRating : rating) ? "star" : "star-outline"}
            size={size}
            color="#FFB800"
            style={{ marginRight: 2 }}
          />
        </TouchableOpacity>
      ))}
      {!editable && (
        <Text className="text-sm text-gray-600 ml-2">
          {rating.toFixed(1)}
        </Text>
      )}
    </View>
  );
};

// Info Card Component (only for languages and vehicle)
const InfoCard = ({ icon, label, value }: any) => (
  <View className="flex-row items-center p-4 bg-gray-50 rounded-xl mb-3">
    <View className="w-10 h-10 bg-[#1969fe]/10 rounded-full items-center justify-center mr-3">
      <Ionicons name={icon} size={22} color="#1969fe" />
    </View>
    <View className="flex-1">
      <Text className="text-xs text-gray-500 mb-1">{label}</Text>
      <Text className="text-base font-semibold text-gray-900">{value}</Text>
    </View>
  </View>
);

// Delete Confirmation Modal
const DeleteConfirmationModal = ({ visible, onClose, onConfirm, isDeleting }:any) => (
  <Modal
    visible={visible}
    transparent={true}
    animationType="fade"
    onRequestClose={onClose}
  >
    <View className="flex-1 bg-black/50 justify-center items-center px-4">
      <View className="bg-white rounded-2xl w-full max-w-sm p-6">
        <View className="items-center mb-4">
          <View className="w-16 h-16 bg-red-100 rounded-full items-center justify-center mb-3">
            <Ionicons name="trash-outline" size={32} color="#EF4444" />
          </View>
          <Text className="text-xl font-bold text-gray-900">Delete Review</Text>
          <Text className="text-sm text-gray-500 text-center mt-2">
            Are you sure you want to delete this review? This action cannot be undone.
          </Text>
        </View>
        
        <View className="flex-row gap-3">
          <TouchableOpacity
            className="flex-1 py-3 border border-gray-300 rounded-lg items-center"
            onPress={onClose}
            disabled={isDeleting}
          >
            <Text className="text-gray-700 font-semibold">Cancel</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            className="flex-1 py-3 bg-red-500 rounded-lg items-center"
            onPress={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text className="text-white font-semibold">Delete</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  </Modal>
);

// Review Item Component
const ReviewItem = ({ review, currentUserId, onEdit, onDelete, hasReviewed }: any) => {
  const [showOptions, setShowOptions] = useState(false);
  const isOwnReview = review.user?.id === currentUserId;
  const canModify = isOwnReview && hasReviewed;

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
            <View className="flex-row items-center justify-between">
              <Text className="text-sm font-semibold text-gray-900">
                {review.user?.name || "Anonymous"}
              </Text>
              {canModify && (
                <TouchableOpacity onPress={() => setShowOptions(!showOptions)}>
                  <Ionicons name="ellipsis-vertical" size={16} color="#9CA3AF" />
                </TouchableOpacity>
              )}
            </View>
            <Text className="text-xs text-gray-500">{review.timeAgo}</Text>
          </View>
        </View>
      </View>

      {showOptions && canModify && (
        <View className="bg-white rounded-xl shadow-lg absolute right-0 top-10 z-10 w-32">
          <TouchableOpacity
            className="p-3 border-b border-gray-100 flex-row items-center"
            onPress={() => {
              setShowOptions(false);
              onEdit(review);
            }}
          >
            <Ionicons name="create-outline" size={16} color="#1969fe" />
            <Text className="text-sm text-gray-700 ml-2">Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            className="p-3 flex-row items-center"
            onPress={() => {
              setShowOptions(false);
              onDelete(review.id);
            }}
          >
            <Ionicons name="trash-outline" size={16} color="#EF4444" />
            <Text className="text-sm text-red-500 ml-2">Delete</Text>
          </TouchableOpacity>
        </View>
      )}

      <View className="flex-row items-center mb-2 ml-13 pl-13">
        <StarRating rating={review.rating} size={14} />
      </View>

      <Text className="text-sm text-gray-600 ml-13 pl-13">{review.comment}</Text>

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

// Write Review Modal
const WriteReviewModal = ({
  visible,
  onClose,
  onSubmit,
  editingReview = null,
  isLoading,
}: any) => {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  useEffect(() => {
    if (editingReview) {
      setRating(editingReview.rating);
      setComment(editingReview.comment);
    } else {
      setRating(5);
      setComment("");
    }
  }, [editingReview, visible]);

  const handleSubmit = () => {
    if (rating === 0) {
      Alert.alert("Error", "Please select a rating");
      return;
    }
    if (!comment.trim()) {
      Alert.alert("Error", "Please write a review");
      return;
    }
    onSubmit({ rating, comment });
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/50 justify-end">
        <View className="bg-white rounded-t-3xl">
          <View className="flex-row justify-between items-center p-4 border-b border-gray-200">
            <Text className="text-lg font-bold text-gray-900">
              {editingReview ? "Edit Review" : "Write a Review"}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#777777" />
            </TouchableOpacity>
          </View>

          <ScrollView className="p-4 max-h-[500px]">
            <Text className="text-sm text-gray-600 mb-2">
              Tap to rate your experience
            </Text>
            <View className="items-center py-4">
              <StarRating
                rating={rating}
                size={40}
                editable={true}
                onRatingChange={setRating}
              />
              <Text className="text-lg font-bold text-gray-900 mt-2">
                {rating} out of 5
              </Text>
            </View>

            <Text className="text-sm font-semibold text-gray-700 mb-2">
              Write your review <Text className="text-red-500">*</Text>
            </Text>
            <TextInput
              className="border border-gray-300 rounded-lg p-4 text-base h-32"
              placeholder="Share your experience with this delivery partner..."
              value={comment}
              onChangeText={setComment}
              multiline
              textAlignVertical="top"
              maxLength={500}
            />
            <Text className="text-xs text-gray-400 text-right mt-1">
              {comment.length}/500
            </Text>
          </ScrollView>

          <View className="p-4 border-t border-gray-200 mb-10">
            <TouchableOpacity
              className="bg-[#1969fe] py-4 rounded-full items-center"
              onPress={handleSubmit}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text className="text-white font-semibold text-base">
                  {editingReview ? "Update Review" : "Submit Review"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default function AboutDriverScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [activeTab, setActiveTab] = useState("info");
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [editingReview, setEditingReview] = useState<any>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [reviewToDelete, setReviewToDelete] = useState<string | null>(null);
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const { data: user, isLoading }: any = useGetUserQuery();
  const currentUserId = user?.user?._id || user?.user?.id;
  const driverId = params.driverId;

  const {
    data: reviewsData,
    isLoading: loadingReviews,
    refetch: refetchReviews,
  } = useGetPartnerReviewsQuery(
    { partnerId: driverId, page: 1, limit: 20 },
    { skip: !driverId }
  );

  const [createReview, { isLoading: isCreating }] = useCreateReviewMutation();
  const [updateReview, { isLoading: isUpdating }] = useUpdateReviewMutation();
  const [deleteReview, { isLoading: isDeleting }] = useDeleteReviewMutation();

  const reviews = reviewsData?.data?.reviews || [];
  const stats = reviewsData?.data?.stats || {
    averageRating: 0,
    totalReviews: 0,
    ratingDistribution: [],
  };

  const hasReviewed = reviews.some((review: any) => review.user?.id === currentUserId);

  const driverData = {
    id: driverId,
    name: params.driverName,
    avatar: params.driverAvatar,
    memberSince: params.memberSince || "March 2025",
    languages: params.languages ? JSON.parse(params.languages) : ["English", "Pidgin"],
    vehicle: params.vehicle ? JSON.parse(params.vehicle) : {
      type: "Motorcycle",
      model: "Honda CD 175",
      plateNumber: "LAG 123 XY",
      color: "Red",
    },
  };

  const handleViewImage = () => {
    setSelectedImage(driverData.avatar || null);
    setShowImageModal(true);
  };

  const handleCreateReview = async (reviewData: any) => {
    try {
      const deliveryId = params.deliveryId;
      if (!deliveryId) {
        Alert.alert("Error", "Delivery ID is required to write a review");
        return;
      }
      await createReview({
        partnerId: driverId,
        ...reviewData,
        deliveryId,
      }).unwrap();
      setShowReviewModal(false);
      refetchReviews();
    } catch (error) {
      Alert.alert("Error", error?.data?.message || "Failed to submit review");
    }
  };

  const handleUpdateReview = async (reviewData: any) => {
    try {
      await updateReview({
        partnerId: driverId,
        reviewId: editingReview.id,
        ...reviewData,
      }).unwrap();
      setShowReviewModal(false);
      setEditingReview(null);
      refetchReviews();
    } catch (error) {
      Alert.alert("Error", error?.data?.message || "Failed to update review");
    }
  };

  const handleDeletePress = (reviewId: string) => {
    setReviewToDelete(reviewId);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    if (!reviewToDelete) return;
    try {
      await deleteReview({
        partnerId: driverId,
        reviewId: reviewToDelete,
      }).unwrap();
      Alert.alert("Success", "Review deleted successfully");
      setShowDeleteModal(false);
      setReviewToDelete(null);
      refetchReviews();
    } catch (error) {
      Alert.alert("Error", error?.data?.message || "Failed to delete review");
    }
  };

  const handleEditReview = (review: any) => {
    setEditingReview(review);
    setShowReviewModal(true);
  };

  const handleWriteReview = () => {
    if (hasReviewed) {
      Alert.alert(
        "Already Reviewed",
        "You have already reviewed this delivery partner. You can edit or delete your existing review.",
        [{ text: "OK" }]
      );
      return;
    }
    setEditingReview(null);
    setShowReviewModal(true);
  };

  if (loadingReviews || isLoading) {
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
        {/* Profile Header (no rating, no action buttons) */}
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
        </View>

        {/* Tabs */}
        <View className="flex-row px-4 mb-4">
          <TouchableOpacity
            className={`flex-1 py-3 border-b-2 ${
              activeTab === "info" ? "border-[#1969fe]" : "border-transparent"
            }`}
            onPress={() => setActiveTab("info")}
          >
            <Text
              className={`text-center font-semibold ${
                activeTab === "info" ? "text-[#1969fe]" : "text-gray-500"
              }`}
            >
              Information
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            className={`flex-1 py-3 border-b-2 ${
              activeTab === "reviews" ? "border-[#1969fe]" : "border-transparent"
            }`}
            onPress={() => setActiveTab("reviews")}
          >
            <Text
              className={`text-center font-semibold ${
                activeTab === "reviews" ? "text-[#1969fe]" : "text-gray-500"
              }`}
            >
              Reviews ({stats.totalReviews})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tab Content */}
        <View className="px-4 pb-6">
          {activeTab === "info" ? (
            <View>
              {/* Languages */}
              <Text className="text-lg font-bold text-gray-900 mb-3">
                Languages
              </Text>
              <InfoCard
                icon="language-outline"
                label="Spoken Languages"
                value={driverData.languages.join(" • ")}
              />

              {/* Vehicle Information */}
              <Text className="text-lg font-bold text-gray-900 mt-4 mb-3">
                Vehicle Information
              </Text>
              <InfoCard
                icon="bicycle-outline"
                label="Vehicle Type"
                value={driverData.vehicle.type}
              />
              <InfoCard
                icon="car-outline"
                label="Model"
                value={driverData.vehicle.model}
              />
              <InfoCard
                icon="pricetag-outline"
                label="Plate Number"
                value={driverData.vehicle.plateNumber}
              />
              <InfoCard
                icon="color-palette-outline"
                label="Color"
                value={driverData.vehicle.color}
              />
            </View>
          ) : (
            <View>
              {/* Reviews List (no summary) */}
              {reviews.length > 0 ? (
                reviews.map((review) => (
                  <ReviewItem
                    key={review.id}
                    review={review}
                    currentUserId={currentUserId}
                    onEdit={handleEditReview}
                    onDelete={handleDeletePress}
                    hasReviewed={hasReviewed}
                  />
                ))
              ) : (
                <View className="py-8 items-center">
                  <Ionicons name="chatbubble-outline" size={48} color="#D1D5DB" />
                  <Text className="text-gray-400 text-center mt-2">
                    No reviews yet
                  </Text>
                  <Text className="text-gray-400 text-sm text-center mt-1">
                    Be the first to review this delivery partner
                  </Text>
                </View>
              )}

              {/* Write Review Button */}
              {!hasReviewed && (
                <TouchableOpacity
                  className="bg-[#1969fe] py-3 rounded-full items-center mt-4"
                  onPress={handleWriteReview}
                >
                  <Text className="text-white font-semibold">Write a Review</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Write Review Modal */}
      <WriteReviewModal
        visible={showReviewModal}
        onClose={() => {
          setShowReviewModal(false);
          setEditingReview(null);
        }}
        onSubmit={editingReview ? handleUpdateReview : handleCreateReview}
        editingReview={editingReview}
        isLoading={isCreating || isUpdating}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        visible={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setReviewToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
      />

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