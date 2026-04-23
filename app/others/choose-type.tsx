import { useState, useMemo, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Check, MapPin} from "lucide-react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context"; 
import bicycile from "../../assets/images/bycicle.png";
import bike from "../../assets/images/fast-shipping.png";
import van from "../../assets/images/tracking.png";
import car from "../../assets/images/car.png";
import {
  useChooseDeliveryTypeMutation,
} from "@/redux/features/deliveryApi/deliveryApi";
import { useGetDeliveryOptionsQuery } from "@/redux/features/deliveryOptionsApi/deliveryOptionsApi";
import { Ionicons } from "@expo/vector-icons";

// ========== CUSTOM ROUNDING (same as other screens) ==========
const customRound = (num: number): number => {
  const fractional = num - Math.floor(num);
  return fractional < 0.5 ? Math.floor(num) : Math.ceil(num);
};

// Map database options to icons
const getIconForOption = (title: string) => {
  const titleLower = title.toLowerCase();
  if (titleLower.includes('bicycle')) return bicycile;
  if (titleLower.includes('bike')) return bike;
  if (titleLower.includes('van')) return van;
  if (titleLower.includes('car')) return car;
  return null;
};

interface DeliveryOption {
  _id: string;
  title: string;
  description: string;
  tag: string;
  tagColor: string;
  tagTextColor: string;
  icon: string | null;
  basePrice: number;
  perKm: number;
  speed: number;
}

