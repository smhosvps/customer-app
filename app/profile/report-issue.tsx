import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  RefreshControl,
  Modal,
} from "react-native";
import { useRouter } from "expo-router";
import {
  ChevronDown,
  Image as ImageIcon,
  X,
} from "lucide-react-native";
import { useState, useCallback } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { useGetUserQuery } from "@/redux/api/apiSlice";
import { useGetMyDeliveriesQuery } from "@/redux/features/deliveryApi/deliveryApi";
import { useCreateReportMutation, useUploadImagesMutation } from "@/redux/features/report/offeringApi";
import { Ionicons } from "@expo/vector-icons";
import AntDesign from "@expo/vector-icons/AntDesign";

// Format delivery for display
const formatDeliveryLabel = (delivery: any) => {
  const date = new Date(delivery.createdAt).toLocaleDateString();
  const time = new Date(delivery.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const status = delivery.status.replace('_', ' ').toUpperCase();
  return `#${delivery.trackingId} - ${date}, ${time} (${status})`;
};

export default function ReportIssueScreen() {
  const router = useRouter();
  const [selectedDelivery, setSelectedDelivery] = useState<any>(null);
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [showDeliveryDropdown, setShowDeliveryDropdown] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Modal states
  const [modalVisible, setModalVisible] = useState(false);
  const [modalTitle, setModalTitle] = useState("");
  const [modalMessage, setModalMessage] = useState("");
  const [modalType, setModalType] = useState<"success" | "error" | "info">("info");

  // Get user data
  const {
    data: userData,
    refetch: refetchUser
  }: any = useGetUserQuery();
  const id = userData?.user?._id;

  // Get my deliveries with pull to refresh
  const {
    data: mydeliveries,
    isLoading: loading,
    refetch: refetchDeliveries,
  } = useGetMyDeliveriesQuery(id);

  const [createReport, { isLoading: isSubmitting }] = useCreateReportMutation();
  const [uploadImages] = useUploadImagesMutation();

  // Pull to refresh handler
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetchUser();
      await refetchDeliveries();
    } catch (error) {
      console.error("Refresh error:", error);
    } finally {
      setRefreshing(false);
    }
  }, [refetchUser, refetchDeliveries]);

  // Show modal instead of toast
  const showModal = (type: 'success' | 'error' | 'info', title: string, message: string) => {
    setModalType(type);
    setModalTitle(title);
    setModalMessage(message);
    setModalVisible(true);

    // Auto-dismiss after 2 seconds
    setTimeout(() => {
      setModalVisible(false);
    }, 2000);
  };

  // Pick images
  const pickImages = async () => {
    try {
      // Request permissions first
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (status !== 'granted') {
        showModal('error', 'Permission Required', 'Permission to access media library is required');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets.length > 0) {
        setUploading(true);

        // Convert images to base64 for upload
        const base64Images = result.assets.map(asset =>
          `data:image/jpeg;base64,${asset.base64}`
        );

        // Upload to cloudinary
        const uploadResult = await uploadImages({ images: base64Images }).unwrap();

        // Add uploaded image URLs to state
        setImages(prev => [...prev, ...uploadResult.images]);
        showModal('success', 'Success', `${uploadResult.images.length} images uploaded successfully!`);
      }
    } catch (error) {
      console.error("Error picking images:", error);
      showModal('error', 'Upload Failed', 'Failed to upload images');
    } finally {
      setUploading(false);
    }
  };

  // Remove image
  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
    showModal('success', 'Image Removed', 'Image removed successfully');
  };

  // Select delivery
  const selectDelivery = (delivery: any) => {
    setSelectedDelivery(delivery);
    setShowDeliveryDropdown(false);
  };

  // Validate form
  const validateForm = (): boolean => {
    if (!selectedDelivery) {
      showModal('error', 'Validation Error', 'Please select a delivery');
      return false;
    }

    if (!description.trim()) {
      showModal('error', 'Validation Error', 'Please provide a description');
      return false;
    }

    if (description.trim().length < 10) {
      showModal('error', 'Validation Error', 'Description must be at least 10 characters');
      return false;
    }

    return true;
  };

  // Submit report
  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      // Determine delivery type based on delivery data
      const deliveryType = selectedDelivery.deliveryPartner ? "delivery2" : "delivery1";

      const reportData: any = {
        deliveryId: selectedDelivery._id,
        deliveryCode: selectedDelivery.trackingId,
        deliveryType: deliveryType,
        description: description.trim(),
        customerName: `${selectedDelivery.customer.firstName} ${selectedDelivery.customer.lastName}`,
        customerPhone: selectedDelivery.customer.phone,
      };

      // Only include images if they exist
      if (images.length > 0) {
        reportData.images = images;
      }

      await createReport(reportData).unwrap();

      // Show success modal
      showModal('success', 'Success', 'Report submitted successfully!');

      // Navigate back after a short delay to show the modal
      setTimeout(() => {
        router.back();
      }, 1500);

    } catch (error: any) {
      console.error("Error submitting report:", error);
      showModal('error', 'Submission Failed', error?.data?.message || "Failed to submit report");
    }
  };

  // Filter deliveries that can be reported (optional - you can modify based on your requirements)
  const reportableDeliveries = mydeliveries?.deliveries?.filter(
    (delivery: any) => delivery.status !== 'cancelled' && delivery.status !== 'delivered'
  ) || [];

  // Get icon for modal based on type
  const getModalIcon = () => {
    switch (modalType) {
      case "success":
        return <AntDesign name="checkcircle" size={48} color="#10B981" />;
      case "error":
        return <AntDesign name="closecircle" size={48} color="#EF4444" />;
      case "info":
        return <AntDesign name="infocirlce" size={48} color="#3B82F6" />;
      default:
        return null;
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#0052FF"]}
            tintColor="#0052FF"
          />
        }
      >
        {/* Header */}
        <View className="px-4 py-4">
          <View className="flex-row justify-start gap-2 items-center mb-4">
            <TouchableOpacity onPress={() => router.back()}>
              <Ionicons name="arrow-back-outline" size={24} color="#242526" />
            </TouchableOpacity>
            <Text className="text-lg font-normal text-[#242526]">Back</Text>
            <View className="w-6" />
          </View>
          <Text className="text-2xl font-bold text-gray-900">
            Report an Issue with a Delivery
          </Text>
          <Text className="text-gray-600 mt-2">
            Tell us what went wrong with your delivery so we can fix it as
            quickly as possible.
          </Text>
        </View>

        <View className="px-4 py-6">
          {/* Loading State */}
          {loading && (
            <View className="py-8 items-center">
              <ActivityIndicator size="large" color="#0052FF" />
              <Text className="text-gray-600 mt-4">Loading your deliveries...</Text>
            </View>
          )}

          {/* No Deliveries State */}
          {!loading && reportableDeliveries.length === 0 && (
            <View className="py-8 items-center bg-gray-50 rounded-lg mb-6">
              <Text className="text-gray-500 text-center">
                No active deliveries found.{'\n'}
                You can only report issues for deliveries that are in progress.
              </Text>
            </View>
          )}

          {/* Select Delivery */}
          {!loading && reportableDeliveries.length > 0 && (
            <>
              <Text className="text-gray-900 font-semibold mb-2">
                Select Delivery <Text className="text-red-500">*</Text>
              </Text>
              <View className="relative mb-6">
                <TouchableOpacity
                  onPress={() => setShowDeliveryDropdown(!showDeliveryDropdown)}
                  className={`border rounded-lg px-4 py-3 flex-row items-center justify-between bg-white ${!selectedDelivery && showDeliveryDropdown ? 'border-blue-500' : 'border-gray-300'
                    }`}
                >
                  <Text className={selectedDelivery ? "text-gray-900" : "text-gray-500"}>
                    {selectedDelivery
                      ? formatDeliveryLabel(selectedDelivery)
                      : "Which delivery is this about?"}
                  </Text>
                  <ChevronDown size={20} color={showDeliveryDropdown ? "#0052FF" : "#999"} />
                </TouchableOpacity>

                {/* Dropdown */}
                {showDeliveryDropdown && (
                  <View className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 max-h-60">
                    <ScrollView>
                      {reportableDeliveries.map((delivery: any) => (
                        <TouchableOpacity
                          key={delivery._id}
                          onPress={() => selectDelivery(delivery)}
                          className="px-4 py-3 border-b border-gray-100"
                        >
                          <Text className="text-gray-900 font-medium">
                            {formatDeliveryLabel(delivery)}
                          </Text>
                          <Text className="text-gray-500 text-xs mt-1">
                            From: {delivery.pickup.address.substring(0, 30)}...
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>

              {/* Selected Delivery Details */}
              {selectedDelivery && (
                <View className="bg-blue-50 p-4 rounded-lg mb-6 border border-blue-200">
                  <Text className="text-blue-800 font-semibold mb-2">Selected Delivery Details</Text>
                  <Text className="text-blue-700 text-sm">Code: {selectedDelivery.trackingId}</Text>
                  <Text className="text-blue-700 text-sm">Status: {selectedDelivery.status.replace('_', ' ')}</Text>
                  <Text className="text-blue-700 text-sm">From: {selectedDelivery.pickup.address}</Text>
                  <Text className="text-blue-700 text-sm">To: {selectedDelivery.delivery.address}</Text>
                </View>
              )}

              {/* Description */}
              <Text className="text-gray-900 font-semibold mb-2">
                Description <Text className="text-red-500">*</Text>
              </Text>
              <TextInput
                className={`border rounded-lg px-4 py-3 mb-1 text-gray-900 min-h-[120px] ${description.length > 0 && description.length < 10 ? 'border-red-300' : 'border-gray-300'
                  }`}
                value={description}
                onChangeText={setDescription}
                placeholder="Please explain the issue with this delivery. Include any important details."
                multiline
                numberOfLines={5}
                textAlignVertical="top"
                editable={!isSubmitting}
              />
              {description.length > 0 && description.length < 10 && (
                <Text className="text-red-500 text-xs mb-4 ml-1">
                  Description must be at least 10 characters
                </Text>
              )}

              {/* Uploaded Images */}
              {images.length > 0 && (
                <View className="mb-6 mt-4">
                  <Text className="text-gray-900 font-semibold mb-3">
                    Uploaded Images ({images.length})
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {images.map((image, index) => (
                      <View key={index} className="mr-3 relative">
                        <Image
                          source={{ uri: image }}
                          className="w-24 h-24 rounded-lg border border-gray-200"
                        />
                        <TouchableOpacity
                          onPress={() => removeImage(index)}
                          className="absolute -top-2 -right-2 bg-red-500 rounded-full p-1 border-2 border-white"
                        >
                          <X size={14} color="#fff" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </ScrollView>
                </View>
              )}

              {/* Add Photos - Always visible and optional */}
              <TouchableOpacity
                onPress={pickImages}
                disabled={uploading || isSubmitting}
                className="border-2 border-dashed border-blue-300 mt-4 rounded-lg py-6 px-4 items-center mb-6 bg-blue-50/30"
              >
                {uploading ? (
                  <View className="items-center">
                    <ActivityIndicator size="large" color="#0052FF" />
                    <Text className="text-gray-600 text-sm mt-2">Uploading images...</Text>
                  </View>
                ) : (
                  <>
                    <ImageIcon size={32} color="#0052FF" />
                    <Text className="text-gray-900 font-semibold mt-2">
                      Add photos (optional)
                    </Text>
                    <Text className="text-gray-500 text-sm mt-1 text-center px-4">
                      Upload photos of the package or receipt if it helps explain the issue.
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              {/* Submit Button */}
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={isSubmitting || uploading || !selectedDelivery}
                className={`rounded-full py-4 items-center shadow-sm ${isSubmitting || uploading || !selectedDelivery
                    ? "bg-blue-300"
                    : "bg-blue-600"
                  }`}
              >
                <Text className="text-white font-bold text-lg">
                  {isSubmitting ? "Submitting..." : "Submit Issue"}
                </Text>
              </TouchableOpacity>

              {/* Info Text */}
              <Text className="text-gray-400 text-xs text-center mt-4">
                Required fields are marked with <Text className="text-red-500">*</Text>
              </Text>
            </>
          )}
        </View>
      </ScrollView>

      {/* Custom Modal */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View className="flex-1 bg-black/50 justify-center items-center px-6">
          <View className="bg-white rounded-3xl px-6 py-8 items-center max-w-sm w-full">
            <TouchableOpacity
              className="absolute top-4 right-4 z-10"
              onPress={() => setModalVisible(false)}
            >
              <AntDesign name="close" size={24} color="#000" />
            </TouchableOpacity>
            <Image
              source={require("@/assets/images/success-icon.png")}
              className="w-24 h-24 mb-5"
            />


            <Text className="text-xl font-bold text-black mb-3 text-center">
              {modalTitle}
            </Text>
            <Text className="text-sm text-gray-500 text-center leading-5 mb-6">
              {modalMessage}
            </Text>

            <TouchableOpacity
              className="bg-[#1969fe] w-full py-4 rounded-xl items-center"
              onPress={() => setModalVisible(false)}
            >
              <Text className="text-white text-base font-semibold">OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}