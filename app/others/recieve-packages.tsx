import { useEffect, useState } from "react";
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
import { router } from "expo-router";
import { useCreateDeliveryMutation } from "@/redux/features/deliveryApi/deliveryApi";
import { Ionicons } from "@expo/vector-icons";
import { useGetUserQuery } from "@/redux/api/apiSlice";
import { useGetPackageTypesQuery } from "@/redux/features/packageTypes/packageTypesApi";
import GoogleMapsWebView from "@/components/locationPickerModal/GoogleMapsWebView";

import flag from '../../assets/images/nigeria.png'

export default function RecievePackageScreen() {
  const navigation = useNavigation();
  const [createDelivery, { isLoading: isCreatingDelivery, error }] = useCreateDeliveryMutation();
  const { data: userResponse, isLoading: loadingUser }: any = useGetUserQuery();
  const { data: packageTypesData, isLoading: loadingPackageTypes } = useGetPackageTypesQuery({});

  const packageTypes = packageTypesData?.data;

  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [useAccountInfo, setUseAccountInfo] = useState(true);
  const [senderName, setSenderName] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [receiverName, setReceiverName] = useState("");
  const [receiverPhone, setReceiverPhone] = useState("");

  // Location states
  const [pickupAddress, setPickupAddress] = useState("Tap to select pickup address");
  const [deliveryAddress, setDeliveryAddress] = useState("Tap to select delivery address");
  const [pickupLocation, setPickupLocation] = useState({ lat: 4.8156, lng: 7.0498 });
  const [deliveryLocation, setDeliveryLocation] = useState({ lat: 4.8381, lng: 7.0106 });
  const [distance, setDistance] = useState<number | null>(null);

  // Modal states
  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [locationType, setLocationType] = useState<'pickup' | 'delivery'>('pickup');

  const [alertModal, setAlertModal] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info' as 'success' | 'error' | 'info',
    onConfirm: undefined as (() => void) | undefined,
    showCancel: false,
  });

  const userData = userResponse?.user;
  const hasAddress = userData?.addresses && userData.addresses.length > 0;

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

  // Auto-fill sender info
  useEffect(() => {
    if (useAccountInfo && userData) {
      const fullName = `${userData.firstName || ''} ${userData.lastName || ''}`.trim();
      const phone = userData.phone || '';
      setSenderName(fullName);
      setSenderPhone(phone);
    }
  }, [useAccountInfo, userData]);

  // Handle errors
  useEffect(() => {
    if (error) {
      showAlert({
        title: "Error",
        message: "Failed to create delivery. Please try again.",
        type: "error",
      });
    }
  }, [error]);

  // Calculate distance
  useEffect(() => {
    if (pickupLocation && deliveryLocation) {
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
      Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const calculatedDistance = R * c;
    setDistance(parseFloat(calculatedDistance.toFixed(2)));
  };

  const handleSelectLocation = (type: 'pickup' | 'delivery') => {
    setLocationType(type);
    setLocationModalVisible(true);
  };

  const handleLocationSelect = (locationData: {
    address: string;
    coordinates: [number, number];
    location: { lat: number; lng: number };
  }) => {
    if (locationType === 'pickup') {
      setPickupAddress(locationData.address);
      setPickupLocation(locationData.location);
    } else {
      setDeliveryAddress(locationData.address);
      setDeliveryLocation(locationData.location);
    }
    setLocationModalVisible(false);
  };

  const togglePackageType = (typeValue: string) => {
    setSelectedTypes(prev =>
      prev.includes(typeValue)
        ? prev.filter(t => t !== typeValue)
        : [...prev, typeValue]
    );
  };

  const handleSendPackage = async () => {
    if (pickupAddress === "Tap to select pickup address" ||
      (pickupLocation.lat === 0 && pickupLocation.lng === 0)) {
      showAlert({ title: "Error", message: "Please select a pickup location", type: "error" });
      return;
    }
    if (deliveryAddress === "Tap to select delivery address" ||
      (deliveryLocation.lat === 0 && deliveryLocation.lng === 0)) {
      showAlert({ title: "Error", message: "Please select a delivery location", type: "error" });
      return;
    }
    if (!senderName.trim() || !senderPhone.trim() || !receiverName.trim() || !receiverPhone.trim()) {
      showAlert({ title: "Error", message: "Please fill in all required fields", type: "error" });
      return;
    }
    if (senderPhone.length !== 11) {
      showAlert({ title: "Error", message: "Sender phone number must be exactly 11 digits", type: "error" });
      return;
    }
    if (receiverPhone.length !== 11) {
      showAlert({ title: "Error", message: "Receiver phone number must be exactly 11 digits", type: "error" });
      return;
    }
    if (selectedTypes.length === 0) {
      showAlert({ title: "Error", message: "Please select at least one package type", type: "error" });
      return;
    }

    try {
      const deliveryData = {
        package: {
          deliveryOption: "recieve package",
          type: selectedTypes.join(','),
          images: []
        },
        pickup: {
          address: pickupAddress,
          location: {
            type: "Point",
            coordinates: [pickupLocation.lng, pickupLocation.lat]
          },
          contactName: senderName,
          contactPhone: senderPhone,
          instructions: ""
        },
        delivery: {
          address: deliveryAddress,
          location: {
            type: "Point",
            coordinates: [deliveryLocation.lng, deliveryLocation.lat]
          },
          contactName: receiverName,
          contactPhone: receiverPhone,
          instructions: ""
        },
        distance,
        deliveryType: "bike",
        paymentMethod: "wallet"
      };

      const response = await createDelivery(deliveryData).unwrap();

      if (response.success) {
        router.push({
          pathname: "/others/choose-type",
          params: {
            deliveryId: response.data.deliveryx._id,
            distance: distance
          }
        });
      }
    } catch (err: any) {
      console.error('Send package error:', err);
      showAlert({
        title: "Error",
        message: err.data?.message || "Failed to create delivery. Please try again.",
        type: "error",
      });
    }
  };

  const handleSenderPhoneChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, 11);
    setSenderPhone(digits);
  };

  const handleReceiverPhoneChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, 11);
    setReceiverPhone(digits);
  };

  if (loadingUser || loadingPackageTypes) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#0052CC" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="flex-row justify-start items-center px-4 py-3 gap-2">
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back-outline" size={24} color="#000" />
        </TouchableOpacity>
        <Text className="text-lg font-bold text-black">Back</Text>
        <View className="w-6" />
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
          {/* Description */}
          <View className="px-4 py-3">
            <Text className="text-xl font-bold text-black mb-1">Receive a package</Text>
            <Text className="text-gray-500 text-base leading-5 w-[90%] md:w-[70%]">
              Book a pickup and we'll deliver your item quickly and securely right
              to their doorstep.
            </Text>
          </View>

          {/* Address missing banner */}
          {!hasAddress && (
            <View className="mx-4 mb-4 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
              <View className="flex-row items-center">
                <Text className="text-yellow-800 text-sm flex-1">
                  You haven't added an address yet. Please add an address to continue.
                </Text>
              </View>
              <TouchableOpacity
                className="mt-2 self-end"
                onPress={() => router.push("/profile/saved-addresses")}
              >
                <Text className="text-blue-600 font-semibold text-sm">Go to Addresses →</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Pickup and dropoff */}
          <View className="mb-4 mr-4">
            <View className="flex-row gap-1 ml-3">
              <View className="items-center">
                <View className="bg-blue-100 p-[2px] rounded-full">
                  <View className="w-3 h-3 bg-[#1969fe] rounded-full" />
                </View>
                <View className="w-0.5 h-20 bg-[#1969fe] rounded-full" />
              </View>
              <View className="flex-1 pb-2">
                <Text className="text-gray-800 mb-1">Pickup</Text>
                <TouchableOpacity
                  className="flex-row items-center border border-gray-300 rounded-lg px-3 py-2"
                  onPress={() => handleSelectLocation('pickup')}
                >
                  <Ionicons name="location-outline" size={20} color="#000" />
                  <View className="flex-1 ml-2">
                    <Text className="text-sm text-black truncate numberOfLines={1}">{pickupAddress}</Text>
                    <Text className="text-xs text-gray-500 mt-1">Tap to change location</Text>
                  </View>
                  <Ionicons name="map-outline" size={20} color="#6B7280" />
                </TouchableOpacity>
              </View>
            </View>

            <View className="flex-row gap-1 ml-3">
              <View className="items-center">
                <View className="bg-blue-100 p-[2px] rounded-full">
                  <View className="w-3 h-3 bg-[#1969fe] rounded-full" />
                </View>
              </View>
              <View className="flex-1">
                <Text className="text-gray-800 mb-1">Dropoff</Text>
                <TouchableOpacity
                  className="flex-row items-center border border-gray-300 rounded-lg px-3 py-2"
                  onPress={() => handleSelectLocation('delivery')}
                >
                  <Ionicons name="location-outline" size={20} color="#000" />
                  <View className="flex-1 ml-2">
                    <Text className="text-sm text-black truncate numberOfLines={1}">{deliveryAddress}</Text>
                    <Text className="text-xs text-gray-500 mt-1">Tap to change location</Text>
                  </View>
                  <Ionicons name="map-outline" size={20} color="#6B7280" />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Distance Display */}
          {distance !== null && (
            <View className="px-4 my-2">
              <View className="bg-blue-50 p-3 rounded-lg flex-row items-center">
                <Ionicons name="map-outline" size={20} color="#1969fe" />
                <Text className="ml-2 text-sm text-[#1969fe]">
                  Distance: {distance} km
                </Text>
              </View>
            </View>
          )}

          {/* What's in the package – Multi‑select chips */}
          <View className="px-4 my-4">
            <Text className="text-sm font-bold text-black">What's in the package?</Text>
            <Text className="text-xs text-gray-500 mb-3">
              Select as many that applies
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {packageTypes && packageTypes.map((type: any) => (
                <TouchableOpacity
                  key={type.value}
                  className={`px-3 py-2 rounded-full border ${selectedTypes.includes(type.value)
                    ? "bg-[#1969fe] border-[#1969fe]"
                    : "bg-gray-50 border-gray-300"
                    }`}
                  onPress={() => togglePackageType(type.value)}
                >
                  <Text
                    className={`text-sm font-semibold ${selectedTypes.includes(type.value) ? "text-white" : "text-gray-500"
                      }`}
                  >
                    {type.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {selectedTypes.length === 0 && (
              <Text className="text-xs text-red-500 mt-2">Please select at least one package type</Text>
            )}
          </View>

          {/* Sender Information */}
          <View className="px-4 my-3">
            <Text className="text-sm font-bold text-black">Sender's Information</Text>

            <View className="flex-row items-center mb-3 mt-2">
              <TouchableOpacity
                className={`w-5 h-5 rounded border-2 border-[#1969fe] items-center justify-center ${useAccountInfo ? "bg-[#1969fe]" : "bg-white"
                  }`}
                onPress={() => setUseAccountInfo(!useAccountInfo)}
              >
                {useAccountInfo && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
              </TouchableOpacity>
              <Text className="ml-2 text-sm font-semibold text-black">Use account information</Text>
            </View>

            {useAccountInfo && userData && (
              <View className="mb-3 p-3 bg-blue-50 rounded-lg">
                <Text className="text-xs text-[#1969fe] font-medium">
                  Using your account info: {userData.firstName} {userData.lastName} ({userData.phone})
                </Text>
              </View>
            )}

            <View className="mb-3">
              <Text className="text-xs font-semibold text-black mb-1">Full Name *</Text>
              <TextInput
                className={`border rounded-lg px-3 py-3 text-sm text-black ${useAccountInfo
                  ? "bg-gray-100 border-gray-300 text-gray-600"
                  : "border-gray-300"
                  }`}
                value={senderName}
                onChangeText={setSenderName}
                placeholder="Enter sender name"
                editable={!useAccountInfo}
                placeholderTextColor="#9CA3AF"
              />
            </View>

            <View className="mb-3">
              <Text className="text-xs font-semibold text-black mb-1">Phone Number *</Text>
              <View className={`flex-row items-center border rounded-lg ${useAccountInfo
                ? "bg-gray-100 border-gray-300"
                : "border-gray-300"
                }`}>
                <Image
                  source={flag}
                  className="w-4 h-4 ml-2"
                  resizeMode="contain"
                />
                <TextInput
                  className={`flex-1 px-3 py-3 text-sm ${useAccountInfo ? "text-gray-600" : "text-black"
                    }`}
                  value={senderPhone}
                  onChangeText={handleSenderPhoneChange}
                  placeholder="Enter phone number"
                  keyboardType="phone-pad"
                  editable={!useAccountInfo}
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
                  onChangeText={handleReceiverPhoneChange}
                  placeholder="Enter receiver's phone number"
                  keyboardType="phone-pad"
                  placeholderTextColor="#9CA3AF"
                />
              </View>
            </View>
          </View>

          {/* Continue Button - hidden if no address */}
          {hasAddress && (
            <TouchableOpacity
              className={`mx-4 my-8 py-4 rounded-full items-center ${isCreatingDelivery ? "bg-blue-300" : "bg-blue-600"
                }`}
              onPress={handleSendPackage}
              disabled={isCreatingDelivery}
            >
              {isCreatingDelivery ? (
                <View className="flex-row items-center">
                  <ActivityIndicator color="#FFFFFF" />
                  <Text className="text-white text-base font-semibold ml-2">Creating...</Text>
                </View>
              ) : (
                <Text className="text-white text-base font-semibold">Continue</Text>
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
          initialCoordinates={locationType === 'pickup' ? pickupLocation : deliveryLocation}
        />
      )}

      {/* Generic Alert Modal */}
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