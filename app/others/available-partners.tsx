import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  RefreshControl,
  Modal,
  Animated,
  Dimensions,
  ScrollView,
  BackHandler,
} from "react-native";
import { useLocalSearchParams, useRouter, useFocusEffect, useNavigation } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import LottieView from "lottie-react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  useGetTrackingDeliveryQuery,
  useAutoAssignDeliveryMutation,
} from "@/redux/features/deliveryApi/deliveryApi";
import { Home, Shield, Info, MapPin, Clock } from "lucide-react-native";

// Bouncing loader component
const BouncingLoader = ({ message }: { message?: string }) => {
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
      <LottieView
        autoPlay
        ref={animation}
        style={{ width: 200, height: 200 }}
        source={require("../../assets/images/pulse.json")}
      />
      <Text className="text-gray-600 text-center px-4">
        {message || "Finding the best dispatcher..."}
      </Text>
      <Text className="text-gray-400 text-sm mt-2 text-center px-4">
        {message
          ? "Please wait while the dispatcher accepts your request."
          : "Our system is matching you with an available dispatcher"}
      </Text>
    </View>
  );
};

export default function AvailablePartnersScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { deliveryId } = useLocalSearchParams<{ deliveryId: string }>();
  const [refreshing, setRefreshing] = useState(false);
  const [showNoDispatcherModal, setShowNoDispatcherModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const slideAnim = useState(new Animated.Value(Dimensions.get("window").height))[0];

  const autoAssignAttemptedForDelivery = useRef<string | null>(null);
  const hasNavigated = useRef(false);

  const {
    data: deliveryResponse,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useGetTrackingDeliveryQuery(deliveryId as string, {
    pollingInterval: 5000,
    skip: !deliveryId,
  });

  const [autoAssign, { isLoading: isAssigning }] = useAutoAssignDeliveryMutation();

  const delivery = deliveryResponse?.data;
  const status = delivery?.status;

  // Disable back navigation
  useEffect(() => {
    navigation.setOptions({ gestureEnabled: false });
  }, [navigation]);

  useFocusEffect(
    React.useCallback(() => {
      const onBackPress = () => true;
      const backHandler = BackHandler.addEventListener("hardwareBackPress", onBackPress);
      return () => backHandler.remove();
    }, [])
  );

  // Navigate on request_accepted
  useEffect(() => {
    if (!delivery || hasNavigated.current) return;
    if (status === "request_accepted") {
      console.log("✅ Dispatcher accepted, navigating to tracking...");
      hasNavigated.current = true;
      router.replace({
        pathname: "/tracking-details/tracking-details",
        params: {
          deliveryId: deliveryId,
          partnerId: delivery.deliveryPartner,
        },
      });
    }
  }, [delivery, status, deliveryId, router]);

  // Auto-assign only for pending
  useEffect(() => {
    if (
      deliveryId &&
      delivery &&
      status === "pending" &&
      !delivery.deliveryPartner &&
      autoAssignAttemptedForDelivery.current !== deliveryId
    ) {
      console.log("🔵 Auto-assign called for delivery", deliveryId);
      autoAssignAttemptedForDelivery.current = deliveryId;
      autoAssign(deliveryId)
        .unwrap()
        .catch((err) => {
          if (err?.status === 404 && err?.data?.data?.scheduledRetry) {
            console.log("⏳ No partner available now, waiting for retry...");
          } else {
            console.error("❌ Auto-assign error:", err);
          }
        });
    }
  }, [deliveryId, delivery, status, autoAssign]);

  // No dispatcher modal after 30s (only if pending)
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (
      delivery &&
      status === "pending" &&
      !delivery.deliveryPartner &&
      !isLoading &&
      !isFetching &&
      !isError
    ) {
      timer = setTimeout(() => {
        setShowNoDispatcherModal(true);
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }).start();
      }, 30000);
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [delivery, status, isLoading, isFetching, isError, slideAnim]);

  const dismissNoDispatcherModal = () => {
    Animated.timing(slideAnim, {
      toValue: Dimensions.get("window").height,
      duration: 200,
      useNativeDriver: true,
    }).start(() => setShowNoDispatcherModal(false));
  };

  const handleGoToDeliveries = () => {
    dismissNoDispatcherModal();
    router.replace("/deliveries");
  };

  const onRefresh = async () => {
    setRefreshing(true);
    autoAssignAttemptedForDelivery.current = null;
    try {
      await refetch();
    } catch (err) {
      console.error("Refresh error:", err);
    } finally {
      setRefreshing(false);
    }
  };

  // ✅ Removed custom message for 'assigned' status
  const renderLoader = () => {
    return <BouncingLoader />;
  };


  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="px-4 py-3">
        <View className="flex-row items-center justify-between">
          <TouchableOpacity
            onPress={() => router.replace("/(tabs)/deliveries")}
            className="flex-row items-center"
          >
            <Ionicons name="arrow-back-outline" size={24} color="#242526" />
            <Text className="ml-2 text-lg font-bold text-[#242526]">Deliveries</Text>
          </TouchableOpacity>
          <View className="flex-row items-center gap-2">
            <TouchableOpacity onPress={() => setShowInfoModal(true)}>
              <Ionicons name="information-circle-outline" size={24} color="#0052CC" />
            </TouchableOpacity>
          </View>
        </View>
        <View className="my-3">
          <Text className="text-2xl font-bold text-black">
            {status === "assigned" ? "Dispatcher Assigned" : "Finding Dispatcher"}
          </Text>
          <View className="flex-row items-center  mt-1">
            <Text className="text-blue-600 text-sm capitalize">{delivery?.deliveryType} Delivery</Text>
          </View>
        </View>
      </View>


      {/* fix the loading here  */}
      {/* fix the loading here  */}
      {isLoading || isAssigning ? (
        <View className="flex-1 items-center justify-center">
          {renderLoader()}
        </View>
      ) : (
        <ScrollView
          className="flex-1"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {!delivery ?
            <View className="flex-1 items-center justify-center px-8">
              <Text className="text-gray-600 text-center">Delivery information not available.</Text>
              <TouchableOpacity
                className="mt-4 bg-blue-600 px-6 py-3 rounded-full"
                onPress={() => router.replace("/deliveries")}
              >
                <Text className="text-white font-semibold">Go to Deliveries</Text>
              </TouchableOpacity>
            </View> :

            <View className="p-4 items-center justify-center min-h-[400px]">
              {/* Delivery Summary */}
              <View className="w-full bg-gray-50 p-4 rounded-xl mb-6">
                <Text className="font-semibold text-gray-800 mb-2">Delivery Details</Text>
                <View className="flex-row items-center mb-2">
                  <MapPin size={16} color="#6B7280" />
                  <Text className="text-gray-600 ml-2 flex-1">
                    Pickup: {delivery?.pickup?.address || "N/A"}
                  </Text>
                </View>
                <View className="flex-row items-center mb-2">
                  <MapPin size={16} color="#6B7280" />
                  <Text className="text-gray-600 ml-2 flex-1">
                    Dropoff: {delivery?.delivery?.address || "N/A"}
                  </Text>
                </View>
                <View className="flex-row items-center">
                  <Clock size={16} color="#6B7280" />
                  <Text className="text-gray-600 ml-2">
                    Estimated time: ~{delivery?.estimatedDuration || 30} min
                  </Text>
                </View>
              </View>

              {/* Show matching animation only while still pending and no partner */}
              {status === "pending" && !delivery?.deliveryPartner && (
                <BouncingLoader message="Looking for a dispatcher in your area..." />
              )}

              {status === "assigned" && delivery?.deliveryPartner && (
                <View className="items-center">
                  <Text className="text-green-600 font-semibold text-lg">
                    Dispatcher assigned! Redirecting...
                  </Text>
                </View>
              )}

              <TouchableOpacity
                className="p-4 bg-gray-50 rounded-xl items-center mt-6 w-full"
                onPress={() => router.push("/profile/contact-support")}
              >
                <Text className="text-gray-600 text-sm">Need help?</Text>
                <Text className="text-blue-600 font-semibold text-sm mt-1">Contact Support</Text>

              </TouchableOpacity>
            </View>
          }
        </ScrollView>
      )}
      {/* Info Modal (unchanged) */}
      <Modal animationType="fade" transparent visible={showInfoModal} onRequestClose={() => setShowInfoModal(false)}>
        <View className="flex-1 justify-center items-center bg-black/50 p-6">
          <View className="bg-white rounded-2xl p-6 w-full max-w-sm">
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-xl font-bold text-black">Information</Text>
              <TouchableOpacity onPress={() => setShowInfoModal(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            <View className="mb-6">
              <View className="flex-row items-start mb-4">
                <Shield size={20} color="#3B82F6" />
                <View className="ml-3 flex-1">
                  <Text className="font-semibold text-blue-800 mb-1">Safety First</Text>
                  <Text className="text-blue-700 text-sm">All dispatchers are verified, insured, and background-checked.</Text>
                </View>
              </View>
              <View className="flex-row items-start">
                <Info size={20} color="#3B82F6" />
                <View className="ml-3 flex-1">
                  <Text className="font-semibold text-blue-800 mb-1">Auto‑Assignment</Text>
                  <Text className="text-blue-700 text-sm">We'll match you with the nearest available dispatcher. You'll be notified once a partner is assigned.</Text>
                </View>
              </View>
            </View>
            <TouchableOpacity className="bg-blue-600 py-3 rounded-full items-center" onPress={() => setShowInfoModal(false)}>
              <Text className="text-white font-semibold">Got it</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* No Dispatcher Modal */}
      <Modal animationType="none" transparent visible={showNoDispatcherModal} onRequestClose={dismissNoDispatcherModal}>
        <View className="flex-1 justify-end bg-black/50">
          <Animated.View style={{ transform: [{ translateY: slideAnim }], backgroundColor: "white", borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: "50%" }}>
            <View className="items-center mb-4">
              <Text className="text-xl font-bold text-black text-center">No Dispatcher Available</Text>
            </View>
            <View className="bg-gray-50 p-4 rounded-lg mb-4">
              <Text className="text-center text-gray-600">We couldn't find any dispatcher in your area right now. Don't worry – one of our couriers will be automatically assigned to your delivery shortly.</Text>
            </View>
            <View className="mb-4">
              <TouchableOpacity onPress={handleGoToDeliveries} className="flex-row items-center p-3 bg-blue-50 rounded-lg">
                <Home size={20} color="#1969fe" />
                <View className="flex-1 ml-3">
                  <Text className="font-semibold text-gray-800">Go to Deliveries</Text>
                  <Text className="text-xs text-gray-500 mt-1">Return to the deliveries overview. A dispatcher will be assigned automatically.</Text>
                </View>
              </TouchableOpacity>
            </View>
            <TouchableOpacity className="bg-gray-200 py-3 rounded-full items-center mb-10" onPress={dismissNoDispatcherModal}>
              <Text className="text-gray-700 font-semibold">Dismiss</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}