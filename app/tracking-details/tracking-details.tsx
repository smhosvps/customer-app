import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Animated,
  Image,
  Clipboard,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import DropDownPicker from "react-native-dropdown-picker";
import { useGetUserQuery } from "@/redux/api/apiSlice";
import {
  useCancelDeliveryMutation,
  useGetDeliveryConfirmationStatusQuery,
} from "@/redux/features/deliveryStatusApi/deliveryStatusApi";
import { useGetTrackDeliveryQuery } from "@/redux/features/deliveryApi/deliveryApi";

import fragile from "../../assets/images/fragile.png";
import food from "../../assets/images/food.png";
import small from "../../assets/images/small.png";
import medium from "../../assets/images/medium.png";
import large from "../../assets/images/large.png";
import clothing from "../../assets/images/clothing.png";
import electronics from "../../assets/images/electronics.png";
import document from "../../assets/images/documents.png";
import other from "../../assets/images/other.png";
import packageIconx from "../../assets/images/package.png";
import books from "../../assets/images/books.png";
import warningIcon from "../../assets/images/exclamation.png";
import { AntDesign } from "@expo/vector-icons";

// -------------------- Helper Functions --------------------
const DELIVERY_STATUS = {
  pending: { text: "Pending", color: "#F59E0B", bgColor: "#FEF3C7" },
  assigned: { text: "Assigned", color: "#3B82F6", bgColor: "#DBEAFE" },
  request_accepted: { text: "Request Accepted", color: "#3B82F6", bgColor: "#DBEAFE" },
  picked_up: { text: "Picked Up", color: "#8B5CF6", bgColor: "#EDE9FE" },
  in_transit: { text: "In Transit", color: "#10B981", bgColor: "#D1FAE5" },
  delivered: { text: "Delivered", color: "#10B981", bgColor: "#D1FAE5" },
  cancelled: { text: "Cancelled", color: "#EF4444", bgColor: "#FEE2E2" },
  failed: { text: "Failed", color: "#DC2626", bgColor: "#FEE2E2" },
};


// ✅ Get all package types as array
const getAllPackageTypes = (typeStr: string | undefined): string[] => {
  if (!typeStr) return [];
  return typeStr.split(",").map(t => t.trim()).filter(t => t.length > 0);
};

// ✅ Get icon for the first recognised type
const getPackageIcon = (typeStr: string | undefined) => {
  if (!typeStr) return null;
  const types = typeStr.split(",").map(t => t.trim().toLowerCase());
  const icons: Record<string, any> = {
    document, small, other, medium, large, fragile, electronics, food, clothes: clothing, books,
  };
  for (const t of types) {
    if (icons[t]) return icons[t];
  }
  return null;
};

// ✅ Display name (e.g. "Books + 1 more" for multiple types)
const getDisplayPackageType = (rawType: string | undefined): string => {
  if (!rawType) return "Package";
  const types = rawType.split(",").map(t => t.trim());
  if (types.length === 1) return types[0].charAt(0).toUpperCase() + types[0].slice(1);
  return `${types[0]} + ${types.length - 1} more`;
};

const hasMultipleTypes = (rawType: string | undefined): boolean => {
  return getAllPackageTypes(rawType).length > 1;
};

