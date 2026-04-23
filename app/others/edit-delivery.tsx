import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Image
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  useGetDeliveryByIdQuery,
  useEditDeliveryMutation,
} from "@/redux/features/deliveryApi/deliveryApi";
import GoogleMapsWebView from "@/components/locationPickerModal/GoogleMapsWebView";
import { useGetUserQuery } from "@/redux/api/apiSlice";

import flag from '../../assets/images/nigeria.png'

export default function EditDeliveryScreen() {
  const navigation = useNavigation();
  const { deliveryId } = useLocalSearchParams();

  // Fetch user data to check addresses
  const { data: userResponse, isLoading: loadingUser } = useGetUserQuery();
  const userData = userResponse?.user;
  const hasAddress = userData?.addresses && userData.addresses.length > 0;

  // Fetch delivery data
  const {
    data: deliveryData,
    isLoading: isLoadingDelivery,
    error: fetchError,
    refetch,
  } = useGetDeliveryByIdQuery(deliveryId as string);

  const [editDelivery, { isLoading: isUpdating }] = useEditDeliveryMutation();

  // Form states
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [senderName, setSenderName] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [receiverName, setReceiverName] = useState("");
  const [receiverPhone, setReceiverPhone] = useState("");

  // Location states
  const [pickupAddress, setPickupAddress] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [pickupLocation, setPickupLocation] = useState({ lat: 4.8156, lng: 7.0498 });
  const [deliveryLocation, setDeliveryLocation] = useState({ lat: 4.8381, lng: 7.0106 });

  // Distance state
  const [distance, setDistance] = useState<number | null>(null);

  // Modal states
  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [locationType, setLocationType] = useState<"pickup" | "delivery">("pickup");

  // Custom alert modal state
  const [alertModal, setAlertModal] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info' as 'success' | 'error' | 'info',
    onConfirm: undefined as (() => void) | undefined,
    showCancel: false,
  });

  // Package types list – ideally fetched from API, but for now use the same as creation screens
  const packageTypes = [
    { value: "document", label: "Document" },
    { value: "food", label: "Food" },
    { value: "clothes", label: "Clothes" },
    { value: "books", label: "Books" },
    { value: "medicine", label: "Medicine" },
    { value: "electronics", label: "Electronics" },
    { value: "other", label: "Other" },
  ];

  const showAlert = (params: {
    title: string;
    message: string;
    type?: 'success' | 'error' | 'info';
    onConfirm?: () => void;
    showCancel?: boolean;
  }) => {
    setAlertModal({
      visible: true,
      title: params.title,
      message: params.message,
      type: params.type || 'info',
      onConfirm: params.onConfirm,
      showCancel: params.showCancel || false,
    });
  };

  const hideAlert = () => setAlertModal(prev => ({ ...prev, visible: false }));

  // Load delivery data into form
  useEffect(() => {
    if (deliveryData?.data?.delivery) {
      const delivery = deliveryData.data.delivery;

      const storedType = delivery.package?.type || "";
      const typeArray = storedType ? storedType.split(",") : [];
      setSelectedTypes(typeArray);

      setPickupAddress(delivery.pickup?.address || "");
      setPickupLocation({
        lat: delivery.pickup?.location?.coordinates[1] || 0,
        lng: delivery.pickup?.location?.coordinates[0] || 0,
      });
      setSenderName(delivery.pickup?.contactName || "");
      // Phone stored as digits, so no need to format
      setSenderPhone(delivery.pickup?.contactPhone || "");

      setDeliveryAddress(delivery.delivery?.address || "");
      setDeliveryLocation({
        lat: delivery.delivery?.location?.coordinates[1] || 0,
        lng: delivery.delivery?.location?.coordinates[0] || 0,
      });
      setReceiverName(delivery.delivery?.contactName || "");
      setReceiverPhone(delivery.delivery?.contactPhone || "");

      setDistance(delivery.distance || null);
    }
  }, [deliveryData]);

  // Handle fetch error
  useEffect(() => {
    if (fetchError) {
      showAlert({
        title: "Error",
        message: "Failed to load delivery details. Please try again.",
        type: "error",
        onConfirm: () => router.back(),
      });
    }
  }, [fetchError]);

  // Calculate distance whenever both locations are available
  useEffect(() => {
    if (
      pickupLocation.lat &&
      pickupLocation.lng &&
      deliveryLocation.lat &&
      deliveryLocation.lng
    ) {
      calculateDistance();
    }
  }, [pickupLocation, deliveryLocation]);

  const calculateDistance = () => {
    const toRadians = (degrees: number) => degrees * (Math.PI / 180);
    const lat1 = pickupLocation.lat;
    const lon1 = pickupLocation.lng;
    const lat2 = deliveryLocation.lat;
    const lon2 = deliveryLocation.lng;

    const R = 6371;
    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const calculatedDistance = R * c;

    setDistance(parseFloat(calculatedDistance.toFixed(2)));
  };

  const handleSelectLocation = (type: "pickup" | "delivery") => {
    setLocationType(type);
    setLocationModalVisible(true);
  };

  const handleLocationSelect = (locationData: {
    address: string;
    coordinates: [number, number];
    location: { lat: number; lng: number };
  }) => {
    if (locationType === "pickup") {
      setPickupAddress(locationData.address);
      setPickupLocation(locationData.location);
    } else {
      setDeliveryAddress(locationData.address);
      setDeliveryLocation(locationData.location);
    }
    setLocationModalVisible(false);
  };

  const togglePackageType = (typeValue: string) => {
    setSelectedTypes((prev) =>
      prev.includes(typeValue)
        ? prev.filter((t) => t !== typeValue)
        : [...prev, typeValue]
    );
  };

  // Simplified phone handlers – only digits, max 11
  const handlePhoneChange = (text: string, setter: (value: string) => void) => {
    const digits = text.replace(/\D/g, "").slice(0, 11);
    setter(digits);
  };

  const handleUpdateDelivery = async () => {
    // Validate locations
    if (!pickupAddress || (pickupLocation.lat === 0 && pickupLocation.lng === 0)) {
      showAlert({ title: "Error", message: "Please select a pickup location", type: "error" });
      return;
    }
    if (!deliveryAddress || (deliveryLocation.lat === 0 && deliveryLocation.lng === 0)) {
      showAlert({ title: "Error", message: "Please select a delivery location", type: "error" });
      return;
    }

    // Validate required fields
    if (
      !senderName.trim() ||
      !senderPhone.trim() ||
      !receiverName.trim() ||
      !receiverPhone.trim()
    ) {
      showAlert({ title: "Error", message: "Please fill in all required fields", type: "error" });
      return;
    }

    // Validate phone numbers – must be exactly 11 digits
    if (senderPhone.length !== 11) {
      showAlert({ title: "Error", message: "Sender phone number must be exactly 11 digits", type: "error" });
      return;
    }
    if (receiverPhone.length !== 11) {
      showAlert({ title: "Error", message: "Receiver phone number must be exactly 11 digits", type: "error" });
      return;
    }

    // Validate at least one package type selected
    if (selectedTypes.length === 0) {
      showAlert({ title: "Error", message: "Please select at least one package type", type: "error" });
      return;
    }

    try {
      const updateData = {
        package: {
          type: selectedTypes.join(","),
          images: [],
        },
        pickup: {
          address: pickupAddress,
          location: {
            type: "Point",
            coordinates: [pickupLocation.lng, pickupLocation.lat],
          },
          contactName: senderName,
          contactPhone: senderPhone, // already digits
          instructions: "",
        },
        delivery: {
          address: deliveryAddress,
          location: {
            type: "Point",
            coordinates: [deliveryLocation.lng, deliveryLocation.lat],
          },
          contactName: receiverName,
          contactPhone: receiverPhone, // already digits
          instructions: "",
        },
      };

      const response = await editDelivery({
        deliveryId: deliveryId as string,
        data: updateData,
      }).unwrap();

      await refetch()

      if (response.success) {
        router.push({
          pathname: "/others/choose-type",
          params: {
            deliveryId: deliveryId as string,
            distance: distance,
          },
        });
      }
    } catch (err: any) {
      console.error("Edit delivery error:", err);
      showAlert({
        title: "Error",
        message: err.data?.message || "Failed to update delivery. Please try again.",
        type: "error",
      });
    }
  };

  if (isLoadingDelivery || loadingUser) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#0052CC" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-row justify-between items-center px-4 py-3">
        <View className="flex-row items-center">
          <TouchableOpacity onPress={() => navigation.goBack()} className="mr-3">
            <Ionicons name="arrow-back-outline" size={24} color="#000" />
          </TouchableOpacity>
          <Text className="text-lg font-bold text-black">Edit Delivery</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          className="flex-1"
          keyboardShouldPersistTaps="handled"
        >
          {/* Header with Refetch Icon */}
          <View className="px-4 py-2">
            <View className="bg-blue-50 p-3 rounded-lg flex-row justify-between items-center">
              <Text className="text-sm text-[#1969fe] font-medium">
                Editing Delivery #{deliveryData?.data?.delivery?.trackingId}
              </Text>
              {isLoadingDelivery && <ActivityIndicator size="small" color="#1969fe" />}
            </View>
          </View>

          {/* Description */}
          <View className="px-4 py-3">
            <Text className="text-gray-500 text-sm leading-5">
              Update your delivery details below. Changes will be applied immediately.
            </Text>
          </View>

          {/* Address missing banner */}
          {!hasAddress && (
            <View className="mx-4 mb-4 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
              <View className="flex-row items-center">
                <Ionicons name="warning-outline" size={20} color="#B45309" />
                <Text className="text-yellow-800 text-sm ml-2 flex-1">
                  You haven't added an address yet. Please add an address to continue.
                </Text>
              </View>
              <TouchableOpacity
                className="mt-2 self-start"
                onPress={() => router.push("/profile/saved-addresses")} // adjust route as needed
              >
                <Text className="text-blue-600 font-semibold text-sm">Go to Addresses →</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Pickup Section */}
          <View className="px-4 my-3">
            <View className="flex-row items-center mb-2">
              <Ionicons name="location" size={20} color="#0052CC" />
              <Text className="ml-2 text-sm font-semibold text-black">Pickup</Text>
            </View>
            <TouchableOpacity
              className="flex-row items-center border border-gray-300 rounded-lg px-3 py-3"
              onPress={() => handleSelectLocation("pickup")}
            >
              <Ionicons name="location-outline" size={20} color="#000" />
              <View className="flex-1 ml-2">
                <Text className="text-sm text-black">
                  {pickupAddress || "Select pickup location"}
                </Text>
                <Text className="text-xs text-gray-500 mt-1">Tap to change location</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#6B7280" />
            </TouchableOpacity>
          </View>

          {/* Dropoff Section */}
          <View className="px-4 my-3">
            <View className="flex-row items-center mb-2">
              <Ionicons name="location" size={20} color="#6B7280" />
              <Text className="ml-2 text-sm font-semibold text-black">Dropoff</Text>
            </View>
            <TouchableOpacity
              className="flex-row items-center border border-gray-300 rounded-lg px-3 py-3"
              onPress={() => handleSelectLocation("delivery")}
            >
              <Ionicons name="location-outline" size={20} color="#000" />
              <View className="flex-1 ml-2">
                <Text className="text-sm text-black">
                  {deliveryAddress || "Select delivery location"}
                </Text>
                <Text className="text-xs text-gray-500 mt-1">Tap to change location</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#6B7280" />
            </TouchableOpacity>
          </View>

          {/* Distance Display */}
          {distance !== null && (
            <View className="px-4 my-2">
              <View className="bg-blue-50 p-3 rounded-lg flex-row items-center">
                <Ionicons name="map-outline" size={20} color="#1969fe" />
                <Text className="ml-2 text-sm text-[#1969fe]">Distance: {distance} km</Text>
              </View>
            </View>
          )}

          {/* What's in the package – Multi‑select chips */}
          <View className="px-4 my-4">
            <Text className="text-sm font-bold text-black">What's in the package?</Text>
            <Text className="text-xs text-gray-500 mb-3">Select as many that applies</Text>
            <View className="flex-row flex-wrap gap-2">
              {packageTypes.map((type) => (
                <TouchableOpacity
                  key={type.value}
                  className={`px-3 py-2 rounded-full border ${selectedTypes.includes(type.value)
                    ? "bg-[#1969fe] border-[#1969fe]"
                    : "bg-gray-50 border-gray-300"
                    }`}
                  onPress={() => togglePackageType(type.value)}
                >
                  <Text
                    className={`text-xs font-semibold ${selectedTypes.includes(type.value) ? "text-white" : "text-gray-500"
                      }`}
                  >
                    {type.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {selectedTypes.length === 0 && (
              <Text className="text-xs text-red-500 mt-2">
                Please select at least one package type
              </Text>
            )}
          </View>

          {/* Sender Information */}
          <View className="px-4 my-3">
            <Text className="text-sm font-bold text-black">Sender's Information</Text>

            <View className="mb-3 mt-2">
              <Text className="text-xs font-semibold text-black mb-1">Full Name *</Text>
              <TextInput
                className="border border-gray-300 rounded-lg px-3 py-3 text-sm text-black"
                value={senderName}
                onChangeText={setSenderName}
                placeholder="Enter sender name"
                placeholderTextColor="#9CA3AF"
              />
            </View>

            <View className="mb-3">
              <Text className="text-xs font-semibold text-black mb-1">Phone Number *</Text>
              <View className="flex-row items-center border border-gray-300 rounded-lg">
                <Image
                  source={flag}
                  className="w-4 h-4 ml-2"
                  resizeMode="contain"
                />
                <TextInput
                  className="flex-1 px-3 py-3 text-sm text-black"
                  value={senderPhone}
                  onChangeText={(text) => handlePhoneChange(text, setSenderPhone)}
                  placeholder="Enter phone number"
                  keyboardType="phone-pad"
                  placeholderTextColor="#9CA3AF"
                />
              </View>
            </View>
          </View>

          {/* Receiver Information */}
          <View className="px-4 my-3">
            <Text className="text-sm font-bold text-black">Receiver's Information</Text>

            <View className="mb-3 mt-2">
              <Text className="text-xs font-semibold text-black mb-1">Full Name *</Text>
              <TextInput
                className="border border-gray-300 rounded-lg px-3 py-3 text-sm text-black"
                value={receiverName}
                onChangeText={setReceiverName}
                placeholder="Enter receiver's full name"
                placeholderTextColor="#9CA3AF"
              />
            </View>

            <View className="mb-3">
              <Text className="text-xs font-semibold text-black mb-1">Phone Number *</Text>
              <View className="flex-row items-center border border-gray-300 rounded-lg">
                <Image
                  source={flag}
                  className="w-4 h-4 ml-2"
                  resizeMode="contain"
                />
                <TextInput
                  className="flex-1 px-3 py-3 text-sm text-black"
                  value={receiverPhone}
                  onChangeText={(text) => handlePhoneChange(text, setReceiverPhone)}
                  placeholder="Enter receiver's phone number"
                  keyboardType="phone-pad"
                  placeholderTextColor="#9CA3AF"
                />
              </View>
            </View>
          </View>

          {/* Update Button - hidden if no address */}
          {hasAddress && (
            <TouchableOpacity
              className={`mx-4 my-8 py-4 rounded-full items-center ${isUpdating ? "bg-blue-300" : "bg-blue-600"
                }`}
              onPress={handleUpdateDelivery}
              disabled={isUpdating}
            >
              {isUpdating ? (
                <View className="flex-row items-center">
                  <ActivityIndicator color="#FFFFFF" />
                  <Text className="text-white text-base font-semibold ml-2">Updating...</Text>
                </View>
              ) : (
                <Text className="text-white text-base font-semibold">Update Delivery</Text>
              )}
            </TouchableOpacity>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Google Maps WebView */}
      {locationModalVisible && (
        <GoogleMapsWebView
          visible={locationModalVisible}
          onClose={() => setLocationModalVisible(false)}
          onLocationSelect={handleLocationSelect}
          initialCoordinates={locationType === "pickup" ? pickupLocation : deliveryLocation}
        />
      )}

      {/* Custom Alert Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={alertModal.visible}
        onRequestClose={hideAlert}
      >
        <View className="flex-1 justify-center items-center bg-black/50">
          <View className="bg-white rounded-2xl p-6 w-4/5 max-w-sm">
            <View className="items-center mb-4">
              <View
                className="w-16 h-16 rounded-full items-center justify-center mb-3"
                style={{
                  backgroundColor:
                    alertModal.type === 'success'
                      ? '#D1FAE5'
                      : alertModal.type === 'error'
                        ? '#FEE2E2'
                        : '#DBEAFE',
                }}
              >
                <Ionicons
                  name={
                    alertModal.type === 'success'
                      ? 'checkmark-circle'
                      : alertModal.type === 'error'
                        ? 'close-circle'
                        : 'information-circle'
                  }
                  size={40}
                  color={
                    alertModal.type === 'success'
                      ? '#10B981'
                      : alertModal.type === 'error'
                        ? '#EF4444'
                        : '#3B82F6'
                  }
                />
              </View>
              <Text className="text-xl font-bold text-black text-center">
                {alertModal.title}
              </Text>
              <Text className="text-sm text-gray-500 text-center mt-2 leading-5">
                {alertModal.message}
              </Text>
            </View>

            <View className="flex-row gap-3">
              {alertModal.showCancel && (
                <TouchableOpacity
                  className="flex-1 bg-gray-200 py-3 rounded-lg items-center"
                  onPress={hideAlert}
                >
                  <Text className="text-gray-700 font-semibold">Cancel</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                className={`flex-1 py-3 rounded-lg items-center ${alertModal.showCancel ? 'bg-[#1969fe]' : 'bg-blue-600 w-full'
                  }`}
                onPress={() => {
                  hideAlert();
                  if (alertModal.onConfirm) alertModal.onConfirm();
                }}
              >
                <Text className="text-white font-semibold">OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}