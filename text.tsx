import { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Animated,
  Dimensions
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Slider from "@react-native-community/slider";
import LottieView from 'lottie-react-native';
import {
  Star,
  MapPin,
  Clock,
  Check,
  User,
  Shield,
  Info,
  TrendingUp,
  Home,
  Navigation
} from "lucide-react-native";
import * as Location from 'expo-location';
import {
  useGetAvailablePartnersQuery,
  useAssignDeliveryPartnerMutation,
  useGetDeliveryQuery
} from "@/redux/features/deliveryApi/deliveryApi";
import debounce from "lodash/debounce";
import { Ionicons } from "@expo/vector-icons";



// Vehicle icons
const vehicleIcons: { [key: string]: string } = {
  bicycle: "🚲",
  bike: "🏍️",
  car: "🚗",
  van: "🚚",
};

interface DeliveryPartner {
  _id: string;
  name: string;
  phone: string;
  rating: number;
  vehicle: {
    type: string;
    model?: string;
    plateNumber?: string;
  };
  location?: {
    coordinates: number[];
  };
  distance: number;
  estimatedArrival: number;
  totalDeliveries: number;
  completedDeliveries: number;
  avatar?: {
    url: string;
    public_id: string;
  };
  online?: boolean;
  status?: string;
  verificationStatus?: {
    identity: boolean;
    vehicle: boolean;
    backgroundCheck: boolean;
    verified: boolean;
  };
}

// Bouncing Loader Component
const BouncingLoader = () => {
  const bounceAnim = useRef(new Animated.Value(0)).current;
  const animation = useRef<LottieView>(null);
  useEffect(() => {
    const bounce = Animated.loop(
      Animated.sequence([
        Animated.timing(bounceAnim, {
          toValue: -10,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(bounceAnim, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ])
    );
    bounce.start();
    return () => bounce.stop();
  }, [bounceAnim]);

  return (
    <View className="items-center justify-center">
      <View className="flex-row">
        <LottieView
          autoPlay
          ref={animation}
          style={{
            width: 200,
            height: 200,
            // backgroundColor: '#eee',
          }}
          // Find more Lottie files at https://lottiefiles.com/featured
          source={require('../../assets/images/pulse.json')}
        />
      </View>
      <Text className=" text-gray-600">Finding available dispatcher...</Text>
      <Text className="text-gray-400 text-sm mt-2">Searching within radius</Text>
    </View>
  );
};

export default function AvailablePartnersScreen() {
  const router = useRouter();
  const { deliveryId } = useLocalSearchParams();
  const animation = useRef<LottieView>(null);
  // State
  const [selectedPartner, setSelectedPartner] = useState<DeliveryPartner | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationPermission, setLocationPermission] = useState(false);
  const [backModalVisible, setBackModalVisible] = useState(false);
  const [searchRadius, setSearchRadius] = useState(5);      // UI slider value
  const [debouncedRadius, setDebouncedRadius] = useState(5); // Actual radius used in API call
  const [isUpdatingRadius, setIsUpdatingRadius] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [rateLimited, setRateLimited] = useState(false);
  const lastRefreshTime = useRef<number>(0);
  const rateLimitTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // New state for no dispatcher popup
  const [showNoDispatcherModal, setShowNoDispatcherModal] = useState(false);
  const slideAnim = useState(new Animated.Value(Dimensions.get('window').height))[0];
  const noDispatcherTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Modal state for alerts
  const [modalConfig, setModalConfig] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info' as 'success' | 'error' | 'info',
    confirmText: 'OK',
    onConfirm: undefined as (() => void) | undefined,
    showCancel: false,
  });

  const showModal = (params: {
    title: string;
    message: string;
    type?: 'success' | 'error' | 'info';
    confirmText?: string;
    onConfirm?: () => void;
    showCancel?: boolean;
  }) => {
    setModalConfig({
      visible: true,
      title: params.title,
      message: params.message,
      type: params.type || 'info',
      confirmText: params.confirmText || 'OK',
      onConfirm: params.onConfirm,
      showCancel: params.showCancel || false,
    });
  };

  const hideModal = () => {
    setModalConfig(prev => ({ ...prev, visible: false }));
  };

  // RTK Query Hooks
  const {
    data: partnersResponse,
    isLoading,
    isError,
    error,
    refetch,
    isFetching
  } = useGetAvailablePartnersQuery(
    {
      deliveryId: deliveryId as string,
      radius: debouncedRadius
    },
    {
      skip: !deliveryId || rateLimited,
      refetchOnMountOrArgChange: false, // avoid extra refetch on mount
    }
    
  );

  const { data: deliveryResponse } = useGetDeliveryQuery(
    deliveryId as string,
    { skip: !deliveryId }
  );

  // Safely extract data
  const getPartnersData = () => {
    if (!partnersResponse) return [];
    if (partnersResponse.data?.partners) return partnersResponse.data.partners;
    if (Array.isArray(partnersResponse.data)) return partnersResponse.data;
    if (Array.isArray(partnersResponse)) return partnersResponse;
    if (partnersResponse.data?.data && Array.isArray(partnersResponse.data.data)) return partnersResponse.data.data;
    return [];
  };

  const partnersData = getPartnersData();
  console.log('Processed partners data:', partnersData.length, 'partners with radius', debouncedRadius);

  const [assignPartner, { isLoading: isAssigning }] = useAssignDeliveryPartnerMutation();

  // Debounced radius update – only after user stops sliding
  const debouncedRadiusUpdate = useCallback(
    debounce((newRadius: number) => {
      setDebouncedRadius(newRadius);
      setIsUpdatingRadius(false);
      setRetryCount(0);
      // Clear rate limit flag when user changes radius
      setRateLimited(false);
      if (rateLimitTimeoutRef.current) {
        clearTimeout(rateLimitTimeoutRef.current);
        rateLimitTimeoutRef.current = null;
      }
    }, 500),
    []
  );

  const handleRadiusChange = (value: number) => {
    setSearchRadius(value);
    setIsUpdatingRadius(true);
    debouncedRadiusUpdate(value);
  };

  // Transform location data
  const partners = partnersData.map((partner: any) => {
    let lat = 0;
    let lng = 0;
    if (partner.location?.coordinates && Array.isArray(partner.location.coordinates)) {
      lng = partner.location.coordinates[0] || 0;
      lat = partner.location.coordinates[1] || 0;
    }
    return {
      ...partner,
      location: {
        ...partner.location,
        coordinates: partner.location?.coordinates || [lng, lat],
      }
    };
  });

  const availablePartners = partners.filter((partner: DeliveryPartner) =>
    partner.online !== false && partner.status !== "busy"
  );

  const delivery = deliveryResponse?.data?.delivery;
  const deliveryPrice = delivery?.price || 0;
  const deliveryType = delivery?.deliveryType || "bike";

  // Request location permission
  useEffect(() => {
    (async () => {
      try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          setLocationPermission(true);
          let location = await Location.getCurrentPositionAsync({});
          setUserLocation({
            lat: location.coords.latitude,
            lng: location.coords.longitude
          });
        }
      } catch (error) {
        console.error('Location permission error:', error);
      }
    })();
  }, []);

  // Effect for 30-second no-dispatcher popup
  useEffect(() => {
    // Clear any existing timer
    if (noDispatcherTimerRef.current) {
      clearTimeout(noDispatcherTimerRef.current);
      noDispatcherTimerRef.current = null;
    }

    // Only start timer if no partners, not loading, not fetching, and not rate limited
    if (sortedPartners?.length === 0 && !isLoading && !isFetching && !rateLimited) {
      noDispatcherTimerRef.current = setTimeout(() => {
        setShowNoDispatcherModal(true);
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }).start();
      }, 30000); // 30 seconds
    }

    return () => {
      if (noDispatcherTimerRef.current) {
        clearTimeout(noDispatcherTimerRef.current);
      }
    };
  }, [sortedPartners?.length, isLoading, isFetching, slideAnim, rateLimited]);

  // Dismiss modal with animation
  const dismissNoDispatcherModal = () => {
    Animated.timing(slideAnim, {
      toValue: Dimensions.get('window').height,
      duration: 200,
      useNativeDriver: true,
    }).start(() => setShowNoDispatcherModal(false));
  };

  const handleGoToDeliveries = () => {
    dismissNoDispatcherModal();
    router.replace("/deliveries");
  };

  // Manual refresh with throttling (max once every 3 seconds) and rate-limit handling
  const onRefresh = async () => {
    const now = Date.now();
    if (now - lastRefreshTime.current < 3000) {
      console.log('Refresh too soon, ignoring');
      return;
    }
    lastRefreshTime.current = now;

    setRefreshing(true);
    try {
      await refetch().unwrap();
      setRetryCount(0);
      setRateLimited(false);
      if (rateLimitTimeoutRef.current) {
        clearTimeout(rateLimitTimeoutRef.current);
        rateLimitTimeoutRef.current = null;
      }
    } catch (error: any) {
      const isRateLimit = error?.originalStatus === 429 ||
        error?.status === 429 ||
        (typeof error?.data === 'string' && error.data.includes('Too many requests'));

      if (isRateLimit) {
        console.log(`Rate limited (attempt ${retryCount + 1}/4)`);
        if (retryCount < 3) {
          // Exponential backoff
          const delay = Math.pow(2, retryCount) * 1000;
          setTimeout(() => {
            setRetryCount(prev => prev + 1);
            onRefresh();
          }, delay);
        } else {
          // After 3 retries, set rate limit flag for 30 seconds
          setRateLimited(true);
          showModal({
            title: "Too Many Requests",
            message: "You've made too many requests. Please wait 30 seconds before trying again.",
            type: "error",
          });
          // Auto-clear after 30 seconds
          rateLimitTimeoutRef.current = setTimeout(() => {
            setRateLimited(false);
            setRetryCount(0);
          }, 30000);
        }
      } else {
        console.error("Refresh error:", error);
        showModal({
          title: "Error",
          message: error?.data?.message || "Failed to refresh. Please try again.",
          type: "error",
        });
      }
    } finally {
      setRefreshing(false);
    }
  };

  const handleBackPress = () => {
    setBackModalVisible(true);
  };

  const handleBackToHome = () => {
    setBackModalVisible(false);
    router.replace("/deliveries");
  };

  const handleSelectPartner = (partner: DeliveryPartner) => {
    setSelectedPartner(partner);
  };

  const handleAssignPartner = async () => {
    if (!selectedPartner || !deliveryId) {
      showModal({
        title: "Error",
        message: "Please select a delivery partner",
        type: "error",
      });
      return;
    }

    try {
      const response = await assignPartner({
        deliveryId: deliveryId as string,
        partnerId: selectedPartner._id
      }).unwrap();

      if (response?.success) {
        showModal({
          title: "Success!",
          message: `${selectedPartner.name} has been assigned to your delivery. They'll arrive in approximately ${selectedPartner.estimatedArrival} minutes.`,
          type: "success",
          confirmText: "Track Delivery",
          onConfirm: () => {
            router.replace({
              pathname: "/tracking-details/tracking-details",
              params: {
                deliveryId,
                partnerId: selectedPartner._id
              }
            });
          },
          showCancel: true,
        });
      }
    } catch (err: any) {
      console.error("Assign partner error:", err);
      const isRateLimit = err?.originalStatus === 429 || err?.status === 429;
      showModal({
        title: isRateLimit ? "Too Many Requests" : "Error",
        message: isRateLimit
          ? "Please wait a moment before trying to assign a partner."
          : err?.data?.message || "Failed to assign delivery partner. Please try again.",
        type: "error",
      });
    }
  };

  // Helper functions
  const calculatePartnerFee = (partner: DeliveryPartner) => Math.round(deliveryPrice * 0.7);
  const getVehicleIcon = (vehicleType: string) => vehicleIcons[vehicleType] || "🚚";
  const getDeliveryTypeTitle = (type: string) => {
    const titles: { [key: string]: string } = {
      bicycle: "Bicycle",
      bike: "Bike",
      car: "Car",
      van: "Van"
    };
    return titles[type] || type;
  };

  const sortedPartners = [...availablePartners].sort((a, b) => a.distance - b.distance);

  // Loading state with bouncing effect
  if (isLoading || refreshing) {
    return (
      <SafeAreaView className="flex-1">
        <View className="flex-1 items-center justify-center">
          <BouncingLoader />
        </View>
      </SafeAreaView>
    );
  }

  // Error state
  if (isError) {
    const errorMessage = (error as any)?.data?.message ||
      (typeof (error as any)?.data === 'string' ? (error as any).data : null) ||
      "There was an error loading available delivery dispatcher.";
    const isRateLimitError = (error as any)?.originalStatus === 429 ||
      (error as any)?.status === 429 ||
      (typeof (error as any)?.data === 'string' && (error as any).data.includes('Too many requests'));

    return (
      <SafeAreaView className="flex-1 bg-white">
        <View className="flex-row items-center px-4 py-3 border-b border-gray-200">
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back-outline" size={24} color="#242526" />
          </TouchableOpacity>
          <Text className="ml-4 text-lg font-bold text-black">Available Dispatcher</Text>
        </View>
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-20 h-20 bg-red-100 rounded-full items-center justify-center mb-4">
            <Text className="text-3xl">⚠️</Text>
          </View>
          <Text className="text-lg font-semibold text-gray-800 mb-2">
            {isRateLimitError ? "Too Many Requests" : "Unable to Load dispatcher"}
          </Text>
          <Text className="text-gray-500 text-center mb-6">
            {errorMessage}
          </Text>
          <TouchableOpacity
            className="bg-blue-600 px-6 py-3 rounded-full"
            onPress={onRefresh}
          >
            <Text className="text-white font-semibold">
              {isRateLimitError ? "Try Again Later" : "Try Again"}
            </Text>
          </TouchableOpacity>
          {isRateLimitError && (
            <Text className="text-gray-400 text-xs mt-4">
              Please wait a moment before refreshing
            </Text>
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="px-4 py-3">
        <View className="flex-row items-center justify-between">
          <TouchableOpacity onPress={handleBackPress} className="flex-row items-center">
            <Ionicons name="arrow-back-outline" size={24} color="#242526" />
            <Text className="ml-2 text-lg font-bold text-[#242526]">Back</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onRefresh}
            disabled={refreshing || isFetching || rateLimited}
            className="p-2"
          >
            {refreshing ? (
              <ActivityIndicator size={24} color="#0052CC" />
            ) : (
              <Ionicons name="refresh-outline" size={24} color={rateLimited ? "#9CA3AF" : "#0052CC"} />
            )}
          </TouchableOpacity>
        </View>
        <View className="my-2">
          <Text className="text-2xl font-bold text-black">Available Dispatchers</Text>
          <View className="flex-row items-center mt-1">
            <Text className="text-gray-500 text-sm">
              {sortedPartners?.length} dispatcher found
            </Text>
            <View className="ml-2 bg-blue-100 px-2 py-0.5 rounded-full">
              <Text className="text-blue-600 text-xs font-semibold">
                {getDeliveryTypeTitle(deliveryType)} Delivery
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Radius Slider Section */}
      <View className="p-4 border-b border-gray-200 bg-gray-50">
        <View className="flex-row justify-between items-center mb-2">
          <View className="flex-row items-center">
            <Navigation size={16} color="#0052CC" />
            <Text className="text-sm font-semibold text-gray-700 ml-1">Search Radius</Text>
          </View>
          <View className="flex-row items-center bg-blue-100 px-3 py-1 rounded-full">
            <Text className="text-blue-600 font-bold mr-1">{searchRadius}</Text>
            <Text className="text-blue-600">km</Text>
          </View>
        </View>

        <Slider
          style={{ width: '100%', height: 40 }}
          minimumValue={3}
          maximumValue={10}
          step={0.5}
          value={searchRadius}
          onValueChange={handleRadiusChange}
          minimumTrackTintColor="#0052CC"
          maximumTrackTintColor="#D1D5DB"
          thumbTintColor={rateLimited ? "#9CA3AF" : "#0052CC"}
          disabled={rateLimited}
        />

        <View className="flex-row justify-between px-2">
          <Text className="text-xs text-gray-500">3 km</Text>
          <Text className="text-xs text-gray-500">10 km</Text>
        </View>

        {isUpdatingRadius && (
          <View className="flex-row items-center justify-center mt-2">
            <ActivityIndicator size="small" color="#0052CC" />
            <Text className="text-xs text-blue-600 ml-2">Updating results...</Text>
          </View>
        )}

        {rateLimited && (
          <View className="mt-2 bg-yellow-50 p-2 rounded-lg">
            <Text className="text-yellow-700 text-xs text-center">
              Rate limit reached. Please wait a moment before searching.
            </Text>
          </View>
        )}

        {!isUpdatingRadius && !rateLimited && sortedPartners?.length === 0 && searchRadius < 10 && (
          <TouchableOpacity
            className="mt-3 bg-blue-600 py-2 rounded-lg items-center"
            onPress={() => handleRadiusChange(10)}
          >
            <Text className="text-white text-sm font-semibold">
              No dispatcher found. Try maximum radius (10km)
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Partners List */}
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View className="p-4">
          {sortedPartners?.length === 0 && (
            <View className="bg-gray-50 p-6 rounded-xl mb-4 items-center">
              <View className=" h-16 w-16 items-center justify-center mb-3">
                <LottieView
                  autoPlay
                  ref={animation}
                  style={{
                    width: 100,
                    height: 100,
                    // backgroundColor: '#eee',
                  }}
                  // Find more Lottie files at https://lottiefiles.com/featured
                  source={require('../../assets/images/pulse.json')}
                />
              </View>
              <Text className="text-lg font-bold text-gray-800 mb-2">No Dispatcher Available</Text>
              <Text className="text-gray-600 text-center mb-4">
                No dispatcher are currently available within {searchRadius}km of the pickup location.
              </Text>
              <View className="flex-row gap-3">
                <TouchableOpacity
                  className="bg-blue-600 px-4 py-2 rounded-full"
                  onPress={() => handleRadiusChange(Math.min(searchRadius + 1, 10))}
                >
                  <Text className="text-white font-semibold">Increase Radius</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="bg-gray-200 px-4 py-2 rounded-full"
                  onPress={onRefresh}
                >
                  <Text className="text-gray-700 font-semibold">Refresh</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {sortedPartners?.length > 0 && (
            <View className="mb-6">
              <View className="flex-row justify-between items-center mb-4">
                <Text className="text-lg font-bold text-black">Available Dispatchers</Text>
                <TouchableOpacity className="flex-row items-center">
                  <TrendingUp size={14} color="#6B7280" />
                  <Text className="text-gray-500 text-sm ml-1">Sorted by distance</Text>
                </TouchableOpacity>
              </View>

              <View className="space-y-3">
                {sortedPartners?.map((partner) => {
                  const isSelected = selectedPartner?._id === partner._id;
                  const partnerFee = calculatePartnerFee(partner);
                  const completionRate = partner.totalDeliveries > 0
                    ? Math.round((partner.completedDeliveries / partner.totalDeliveries) * 100)
                    : 100;

                  return (
                    <TouchableOpacity
                      key={partner._id}
                      className={`border rounded-xl p-3 ${isSelected ? "border-blue-600 border-2 bg-blue-50" : "border-gray-200 bg-white"}`}
                    >
                      <View className="flex-row items-center">
                        <View className="relative">
                          <View className="w-12 h-12 bg-blue-100 rounded-full items-center justify-center border-2 border-white">
                            {partner.avatar?.url ? (
                              <Image source={{ uri: partner.avatar.url }} className="w-10 h-10 rounded-full" />
                            ) : (
                              <User size={20} color="#0052CC" />
                            )}
                          </View>
                          <View className="absolute -bottom-1 -right-1 bg-green-500 w-5 h-5 rounded-full border-2 border-white items-center justify-center">
                            <Text className="text-white text-xs">{getVehicleIcon(partner.vehicle?.type)}</Text>
                          </View>
                        </View>

                        <View className="flex-1 ml-3">
                          <View className="flex-row justify-between items-center">
                            <Text className="font-bold text-black text-sm">{partner.name}</Text>
                            <View className="flex-row items-center">
                              <Star size={12} color="#F59E0B" fill="#F59E0B" />
                              <Text className="text-gray-700 text-xs ml-1 font-semibold">
                                {(partner.rating || 0).toFixed(1)}
                              </Text>
                            </View>
                          </View>

                          <View className="flex-row items-center mt-1">
                            <View className="flex-row items-center">
                              <MapPin size={10} color="#6B7280" />
                              <Text className="text-gray-600 text-xs ml-1">
                                {(partner.distance || 0).toFixed(1)}km •
                              </Text>
                            </View>
                            <View className="flex-row items-center ml-2">
                              <Clock size={10} color="#6B7280" />
                              <Text className="text-gray-600 text-xs ml-1">
                                {(partner.estimatedArrival || 15)} min
                              </Text>
                            </View>
                          </View>

                          <View className="flex-row items-center mt-1">
                            <View className="bg-green-100 px-2 py-0.5 rounded-full">
                              <Text className="text-green-700 text-xs font-semibold">
                                {completionRate}% completion
                              </Text>
                            </View>
                            <Text className="text-gray-400 text-xs ml-2">
                              {(partner.totalDeliveries || 0)} deliveries
                            </Text>
                          </View>
                        </View>

                        <TouchableOpacity
                          className={`w-6 h-6 rounded-full items-center justify-center ml-2 ${isSelected ? "bg-blue-600" : "border-2 border-gray-300"}`}
                          onPress={() => handleSelectPartner(partner)}
                        >
                          {isSelected && <Check size={12} color="#FFFFFF" />}
                        </TouchableOpacity>
                      </View>

                      <View className="flex-row gap-2 mt-3">
                        <TouchableOpacity
                          className="flex-1 border border-blue-600 py-2 rounded-lg items-center"
                          onPress={() => router.push({
                            pathname: '/others/see-detail-partners',
                            params: {
                              partner: JSON.stringify(partner),
                              deliveryId: deliveryId as string,
                            },
                          })}
                        >
                          <Text className="text-blue-600 text-xs font-semibold">Details</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          className="flex-1 bg-blue-600 py-2 rounded-lg items-center"
                          onPress={() => handleSelectPartner(partner)}
                        >
                          <Text className="text-white text-xs font-semibold">
                            {isSelected ? "Selected ✓" : "Select"}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* Safety & Info Section */}
          <View className="mt-6 gap-4">
            <View className="p-4 bg-green-50 rounded-xl">
              <View className="flex-row items-start">
                <Shield size={18} color="#10B981" />
                <View className="ml-3 flex-1">
                  <Text className="font-semibold text-green-800 mb-1">Safety First</Text>
                  <Text className="text-green-700 text-sm">
                    All dispatchers are verified, insured, and background-checked. Your safety is our priority.
                  </Text>
                </View>
              </View>
            </View>

            <View className="p-4 bg-blue-50 rounded-xl">
              <View className="flex-row items-start">
                <Info size={18} color="#3B82F6" />
                <View className="ml-3 flex-1">
                  <Text className="font-semibold text-blue-800 mb-1">Delivery Information</Text>
                  <View className="space-y-1">
                    <Text className="text-blue-700 text-sm">• Delivery type: {getDeliveryTypeTitle(deliveryType)}</Text>
                    <Text className="text-blue-700 text-sm">• Price includes all fees and insurance</Text>
                    <Text className="text-blue-700 text-sm">• Contact partner directly for updates</Text>
                  </View>
                </View>
              </View>
            </View>

            <TouchableOpacity
              className="p-4 bg-gray-50 rounded-xl items-center"
              onPress={() => showModal({
                title: "Contact Support",
                message: "Call: 01-234-5678\nEmail: support@courries.com",
                type: "info",
              })}
            >
              <Text className="text-gray-600 text-sm">Need help selecting a dispatcher?</Text>
              <Text className="text-blue-600 font-semibold text-sm mt-1">Contact Support</Text>
            </TouchableOpacity>
          </View>

          <View className="h-20" />
        </View>
      </ScrollView>

      {/* Selected Partner Summary */}
      {selectedPartner && (
        <View className="border-t border-gray-200 bg-white p-4">
          <View className="flex-row justify-between items-center mb-4">
            <View className="flex-row items-center">
              <View className="w-10 h-10 bg-blue-100 rounded-full items-center justify-center mr-3">
                {selectedPartner.avatar?.url ? (
                  <Image source={{ uri: selectedPartner.avatar.url }} className="w-8 h-8 rounded-full" />
                ) : (
                  <User size={18} color="#0052CC" />
                )}
              </View>
              <View>
                <Text className="font-bold text-black text-base">{selectedPartner.name}</Text>
                <View className="flex-row items-center">
                  <Text className="text-gray-500 text-xs mr-2">
                    {(selectedPartner.distance || 0).toFixed(1)}km away
                  </Text>
                  <Star size={10} color="#F59E0B" fill="#F59E0B" />
                  <Text className="text-gray-700 text-xs ml-1">
                    {(selectedPartner.rating || 0).toFixed(1)}
                  </Text>
                </View>
              </View>
            </View>
            <View className="items-end">
              <Text className="text-gray-500 text-xs">ETA</Text>
              <Text className="font-bold text-blue-600 text-lg">
                {(selectedPartner.estimatedArrival || 15)} min
              </Text>
            </View>
          </View>

          <TouchableOpacity
            className={`py-4 rounded-full items-center ${isAssigning ? "bg-blue-300" : "bg-blue-600"}`}
            onPress={handleAssignPartner}
            disabled={isAssigning}
          >
            {isAssigning ? (
              <View className="flex-row items-center">
                <ActivityIndicator color="#FFFFFF" />
                <Text className="text-white font-semibold ml-2">Assigning {selectedPartner.name}...</Text>
              </View>
            ) : (
              <Text className="text-white text-base font-semibold">Confirm {selectedPartner.name} for Delivery</Text>
            )}
          </TouchableOpacity>
          <Text className="text-center text-gray-400 text-xs mt-3">
            By confirming, you agree to our terms and authorize the delivery
          </Text>
        </View>
      )}

      {/* Custom Alert Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalConfig.visible}
        onRequestClose={hideModal}
      >
        <View className="flex-1 justify-center items-center bg-black/50">
          <View className="bg-white rounded-2xl p-6 w-4/5 max-w-sm">
            <View className="items-center mb-4">
              <View className="w-16 h-16 rounded-full items-center justify-center mb-3"
                style={{
                  backgroundColor:
                    modalConfig.type === 'success' ? '#D1FAE5' :
                      modalConfig.type === 'error' ? '#FEE2E2' : '#DBEAFE'
                }}
              >
                <Ionicons
                  name={
                    modalConfig.type === 'success' ? 'checkmark-circle' :
                      modalConfig.type === 'error' ? 'close-circle' : 'information-circle'
                  }
                  size={40}
                  color={
                    modalConfig.type === 'success' ? '#10B981' :
                      modalConfig.type === 'error' ? '#EF4444' : '#3B82F6'
                  }
                />
              </View>
              <Text className="text-xl font-bold text-black text-center">
                {modalConfig.title}
              </Text>
              <Text className="text-sm text-gray-500 text-center mt-2 leading-5">
                {modalConfig.message}
              </Text>
            </View>

            <View className="flex-row gap-3">
              {modalConfig.showCancel && (
                <TouchableOpacity
                  className="flex-1 bg-gray-200 py-3 rounded-lg items-center"
                  onPress={hideModal}
                >
                  <Text className="text-gray-700 font-semibold">Cancel</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                className={`flex-1 py-3 rounded-lg items-center ${modalConfig.showCancel ? 'bg-blue-600' : 'bg-blue-600 w-full'
                  }`}
                onPress={() => {
                  hideModal();
                  if (modalConfig.onConfirm) modalConfig.onConfirm();
                }}
              >
                <Text className="text-white font-semibold">
                  {modalConfig.confirmText}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Back Navigation Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={backModalVisible}
        onRequestClose={() => setBackModalVisible(false)}
      >
        <View className="flex-1 justify-center items-center bg-black/50">
          <View className="bg-white rounded-2xl p-6 w-4/5 max-w-sm">
            <View className="items-center mb-4">
              <View className="w-16 h-16 bg-blue-100 rounded-full items-center justify-center mb-3">
                <Home size={32} color="#1969fe" />
              </View>
              <Text className="text-xl font-bold text-black text-center">Leave this page?</Text>
            </View>
            <View className="bg-gray-50 p-4 rounded-lg mb-4">
              <Text className="text-center text-gray-600">
                You haven't completed your delivery selection yet. If no dispatcher is available around you, we will automatically handle the delivery.
              </Text>
            </View>
            <View className="mb-4">
              <TouchableOpacity
                onPress={handleBackToHome}
                className="flex-row items-center p-3 bg-blue-50 rounded-lg"
              >
                <Home size={20} color="#1969fe" />
                <View className="flex-1 ml-3">
                  <Text className="font-semibold text-gray-800">Go to Home</Text>
                  <Text className="text-xs text-gray-500 mt-1">
                    Return to deliveries page. A courier will be automatically assigned.
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              className="bg-gray-200 py-3 rounded-full items-center"
              onPress={() => setBackModalVisible(false)}
            >
              <Text className="text-gray-700 font-semibold">Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* No Dispatcher Auto‑Popup Modal */}
      <Modal
        animationType="none"
        transparent={true}
        visible={showNoDispatcherModal}
        onRequestClose={dismissNoDispatcherModal}
      >
        <View className="flex-1 justify-end bg-black/50">
          <Animated.View
            style={{
              transform: [{ translateY: slideAnim }],
              backgroundColor: 'white',
              borderTopLeftRadius: 20,
              borderTopRightRadius: 20,
              padding: 20,
              maxHeight: '50%',
            }}
          >
            <View className="items-center mb-4">
              <Text className="text-xl font-bold text-black text-center">
                No Dispatcher Available
              </Text>
            </View>

            <View className="bg-gray-50 p-4 rounded-lg mb-4">
              <Text className="text-center text-gray-600">
                We couldn't find any dispatcher in your area right now. Don't worry – one of our couriers will be automatically assigned to your delivery shortly.
              </Text>
            </View>

            <View className="mb-4">
              <TouchableOpacity
                onPress={handleGoToDeliveries}
                className="flex-row items-center p-3 bg-blue-50 rounded-lg"
              >
                <Home size={20} color="#1969fe" />
                <View className="flex-1 ml-3">
                  <Text className="font-semibold text-gray-800">Go to Deliveries</Text>
                  <Text className="text-xs text-gray-500 mt-1">
                    Return to the deliveries overview. A dispatcher will be assigned automatically.
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              className="bg-gray-200 py-3 rounded-full items-center mb-10"
              onPress={dismissNoDispatcherModal}
            >
              <Text className="text-gray-700 font-semibold">Dismiss</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

