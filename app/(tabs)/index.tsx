// app/(tabs)/home.tsx
import { useCallback, useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Image, Platform, useWindowDimensions, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Feather from "@expo/vector-icons/Feather";
import { router } from "expo-router";
import NotificationBadge from "@/components/NotificationBadge";
import { useGetUserQuery } from "@/redux/api/apiSlice";
import { getUserPushToken } from "../_layout";
import { useUpdatePushTokenMutation } from "@/redux/features/user/userApi";
import { useGetUserNotificationsQuery } from "@/redux/features/notificationsApi/notificationApi";

// Skeleton Loader Component with responsive scaling
const SkeletonLoader = () => {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  return (
    <View className="flex-1 bg-white px-4" style={{ paddingHorizontal: isTablet ? 24 : 16 }}>
      {/* Header Skeleton */}
      <View className="flex-row justify-between items-center py-3">
        <View className="flex-row items-center gap-3">
          <View className={`${isTablet ? 'w-14 h-14' : 'w-10 h-10'} rounded-full bg-gray-200`} style={{ opacity: 0.3 }} />
          <View>
            <View className={`${isTablet ? 'w-32' : 'w-24'} h-3 bg-gray-200 rounded mb-2`} style={{ opacity: 0.3 }} />
            <View className={`${isTablet ? 'w-48' : 'w-32'} h-4 bg-gray-200 rounded`} style={{ opacity: 0.3 }} />
          </View>
        </View>
        <View className={`${isTablet ? 'w-10 h-10' : 'w-8 h-8'} bg-gray-200 rounded-full`} style={{ opacity: 0.3 }} />
      </View>

      {/* Title Section Skeleton */}
      <View className="mt-3 mb-6">
        <View className={`${isTablet ? 'w-96' : 'w-64'} h-7 bg-gray-200 rounded mb-2`} style={{ opacity: 0.3 }} />
        <View className="w-full h-12 bg-gray-200 rounded" style={{ opacity: 0.3 }} />
      </View>

      {/* Action Cards Skeleton - Responsive grid for tablet */}
      <View className={isTablet ? 'flex-row flex-wrap -mx-2' : ''}>
        {[1, 2].map((item) => (
          <View
            key={item}
            className={isTablet ? 'w-1/2 px-2' : ''}
          >
            <View className="bg-gray-100 rounded-2xl p-4 mb-4">
              <View className="flex-row justify-between">
                <View className={isTablet ? 'w-3/5' : 'w-[57%]'}>
                  <View className={`${isTablet ? 'w-40' : 'w-32'} h-5 bg-gray-200 rounded mb-2`} style={{ opacity: 0.3 }} />
                  <View className="w-full h-16 bg-gray-200 rounded" style={{ opacity: 0.3 }} />
                </View>
                <View className={`${isTablet ? 'w-24 h-24' : 'w-20 h-20'} bg-gray-200 rounded`} style={{ opacity: 0.3 }} />
              </View>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const isLargeScreen = width >= 1024;

  const { data: userData, isLoading: userLoading, isSuccess: userLoaded, refetch: refetchUser }: any = useGetUserQuery();
  const { refetch: refetchNotifications } = useGetUserNotificationsQuery(undefined, {
    pollingInterval: 30000,
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });
  const [updatePushToken, { isLoading: isUpdating }] = useUpdatePushTokenMutation();

  const user = userData?.user;
  const [tokenUpdated, setTokenUpdated] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Auto-update push token when user data is loaded
  useEffect(() => {
    const sendPushTokenToBackend = async () => {
      if (userLoaded && user?._id && !tokenUpdated) {
        try {
          const playerId = await getUserPushToken();

          if (playerId) {
            console.log('Found OneSignal Player ID:', playerId);
            await updatePushToken({
              playerId: playerId,
              deviceType: Platform.OS
            }).unwrap();
            console.log('Push token successfully updated for user:', user._id);
            setTokenUpdated(true);
          } else {
            console.log('No OneSignal Player ID found in AsyncStorage');
          }
        } catch (error) {
          console.error('Failed to update push token:', error);
        }
      }
    };

    sendPushTokenToBackend();
  }, [userLoaded, user?._id, updatePushToken, tokenUpdated]);

  const getUserFullName = () => {
    if (user?.firstName && user?.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    return "Ayawari Malafakumo B.";
  };

  const getAvatarUrl = () => {
    if (user?.avatar?.url) {
      return user.avatar.url;
    }
    return "https://cdn-icons-png.flaticon.com/512/147/147142.png";
  };

  // Pull to refresh function
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      // Refetch both user data and notifications
      await Promise.all([
        refetchUser(),
        refetchNotifications()
      ]);
      console.log('Home screen refreshed successfully');
    } catch (error) {
      console.error('Error refreshing home screen:', error);
    } finally {
      setRefreshing(false);
    }
  }, [refetchUser, refetchNotifications]);

  // Manual notification refresh (can be called from NotificationBadge)
  const handleNotificationRefresh = useCallback(async () => {
    try {
      await refetchNotifications();
      console.log('Notifications refreshed manually');
    } catch (error) {
      console.error('Error refreshing notifications:', error);
    }
  }, [refetchNotifications]);

  if (userLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <ScrollView showsVerticalScrollIndicator={false}>
          <SkeletonLoader />
        </ScrollView>
      </SafeAreaView>
    );
  }


  // Responsive padding and spacing
  const containerPadding = isTablet ? 24 : 16;
  const avatarSize = isTablet ? 60 : 56;
  const titleSize = isTablet ? '3xl' : '2xl';
  const descriptionSize = isTablet ? 'base' : 'sm';
  const cardTitleSize = isTablet ? '3xl' : '2xl';


  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#3b82f6']} // Android
            tintColor="#3b82f6" // iOS
            title="Refreshing..." // iOS
            titleColor="#3b82f6" // iOS
          />
        }
      >
        {/* Header */}

        <View className="flex-row justify-between items-center" style={{ paddingHorizontal: containerPadding, paddingVertical: 12 }}>
          <View className="flex-row items-center gap-3">
            <TouchableOpacity onPress={() => router.push("/(tabs)/profile")}>
              <Image
                source={{ uri: getAvatarUrl() }}
                style={{ width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2 }}
              />
            </TouchableOpacity>

            <View>
              <Text className="text-xs text-gray-400 font-inter-regular">
                Welcome Back
              </Text>
              <Text className={`text-${isTablet ? 'base' : 'sm'} font-semibold text-black font-inter-semibold`}>
                {getUserFullName()}
              </Text>
            </View>
          </View>
          <NotificationBadge
            onRefresh={handleNotificationRefresh}
            isRefreshing={refreshing}
          />
        </View>

        {/* Main Title */}
        <View style={{ paddingHorizontal: containerPadding, marginTop: 12, marginBottom: 24 }}>
          <Text className={`text-${titleSize} font-bold text-black mb-2 font-inter-bold`}>
            What Would You Like to Do Today?
          </Text>
          <Text className={`text-${descriptionSize} text-gray-500 leading-5 font-inter-regular max-w-${isLargeScreen ? '2xl' : 'full'}`}>
            Send or receive items with speed and confidence, we'll handle it
            safely, from pickup to drop-off.
          </Text>
        </View>


        {/* Action Cards - Responsive grid */}
        <View className={`flex-1 ${isTablet ? 'flex-row flex-wrap px-2' : 'flex-col'}`}>
          {[
            {
              id: 'send',
              title: 'Send a package',
              description: 'Book a pickup and we\'ll deliver your item quickly and securely right to their doorstep.',
              image: require("../../assets/images/send-package.png"),
              route: "/others/send-packages",
              color: 'bg-blue-50/90'
            },
            {
              id: 'receive',
              title: 'Receive a package',
              description: 'Receive a delivery and we\'ll deliver your item quickly and securely right to your doorstep.',
              image: require("../../assets/images/recieve-package.png"),
              route: "/others/recieve-packages",
              color: 'bg-blue-50/90'
            }
          ].map((card: any) => (
            <TouchableOpacity
              key={card.id}
              onPress={() => router.push(card.route)}
              className={isTablet ? 'w-1/2 p-2' : 'w-full px-4 mb-4'}
            >
              <View className={`${card.color} rounded-2xl p-4 backdrop-blur-sm`}>
                <View className="relative">
                  {/* Text content */}
                  <View className={isTablet ? 'w-3/5' : 'w-[57%]'}>
                    <Text className={`text-${cardTitleSize} font-bold text-black mb-2 font-inter-bold`}>
                      {card.title}
                    </Text>
                    <Text className="text-[13px] text-gray-500 leading-4 mb-3 font-inter-regular">
                      {card.description}
                    </Text>
                  </View>

                  {/* Arrow button */}
                  <TouchableOpacity
                    onPress={() => router.push(card.route)}
                    className="absolute top-0 right-2"
                  >
                    <Feather name="arrow-right" size={23} color="#0052CC" />
                  </TouchableOpacity>

                  {/* Image */}
                  <View className="justify-end items-end mr-3" style={{ marginTop: -8 }}>
                    <Image
                      source={card.image}
                      style={{
                        // width: imageSize, 
                        // height: imageSize,
                        resizeMode: "contain"
                      }}
                    />
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Refresh indicator at bottom */}
        {refreshing && (
          <View className="py-4">
            <Text className="text-xs text-blue-500 text-center">
              Refreshing...
            </Text>
          </View>
        )}

        {/* Optional: Show loading indicator while updating token */}
        {isUpdating && (
          <View className="mx-4 mb-2">
            <Text className="text-xs text-blue-500 text-center">
              Updating notification settings...
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}