export default function ChooseDeliveryType() {
  const router = useRouter();
  const { deliveryId, distance } = useLocalSearchParams();
  const { data: options, isLoading, error, refetch } = useGetDeliveryOptionsQuery({});
  const [selectedOptionId, setSelectedOptionId] = useState<string>("");

  // Convert distance to number, default to 0 if not provided or invalid
  const deliveryDistance = parseFloat(distance as string) || 0;

  // RTK Mutation hook
  const [chooseDeliveryType, { isLoading: isChoosingDelivery }] = useChooseDeliveryTypeMutation();

  // Tax rate (e.g., 7.5% VAT)
  const TAX_RATE = 7.5;

  // Sort options by speed or base price (optional)
  const sortedOptions = useMemo(() => {
    if (!options) return [];
    return [...options].sort((a, b) => a.speed - b.speed);
  }, [options]);

  // Set default selected option when data loads
  useEffect(() => {
    if (sortedOptions.length > 0 && !selectedOptionId) {
      setSelectedOptionId(sortedOptions[0]._id);
      console.log("✅ [ChooseDeliveryType] Default selected option:", sortedOptions[0].title);
    }
  }, [sortedOptions, selectedOptionId]);

  // ✅ Calculate price for an option (returns rounded integer)
  const calculatePrice = (option: DeliveryOption) => {
    const rawPrice = option.basePrice + (deliveryDistance * option.perKm);
    const roundedPrice = customRound(rawPrice);
    console.log(`💰 [ChooseDeliveryType] ${option.title}: basePrice=${option.basePrice}, perKm=${option.perKm}, distance=${deliveryDistance} => raw=${rawPrice} → rounded=${roundedPrice}`);
    return roundedPrice;
  };

  // ✅ Calculate tax amount (rounded)
  const calculateTax = (subtotal: number) => {
    const rawTax = (subtotal * TAX_RATE) / 100;
    const roundedTax = customRound(rawTax);
    console.log(`💸 [ChooseDeliveryType] subtotal=${subtotal}, tax rate=${TAX_RATE}% => rawTax=${rawTax} → roundedTax=${roundedTax}`);
    return roundedTax;
  };

  // Calculate estimated time for an option
  const calculateEstimatedTime = (option: DeliveryOption) => {
    if (deliveryDistance === 0 || option.speed === 0) return 0;
    const time = Math.round((deliveryDistance / option.speed) * 60);
    console.log(`⏱️ [ChooseDeliveryType] ${option.title}: distance=${deliveryDistance}km, speed=${option.speed}km/h => time=${time}min`);
    return time;
  };

  // Get selected option data
  const selectedOption = useMemo(() => {
    return sortedOptions.find(opt => opt._id === selectedOptionId);
  }, [selectedOptionId, sortedOptions]);

  // ✅ Calculate totals for selected option (all rounded)
  const totals = useMemo(() => {
    if (!selectedOption || deliveryDistance === 0) {
      console.log("⚠️ [ChooseDeliveryType] No selected option or distance zero, totals zero");
      return { subtotal: 0, tax: 0, total: 0 };
    }
    const subtotal = calculatePrice(selectedOption);
    const tax = calculateTax(subtotal);
    const total = subtotal + tax;
    console.log("🧾 [ChooseDeliveryType] Final totals (rounded):", { subtotal, tax, total });
    return { subtotal, tax, total };
  }, [selectedOption, deliveryDistance]);

  // 🔙 Back button – navigate directly to edit delivery with deliveryId
  const handleBackPress = () => {
    console.log("🔙 [ChooseDeliveryType] Going back to edit delivery with ID:", deliveryId);
    router.push({
      pathname: "/others/edit-delivery",
      params: { deliveryId: deliveryId as string }
    });
  };

  const handleChooseDeliveryType = async () => {
    if (!deliveryId) {
      Alert.alert("Error", "Delivery ID not found");
      return;
    }

    if (deliveryDistance <= 0) {
      Alert.alert("Error", "Invalid delivery distance");
      return;
    }

    if (!selectedOption) {
      Alert.alert("Error", "Please select a delivery option");
      return;
    }

    // Extract type from title (first word, lower case)
    const deliveryType = selectedOption.title.toLowerCase().split(' ')[0];
    console.log("🚚 [ChooseDeliveryType] Chosen option:", selectedOption.title, "deliveryType:", deliveryType);

    try {
      const response = await chooseDeliveryType({
        deliveryId: deliveryId as string,
        data: {
          deliveryType: deliveryType,
          deliveryOptionId: selectedOption._id,
          distance: deliveryDistance,
        },
      }).unwrap();

      if (response.success) {
        console.log("✅ [ChooseDeliveryType] Successfully selected delivery type");
        handleContinueToPayment();
      }
    } catch (err: any) {
      console.error("❌ [ChooseDeliveryType] Error:", err);
      Alert.alert(
        "Error",
        err.data?.message || "Failed to select delivery type. Please try again."
      );
    }
  };

  const handleContinueToPayment = () => {
    if (!deliveryId || !selectedOption) return;

    console.log("💳 [ChooseDeliveryType] Proceeding to payment with totals:", totals);
    router.push({
      pathname: "/others/payment",
      params: {
        deliveryId: deliveryId as string,
        deliveryOptionId: selectedOption._id,
        deliveryOption: selectedOption.title.toLowerCase().split(' ')[0],
        distance: deliveryDistance.toString(),
        amount: totals.total.toString(),
        subtotal: totals.subtotal.toString(),
        tax: totals.tax.toString(),
        deliveryType: selectedOption.title,
        estimatedTime: calculateEstimatedTime(selectedOption).toString()
      }
    });
  };

  // Navigate to Terms of Service
  const handleTermsPress = () => {
    router.push("/profile/terms-conditions");
  };

  // Navigate to Privacy Policy
  const handlePrivacyPress = () => {
    router.push("/profile/privacy-policy");
  };

  // Show loading state
  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#3B82F6" />
      </SafeAreaView>
    );
  }

  // Show error state
  if (error) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center p-4">
        <Text className="text-red-500 text-center mb-4">
          Failed to load delivery options
        </Text>
        <TouchableOpacity
          onPress={() => refetch()}
          className="bg-blue-500 px-6 py-3 rounded-lg mb-3"
        >
          <Text className="text-white font-semibold">Try Again</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => router.back()}
          className="bg-gray-500 px-6 py-3 rounded-lg"
        >
          <Text className="text-white font-semibold">Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // Show empty state
  if (!sortedOptions || sortedOptions.length === 0) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center p-4">
        <Text className="text-gray-600 text-center mb-4">
          No delivery options available at the moment
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          className="bg-blue-500 px-6 py-3 rounded-lg"
        >
          <Text className="text-white font-semibold">Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // Show error if distance is invalid (but distance came from previous screen)
  if (deliveryDistance === 0 && distance) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center p-4">
        <Text className="text-red-500 text-center mb-4">
          Invalid delivery distance received
        </Text>
        <TouchableOpacity
          onPress={() => router.back()}
          className="bg-blue-500 px-6 py-3 rounded-lg"
        >
          <Text className="text-white font-semibold">Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
        {/* Header with back button that goes to edit delivery */}
        <TouchableOpacity
          onPress={handleBackPress}
          className="flex-row items-center py-4 px-4"
        >
          <Ionicons name="arrow-back-outline" size={24} color="#242526" />
          <Text className="text-lg font-bold text-[#242526] ml-2">Back</Text>
        </TouchableOpacity>
      <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
      

        {/* Title */}
        <Text className="text-2xl font-bold text-black mt-2">
          Choose Delivery Type
        </Text>
        <Text className="text-gray-500 text-base mt-2 leading-6">
          Select the most suitable option for your package fast, affordable, and
          safe delivery every time.
        </Text>

        {/* Distance Info */}
        <View className="mt-4 p-3 bg-blue-50 rounded-lg">
          <View className="flex-row items-center">
            <MapPin size={16} color="#3B82F6" />
            <Text className="ml-2 text-blue-800 font-semibold">
              Delivery Distance: {deliveryDistance} km
            </Text>
          </View>
        </View>

        {/* Delivery Options from Database */}
        <View className="mt-6 gap-4">
          {sortedOptions.map((option) => {
            const price = calculatePrice(option); // already rounded
            const isSelected = selectedOptionId === option._id;
            const iconSource = getIconForOption(option.title);

            return (
              <TouchableOpacity
                key={option._id}
                onPress={() => setSelectedOptionId(option._id)}
                className={`border rounded-xl p-4 ${
                  isSelected
                    ? "border-blue-500 border-2 bg-blue-50"
                    : "border-gray-200"
                }`}
              >
                <View className="flex-row items-start">
                  {iconSource && (
                    <Image
                      source={iconSource}
                      className="w-12 h-12 mr-3"
                      resizeMode="contain"
                    />
                  )}
                  <View className="flex-1">
                    <View className="flex-row items-center flex-wrap">
                      <Text className="text-lg font-semibold text-black">
                        {option.title}
                      </Text>
                      <View className={`ml-2 ${option.tagColor} px-2 py-1 rounded-full`}>
                        <Text className={`${option.tagTextColor} text-xs font-medium`}>
                          {option.tag}
                        </Text>
                      </View>
                    </View>
                    <Text className="text-gray-500 text-sm mt-1 leading-5">
                      {option.description}
                    </Text>

                  </View>
                  {isSelected && (
                    <View className="w-6 h-6 rounded-full bg-blue-500 items-center justify-center">
                      <Check size={14} color="#fff" />
                    </View>
                  )}
                </View>
                <View className="flex-row justify-between items-center mt-4 p-2 border-t border-gray-100 bg-gray-100 px-2 rounded-xl">
                  <View>
                    <Text className="text-gray-500 text-sm">Delivery Fee:</Text>
                    <Text className="text-gray-400 text-xs">
                      Base ₦{option.basePrice.toLocaleString()} + ₦{option.perKm.toLocaleString()} × {deliveryDistance}km
                    </Text>
                  </View>
                  <Text className="text-lg font-bold text-black">
                    ₦{price.toLocaleString()}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Summary with Tax - Only show if option selected */}
        {selectedOption && (
          <View className="mt-6 p-4 bg-gray-50 rounded-lg">
            <Text className="font-semibold text-gray-800 mb-3">Order Summary</Text>
            <View className="space-y-2">
              <View className="flex-row justify-between">
                <Text className="text-gray-600">Delivery Type:</Text>
                <Text className="font-medium">
                  {selectedOption.title}
                </Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-gray-600">Distance:</Text>
                <Text className="font-medium">{deliveryDistance} km</Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-gray-600">Estimated Time:</Text>
                <Text className="font-medium">
                  {calculateEstimatedTime(selectedOption)} minutes
                </Text>
              </View>
              <View className="border-t border-gray-200 pt-2 mt-2">
                <View className="flex-row justify-between">
                  <Text className="text-gray-600">Subtotal:</Text>
                  <Text className="font-medium">₦{totals.subtotal.toLocaleString()}</Text>
                </View>
                <View className="flex-row justify-between mt-1">
                  <Text className="text-gray-600">Tax ({TAX_RATE}% VAT):</Text>
                  <Text className="font-medium">₦{totals.tax.toLocaleString()}</Text>
                </View>
                <View className="border-t border-gray-200 pt-2 mt-2">
                  <View className="flex-row justify-between">
                    <Text className="text-gray-800 font-semibold">Total:</Text>
                    <Text className="text-lg font-bold text-blue-600">
                      ₦{totals.total.toLocaleString()}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Note */}
        <View className="mt-4 p-3 bg-yellow-50 rounded-lg">
          <Text className="text-yellow-800 text-sm">
            💡 The price includes {TAX_RATE}% VAT, fuel, insurance, and delivery partner fees.
            Any changes to the delivery may affect the final price.
          </Text>
        </View>
      </ScrollView>

      {/* Continue Button */}
      <View className="px-4 pb-8 pt-4">
        <TouchableOpacity
          onPress={handleChooseDeliveryType}
          disabled={isChoosingDelivery || deliveryDistance === 0 || !selectedOption}
          className={`rounded-full py-4 items-center ${
            isChoosingDelivery || deliveryDistance === 0 || !selectedOption 
              ? "bg-blue-300" 
              : "bg-blue-500"
          }`}
        >
          {isChoosingDelivery ? (
            <View className="flex-row items-center">
              <ActivityIndicator color="#FFFFFF" />
              <Text className="text-white text-base font-semibold ml-2">Processing...</Text>
            </View>
          ) : (
            <Text className="text-white text-base font-semibold">
              Continue to Payment
            </Text>
          )}
        </TouchableOpacity>

        {/* Separate Terms and Privacy Links */}
        <View className="flex-row justify-center items-center mt-3">

          <Text className="text-gray-500 text-xs mx-2">By continuing, you agree to our</Text>
          <TouchableOpacity onPress={handleTermsPress}>
            <Text className="text-blue-600 text-xs underline">Terms of Service</Text>
          </TouchableOpacity>
          <Text className="text-gray-500 text-xs mx-2">and</Text>
          <TouchableOpacity onPress={handlePrivacyPress}>
            <Text className="text-blue-600 text-xs underline">Privacy Policy</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}