const formatPhoneNumber = (phone: string) => {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 11 && digits[0] === "0") {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `0${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  return phone;
};

const formatTime = (timestamp: string | Date) => {
  if (!timestamp) return "";
  const date = new Date(timestamp);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

// -------------------- Cancellation Reasons --------------------
const CANCELLATION_REASONS = [
  { label: "Dispatcher Request", value: "dispatcher_request" },
  { label: "Unavailable", value: "customer_unavailable" },
  { label: "Bad Weather", value: "bad_weather" },
  { label: "Vehicle Issue", value: "vehicle_issue" },
  { label: "Damaged Item", value: "damaged_items" },
  { label: "Don't like dispatcher", value: "Dont_like_dispatcher" },
  { label: "Other", value: "other" },
];

// -------------------- Cancel Delivery Modal --------------------
const CancelDeliveryModal = ({
  visible,
  onClose,
  onConfirm,
  isLoading,
  deliveryId,
}: {
  visible: boolean;
  onClose: () => void;
  onConfirm: (reason: string, customReason?: string) => void;
  isLoading: boolean;
  deliveryId: string;
}) => {
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [customReason, setCustomReason] = useState("");
  const [reasonOpen, setReasonOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [reasonItems, setReasonItems] = useState(CANCELLATION_REASONS);

  const slideAnim = React.useRef(new Animated.Value(0)).current;
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const scaleAnim = React.useRef(new Animated.Value(0.9)).current;

  React.useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.spring(scaleAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true }),
        Animated.spring(slideAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true }),
      ]).start();
    } else {
      setStep(1);
      setSelectedReason(null);
      setCustomReason("");
    }
  }, [visible]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 0.9, duration: 200, useNativeDriver: true }),
    ]).start(() => onClose());
  };

  const handleNext = () => {
    if (step === 1) {
      if (!selectedReason) {
        Alert.alert("Error", "Please select a cancellation reason");
        return;
      }
      if (selectedReason === "other" && !customReason.trim()) {
        Alert.alert("Error", "Please provide details for 'Other' reason");
        return;
      }
      setStep(2);
    } else {
      const finalReason = selectedReason === "other"
        ? `other: ${customReason.trim()}`
        : selectedReason;
      onConfirm(finalReason);
    }
  };

  const handleBack = () => setStep(1);

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={handleClose}>
      <Animated.View className="flex-1 bg-black/60 justify-center items-center px-4" style={{ opacity: fadeAnim }}>
        <Animated.View
          className="bg-white rounded-3xl w-full max-w-[400px] overflow-hidden"
          style={{
            transform: [
              { scale: scaleAnim },
              { translateY: slideAnim.interpolate({ inputRange: [0, 1], outputRange: [50, 0] }) }
            ]
          }}
        >
          <View className="bg-white px-6 py-5">
            <View className="flex-row items-center justify-between">
              <Text className="text-2xl font-bold text-gray-800">
                {step === 1 ? "Cancel Delivery" : "Confirm Cancellation"}
              </Text>
              <TouchableOpacity onPress={handleClose} className="w-10 h-10 items-center justify-center">
                <Ionicons name="close" size={24} color="gray" />
              </TouchableOpacity>
            </View>
          </View>

          <View className="p-6">
            {step === 1 ? (
              <>
                <View className="z-50 mb-5">
                  <Text className="text-sm font-semibold text-gray-800 mb-2">
                    Select Cancellation Reason <Text className="text-red-500">*</Text>
                  </Text>
                  <DropDownPicker
                    open={reasonOpen}
                    value={selectedReason}
                    items={reasonItems}
                    setOpen={setReasonOpen}
                    setValue={setSelectedReason}
                    setItems={setReasonItems}
                    placeholder="Choose a reason for cancellation..."
                    placeholderStyle={{ color: "#9CA3AF" }}
                    style={{
                      borderColor: "#D1D5DB",
                      borderWidth: 1,
                      borderRadius: 12,
                      minHeight: 52,
                      backgroundColor: "#FFFFFF",
                    }}
                    dropDownContainerStyle={{
                      borderColor: "#D1D5DB",
                      backgroundColor: "#FFFFFF",
                      borderWidth: 1,
                      borderRadius: 12,
                      marginTop: 2,
                    }}
                    textStyle={{ color: "#374151", fontSize: 14 }}
                    ArrowDownIconComponent={() => <Ionicons name="chevron-down" size={20} color="#6B7280" />}
                    ArrowUpIconComponent={() => <Ionicons name="chevron-up" size={20} color="#6B7280" />}
                    TickIconComponent={() => <Ionicons name="checkmark" size={20} color="#EF4444" />}
                    disabled={isLoading}
                    zIndex={3000}
                    zIndexInverse={1000}
                  />
                </View>

                {selectedReason === "other" && (
                  <View className="mb-5">
                    <Text className="text-sm font-semibold text-gray-800 mb-2">
                      Please specify the reason <Text className="text-red-500">*</Text>
                    </Text>
                    <View className="border border-gray-200 rounded-xl overflow-hidden">
                      <TextInput
                        className="p-4 text-base h-28 text-left"
                        placeholder="Tell us more..."
                        placeholderTextColor="#9CA3AF"
                        value={customReason}
                        onChangeText={setCustomReason}
                        multiline
                        numberOfLines={4}
                        maxLength={200}
                        textAlignVertical="top"
                        editable={!isLoading}
                      />
                      <View className="bg-gray-50 px-4 py-2 border-t border-gray-200">
                        <Text className="text-xs text-gray-400 text-right">{customReason.length}/200</Text>
                      </View>
                    </View>
                  </View>
                )}

                <View className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex-row items-start mb-2">
                  <View className="w-8 h-8 bg-yellow-100 rounded-full items-center justify-center mr-3">
                    <Ionicons name="information" size={18} color="#F59E0B" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-yellow-800 mb-1">Important Information</Text>
                    <Text className="text-xs text-yellow-700 leading-5">
                      • This action cannot be undone{"\n"}• The delivery will be cancelled for all parties{"\n"}• Any payments will be refunded
                    </Text>
                  </View>
                </View>
              </>
            ) : (
              <>
                <View className="items-center mb-6">
                  <Image source={warningIcon} className="w-16 h-16" resizeMode="contain" />
                  <Text className="text-xl font-bold text-gray-900 mb-2 text-center mt-3">
                    Are you absolutely sure?
                  </Text>
                  <Text className="text-sm text-gray-500 text-center leading-5">
                    You are about to cancel this delivery. This action cannot be undone.
                  </Text>
                </View>

                <View className="bg-gray-50 rounded-xl p-4 mb-5">
                  <Text className="text-xs text-gray-500 mb-2">Cancellation Summary</Text>
                  <View className="space-y-2">
                    <View className="flex-row justify-between">
                      <Text className="text-sm text-gray-600">Tracking ID:</Text>
                      <Text className="text-sm font-bold text-gray-900">#{deliveryId}</Text>
                    </View>
                    <View className="flex-row justify-between">
                      <Text className="text-sm text-gray-600">Reason:</Text>
                      <Text className="text-sm font-bold text-gray-900">
                        {selectedReason === "other"
                          ? customReason
                          : CANCELLATION_REASONS.find(r => r.value === selectedReason)?.label}
                      </Text>
                    </View>
                    <View className="flex-row justify-between">
                      <Text className="text-sm text-gray-600">Date:</Text>
                      <Text className="text-sm font-bold text-gray-900">{new Date().toLocaleDateString()}</Text>
                    </View>
                  </View>
                </View>
              </>
            )}

            <View className="flex-row gap-3">
              {step === 2 && (
                <TouchableOpacity
                  className="flex-1 bg-gray-100 py-4 rounded-full items-center border border-gray-200"
                  onPress={handleBack}
                  disabled={isLoading}
                >
                  <Text className="text-gray-600 text-base font-semibold">Back</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                className={`flex-1 py-4 rounded-full items-center flex-row justify-center ${step === 1
                  ? (!selectedReason || (selectedReason === "other" && !customReason.trim()))
                    ? "bg-gray-300 mt-5"
                    : "bg-red-500 mt-5"
                  : "bg-red-500"
                  }`}
                onPress={handleNext}
                disabled={isLoading || (step === 1 && (!selectedReason || (selectedReason === "other" && !customReason.trim())))}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text className="text-white text-base font-semibold">
                    {step === 1 ? "Continue" : "Yes, Cancel Delivery"}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

// -------------------- Main Component --------------------
export default function TrackingDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { deliveryId } = params;

  const { data: userData }: any = useGetUserQuery();
  const currentUser = userData?.user;
  const isCustomer = currentUser?.userType === "customer";
  const userId = currentUser?._id;

  const {
    data: deliveryData,
    isLoading: isLoadingDelivery,
    refetch: refetchDelivery,
  } = useGetTrackDeliveryQuery(deliveryId as string, {
    skip: !deliveryId,
    pollingInterval: 10000,
  });

  const delivery = deliveryData?.data?.tracking;

  const {
    data: confirmationData,
    isLoading: isLoadingConfirmation,
    refetch: refetchConfirmation,
  } = useGetDeliveryConfirmationStatusQuery(deliveryId as string, {
    skip: !deliveryId,
  });

  const [cancelDelivery, { isLoading: isCancelling }] = useCancelDeliveryMutation();

  // Modal states
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [packageTypesModalVisible, setPackageTypesModalVisible] = useState(false);
  const [allPackageTypes, setAllPackageTypes] = useState<string[]>([]);

  // ✅ Success Modal for copy and cancellation
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const confirmationStatus = confirmationData?.data?.delivery?.confirmation;
  const mergedDelivery = delivery
    ? {
        ...delivery,
        confirmation: confirmationStatus || delivery.confirmation || {
          customerConfirmed: false,
          partnerConfirmed: false,
          confirmationAttempts: 0,
        },
      }
    : null;

  const isLoading = isLoadingDelivery || isLoadingConfirmation;

  const refetchAll = useCallback(async () => {
    await Promise.all([refetchDelivery(), refetchConfirmation()]);
  }, [refetchDelivery, refetchConfirmation]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await refetchAll();
    } catch (error) {
      console.error("Refresh error:", error);
    } finally {
      setIsRefreshing(false);
    }
  }, [refetchAll]);

  // ✅ Copy to clipboard with success modal
  const copyToClipboard = (text: string, message: string = "Copied to clipboard!") => {
    Clipboard.setString(text);
    setSuccessMessage(message);
    setSuccessModalVisible(true);
  };

  const resetCancelModal = () => setShowCancelModal(false);

  // ✅ Handle cancel success with modal
  const handleCancelDelivery = async (finalReason: string) => {
    try {
      await cancelDelivery({
        deliveryId: deliveryId as string,
        reason: finalReason,
        userId,
      }).unwrap();
      setSuccessMessage("Delivery cancelled successfully");
      setSuccessModalVisible(true);
      resetCancelModal();
      handleRefresh();
    } catch (error: any) {
      Alert.alert("Error", error.data?.message || "Failed to cancel delivery");
    }
  };

  const showCancellationConfirmation = () => setShowCancelModal(true);

  const handleCall = (phoneNumber: string, name: string) => {
    if (!phoneNumber) return;
    Alert.alert(
      `Call ${name}`,
      `Would you like to call ${name} at ${formatPhoneNumber(phoneNumber)}?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Call", onPress: () => Linking.openURL(`tel:${phoneNumber}`) },
      ]
    );
  };

  const handleShowAllPackageTypes = () => {
    if (!mergedDelivery?.package?.type) return;
    const types = getAllPackageTypes(mergedDelivery.package.type);
    if (types.length > 1) {
      setAllPackageTypes(types);
      setPackageTypesModalVisible(true);
    }
  };

  const getTimelineEvents = () => {
    if (!mergedDelivery?.timeline) return [];
    const activeStatuses = ["request_accepted", "picked_up", "in_transit", "delivered"];
    const filteredTimeline = mergedDelivery.timeline
      .filter((event: any) => activeStatuses.includes(event.status))
      .sort((a: any, b: any) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    const statusOrder = ["request_accepted", "picked_up", "in_transit", "delivered"];
    return statusOrder.map((status) => {
      const event = filteredTimeline.find((e: any) => e.status === status);
      let title = "";
      let location = "";
      switch (status) {
        case "request_accepted":
          title = "Request Accepted";
          location = "Delivery partner has accepted the request";
          break;
        case "picked_up":
          title = "Package Picked Up";
          location = "Package collected from pickup location";
          break;
        case "in_transit":
          title = "In Transit";
          location = "On the way to delivery location";
          break;
        case "delivered":
          title = "Delivered";
          location = mergedDelivery?.delivery?.address || "Delivery Location";
          break;
      }
      return {
        id: status,
        title,
        location,
        time: event?.timestamp ? formatTime(event.timestamp) : "",
        completed: !!event?.timestamp,
        status,
      };
    });
  };

  const renderCustomerActions = () => {
    if (!isCustomer || !mergedDelivery) return null;
    const status = mergedDelivery.status;
    const canCancel = status === "pending" || status === "request_accepted";
    if (canCancel) {
      return (
        <View className="px-4 mb-4">
          <TouchableOpacity
            className="bg-red-500 py-3.5 rounded-full items-center justify-center flex-row gap-2"
            onPress={showCancellationConfirmation}
            disabled={isCancelling}
          >
            <Text className="text-white text-base font-semibold">Cancel Delivery</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return null;
  };

  const timelineEvents = getTimelineEvents();

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#0052CC" />
          <Text className="text-sm text-gray-500 mt-3">Loading delivery details...</Text>
        </View>
      </SafeAreaView>
    );
  }


  const rawPackageType = mergedDelivery.package?.type;
  const packageIcon = getPackageIcon(rawPackageType);
  const displayPackageType = getDisplayPackageType(rawPackageType);
  const multipleTypes = hasMultipleTypes(rawPackageType);
  const trackingId = mergedDelivery.trackingId;

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-row justify-between items-center px-4 pt-3 pb-1">
        <TouchableOpacity onPress={() => router.push("/(tabs)/deliveries")} className="flex-row items-center mb-4">
          <Ionicons name="arrow-back-outline" size={24} color="#242526" />
          <Text className="text-lg font-normal text-[#242526] ml-1">Back</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} colors={["#0052CC"]} tintColor="#0052CC" />}
      >
        <View className="px-4 pb-4 pt-2">
          <Text className="text-2xl font-bold text-black mb-2 font-inter-bold">Tracking Details</Text>
          <Text className="text-[14px] text-gray-500 leading-5 font-inter-regular">
            Track your delivery progress and other information.
          </Text>
        </View>

        {/* Package Card */}
        <View className="px-4 pt-2">
          <View className="flex-row border-b border-gray-200 mb-4 pb-4">
            <View className="flex-row flex-1 items-center">
              <View className="mr-3 bg-[#fcf1e8] p-2 rounded-full">
                {packageIcon ? (
                  <Image source={packageIcon} className="w-12 h-12" resizeMode="contain" />
                ) : (
                  <Ionicons name="cube-outline" size={32} color="#9CA3AF" />
                )}
              </View>
              <View className="flex-1">
                <View className="flex-row items-center gap-1">
                  <Text className="text-sm font-bold text-black capitalize">{displayPackageType}</Text>
                  {multipleTypes && (
                    <TouchableOpacity onPress={handleShowAllPackageTypes}>
                      <Ionicons name="information-circle-outline" size={18} color="#6B7280" />
                    </TouchableOpacity>
                  )}
                </View>
                <View className="flex-row items-center">
                  <Text className="text-base text-gray-500">Tracking ID: #{trackingId || "N/A"}</Text>
                </View>
              </View>
            </View>
            {["request_accepted", "picked_up", "in_transit"].includes(mergedDelivery.status) && (
              <View>
              <TouchableOpacity
                className="ml-2 mr-3 bg-[#f4f4f4] p-2 rounded-full"
                onPress={() => router.push("/profile/help-support")}
              >
                <AntDesign name="customer-service" size={18} color="#1969fe" />
              </TouchableOpacity>
              </View>
            )}
          </View>
        </View>

        {/* Sender & Receiver */}
        <View className="mx-4">
          <View className="flex-row mb-4">
            <View className="flex-1">
              <Text className="text-sm font-light text-gray-500 mb-1">From</Text>
              <Text className="text-sm font-bold text-black mb-1">Sender</Text>
              <Text className="text-xs text-gray-500">
                {mergedDelivery.pickup?.contactName ||
                  `${mergedDelivery.customer?.firstName || ""} ${mergedDelivery.customer?.lastName || ""}`.trim() ||
                  "N/A"}
              </Text>
              <TouchableOpacity onPress={() => handleCall(mergedDelivery.pickup?.contactPhone || mergedDelivery.customer?.phone, "Sender")}>
                <Text className="text-xs text-blue-500 mt-1">
                  {formatPhoneNumber(mergedDelivery.pickup?.contactPhone || mergedDelivery.customer?.phone)}
                </Text>
              </TouchableOpacity>
            </View>
            <View className="flex-1 border-l-[1px] border-gray-300 pl-2">
              <Text className="text-sm font-semibold text-gray-500 mb-1">To</Text>
              <Text className="text-sm font-bold text-black mb-1">Receiver</Text>
              <Text className="text-xs text-gray-500">
                {mergedDelivery.delivery?.contactName || "Receiver"}
              </Text>
              <TouchableOpacity onPress={() => handleCall(mergedDelivery.delivery?.contactPhone, "Receiver")}>
                <Text className="text-xs text-blue-500 mt-1">
                  {formatPhoneNumber(mergedDelivery.delivery?.contactPhone)}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Delivery Type & Status */}
          <View className="flex-row mb-4">
            <View className="flex-1">
              <Text className="text-base font-semibold text-gray-700 mb-1">Delivery Type</Text>
              <Text className="text-sm font-medium text-gray-500 capitalize">{mergedDelivery.deliveryType} Delivery</Text>
            </View>
            <View className="flex-1 border-l-[1px] border-gray-300 pl-2">
              <Text className="text-base font-semibold text-gray-700 mb-1">Status</Text>
              <View
                style={{ backgroundColor: DELIVERY_STATUS[mergedDelivery.status]?.bgColor || "#F3F4F6" }}
                className="self-start px-3 py-1 rounded-full"
              >
                <Text style={{ color: DELIVERY_STATUS[mergedDelivery.status]?.color || "#6B7280" }} className="text-xs font-medium">
                  {DELIVERY_STATUS[mergedDelivery.status]?.text || mergedDelivery.status}
                </Text>
              </View>
            </View>
          </View>

          {/* Delivery Code (if active) */}
          {mergedDelivery.deliveryCode && mergedDelivery.status === "in_transit" && (
            <View className="mb-4 flex-row justify-between items-center pt-3">
              <View className="flex-1">
                <Text className="text-xs font-semibold text-gray-800 mb-1">Delivery Code (Active)</Text>
                <View className="flex-row justify-between mt-1 items-end relative">
                  <Text className="text-3xl font-bold text-[#1969fe]">{mergedDelivery.deliveryCode}</Text>
                  <TouchableOpacity
                    onPress={() => copyToClipboard(mergedDelivery.deliveryCode, "Delivery code copied!")}
                    className="bg-blue-100 p-2 rounded-full absolute right-0 top-0"
                  >
                    <Ionicons name="copy-outline" size={16} color="#1969fe" />
                  </TouchableOpacity>
                </View>
                <Text className="text-xs text-blue-700 mt-2">
                  Share this 5-digit code with your delivery partner to confirm delivery only when you have confirmed your package.
                </Text>
              </View>
            </View>
          )}

          {/* ✅ Improved Delivery Partner Section */}
          {mergedDelivery.deliveryPartner && (
            <View className="mt-2 flex-row justify-between items-center pt-4 border-t border-gray-200">
              <TouchableOpacity
                className="flex-row justify-between items-center p-2 border-gray-200 rounded-full border flex-1"
                activeOpacity={0.7}
                onPress={() => {
                  const partner = mergedDelivery.deliveryPartner;
                  if (partner?._id) {
                    const driverId = partner._id;
                    const driverName = `${partner.firstName || ""} ${partner.lastName || ""}`.trim();
                    const driverPhone = partner.phone;
                    const driverAvatar = partner.avatar?.url || "";
                    const route = mergedDelivery.status === "delivered"
                      ? "/others/about-driver-with-rating"
                      : "/others/about-driver";
                    router.push({
                      pathname: route,
                      params: { deliveryId: deliveryId as string, driverId, driverName, driverPhone, driverAvatar },
                    });
                  }
                }}
              >
                <View className="flex-row items-center gap-3 flex-1">
                  <View className="w-12 h-12 rounded-full bg-gray-100 items-center justify-center overflow-hidden">
                    {mergedDelivery.deliveryPartner.avatar?.url ? (
                      <Image source={{ uri: mergedDelivery.deliveryPartner.avatar.url }} className="w-full h-full" />
                    ) : (
                      <Ionicons name="person-circle" size={44} color="#0052CC" />
                    )}
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-black">
                      {mergedDelivery.deliveryPartner.firstName} {mergedDelivery.deliveryPartner.lastName}
                    </Text>
                    {/* {!["delivered", "cancelled"].includes(mergedDelivery.status) && (
                      <TouchableOpacity
                        onPress={(e) => {
                          e.stopPropagation();
                          handleCall(mergedDelivery.deliveryPartner.phone, mergedDelivery.deliveryPartner.firstName);
                        }}
                      >
                        <Text className="text-xs text-[#1969fe] mt-1 underline">
                          {formatPhoneNumber(mergedDelivery.deliveryPartner.phone)}
                        </Text>
                      </TouchableOpacity>
                    )} */}
                    <Text className="text-xs text-gray-400 mt-0.5">
                      {mergedDelivery.status === "delivered"
                        ? "Tap to rate driver"
                        : mergedDelivery.status === "cancelled"
                        ? "Delivery cancelled"
                        : "Tap to view driver details"}
                    </Text>
                  </View>
                </View>
                <View className="flex-row gap-2 items-center">
                  {!["delivered", "cancelled"].includes(mergedDelivery.status) && (
                    <TouchableOpacity
                      className="bg-[#1969fe] w-10 h-10 rounded-full justify-center items-center"
                      onPress={(e) => {
                        e.stopPropagation();
                        handleCall(mergedDelivery.deliveryPartner.phone, mergedDelivery.deliveryPartner.firstName);
                      }}
                    >
                      <Ionicons name="call" size={20} color="#FFFFFF" />
                    </TouchableOpacity>
                  )}
                  <View className="w-8 h-8 rounded-full bg-gray-100 items-center justify-center">
                    <Ionicons name="chevron-forward" size={20} color="#777777" />
                  </View>
                </View>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Timeline */}
        {timelineEvents.length > 0 && (
          <View className="mx-4 py-4 border-t-[1px] border-gray-300 mt-4">
            <Text className="text-base font-bold text-black mb-4">Delivery Timeline</Text>
            <View className="mb-6">
              {timelineEvents.map((event, idx) => (
                <View key={event.id} className="flex-row">
                  <View className="w-8 items-center mr-3">
                    <View className="bg-gray-200 rounded-full p-[2px]">
                      <View className={`w-2 h-2 rounded-full border-3 border-white ${event.completed ? "bg-[#1969fe]" : "bg-gray-300"}`} />
                    </View>
                    {idx !== timelineEvents.length - 1 && (
                      <View className={`w-0.5 flex-1 ${timelineEvents[idx + 1]?.completed ? "bg-[#1969fe]" : "bg-gray-300"}`} />
                    )}
                  </View>
                  <View className="flex-1 mb-6">
                    <View className="flex-row justify-between items-start">
                      <Text className={`text-sm font-semibold ${event.completed ? "text-black" : "text-gray-400"}`}>
                        {event.title}
                      </Text>
                      {event.time && <Text className="text-xs text-gray-500 font-medium">{event.time}</Text>}
                    </View>
                    {event.location && (
                      <Text className={`text-xs mt-1 ${event.completed ? "text-gray-500" : "text-gray-400"}`}>
                        {event.location}
                      </Text>
                    )}
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {renderCustomerActions()}
      </ScrollView>

      {/* Cancel Delivery Modal */}
      <CancelDeliveryModal
        visible={showCancelModal}
        onClose={resetCancelModal}
        onConfirm={handleCancelDelivery}
        isLoading={isCancelling}
        deliveryId={trackingId as string}
      />

      {/* Package Types Info Modal */}
      <Modal
        visible={packageTypesModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPackageTypesModalVisible(false)}
      >
        <View className="flex-1 justify-center items-center bg-black/50 px-4">
          <View className="bg-white rounded-2xl p-6 w-full max-w-sm">
            <TouchableOpacity className="items-end" onPress={() => setPackageTypesModalVisible(false)}>
              <Ionicons name="close" size={24} color="gray" />
            </TouchableOpacity>
            <View className="items-center mb-4">
              <Image source={packageIconx} className="w-16 h-16" resizeMode="contain" />
              <Text className="text-xl font-bold text-black mt-2 text-center">Package Contents</Text>
            </View>
            <View className="bg-gray-50 p-4 rounded-lg mb-4">
              {allPackageTypes.map((type, idx) => (
                <View key={idx} className="flex-row items-center mb-2 last:mb-0">
                  <Ionicons name="checkmark-circle" size={18} color="#10B981" />
                  <Text className="ml-2 text-gray-700 capitalize">{type}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      {/* ✅ Success Modal (replaces Alert for copy & cancellation) */}
      <Modal
        visible={successModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSuccessModalVisible(false)}
      >
        <View className="flex-1 justify-center items-center bg-black/50 px-4">
          <View className="bg-white rounded-2xl p-6 w-full max-w-sm items-center">
            <View className="w-16 h-16 bg-green-100 rounded-full items-center justify-center mb-4">
              <Ionicons name="checkmark-circle" size={32} color="#10B981" />
            </View>
            <Text className="text-lg font-bold text-gray-800 text-center mb-2">Success</Text>
            <Text className="text-sm text-gray-600 text-center mb-6">{successMessage}</Text>
            <TouchableOpacity
              className="bg-[#1969fe] py-3 px-6 rounded-full"
              onPress={() => setSuccessModalVisible(false)}
            >
              <Text className="text-white font-semibold">OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}