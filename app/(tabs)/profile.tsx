import { View, Text, ScrollView, TouchableOpacity, Modal, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import {
  ChevronRight,
  LogOut,
  Lock,
  User,
  MapPin,
  HelpCircle,
  FileText,
} from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGetUserQuery, useLogoutMutation } from "@/redux/api/apiSlice";
import UpdateProfilePicture from "@/components/profilePictureUpdate/UpdateProfilePicture";
import { useState, useEffect } from "react";
import { clearCredentials } from "@/redux/features/auth/authSlice";
import { useDispatch } from "react-redux";
import { useAuth } from "@/context/auth";
import Svg, { Path } from "react-native-svg";
import {
  GoogleSignin
} from "@react-native-google-signin/google-signin";


const TrashSharpIcon = ({ size = 20, color = "#1969fe" }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 6h18M8 6V4h8v2M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M10 11v5M14 11v5"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </Svg>
);

export default function ProfileScreen() {
  const router = useRouter();
  const { data, isLoading: isUserLoading }: any = useGetUserQuery();
  const [logoutMutation, { isLoading: isLogoutLoading }] = useLogoutMutation();
  const dispatch = useDispatch<any>();
  const { logout: authLogout } = useAuth();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Configure Google Sign-In
  useEffect(() => {
    GoogleSignin.configure({
      webClientId: "723785150509-8h2v3qin0deo3jrknm9mn2pf09ju7r95.apps.googleusercontent.com",
      iosClientId: "723785150509-ag0k4lgls2qaq78enj48brdepmlgq2mj.apps.googleusercontent.com",
      offlineAccess: false,
    });
  }, []);

  const menuItems = [
    {
      label: "Personal Information",
      subtitle: "Update your name, phone number, and email.",
      icon: User,
      route: "profile/personal-info",
    },
    {
      label: "Saved Addresses",
      subtitle: "Add home, work, and frequently used locations.",
      icon: MapPin,
      route: "profile/saved-addresses",
    },
    {
      label: "Security & Login",
      subtitle: "Change your password and manage login options.",
      icon: Lock,
      route: "profile/security-login",
    },
    {
      label: "Help & Support",
      subtitle: "Get assistance or report an issue.",
      icon: HelpCircle,
      route: "profile/help-support",
    },
    {
      label: "Legal & Policies",
      subtitle: "View terms of use and privacy policy.",
      icon: FileText,
      route: "profile/legal-policies",
    },
  ];

  const handleLogout = async () => {
    try {
      // 1. Sign out from Google first (if signed in with Google)
      try {
        // For GoogleSignin v7+, use getCurrentUser() to check if signed in
        const currentUser = await GoogleSignin.getCurrentUser();
        if (currentUser) {
          await GoogleSignin.signOut();
          console.log("Google sign-out successful");
        }
      } catch (googleError) {
        console.error("Google sign-out error:", googleError);
        // Continue with logout even if Google sign-out fails
      }

      // 2. Call backend logout
      await logoutMutation().unwrap();

      // 3. Clear local state
      dispatch(clearCredentials());
      authLogout();

      // 4. Close modal and navigate
      setShowLogoutModal(false);
      router.replace("/auth/onboarding");
    } catch (err) {
      console.error("Logout failed:", err);
      setShowLogoutModal(false);
    }
  };

  const openLogoutConfirmation = () => setShowLogoutModal(true);
  const closeLogoutConfirmation = () => setShowLogoutModal(false);

  // Combined loading state
  const isLoading = isUserLoading || isLogoutLoading;

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView className="px-4" showsVerticalScrollIndicator={false}>
        <Text className="text-gray-800 text-2xl font-bold mt-3">Profile</Text>
        <Text className="text-gray-600 py-1.5">
          Manage your personal details, addresses, and app preferences.
        </Text>

        {/* Profile Header Card */}
        <View className="bg-[#1969fe] px-4 py-3 rounded-3xl mt-3">
          {isUserLoading ? (
            <View className="items-center py-8">
              <ActivityIndicator size="large" color="#fff" />
              <Text className="text-white mt-2">Loading profile...</Text>
            </View>
          ) : (
            <>
              <UpdateProfilePicture />
              <View className="flex-row items-center justify-between mb-1">
                <View className="flex-1">
                  <Text className="text-white text-2xl font-bold">
                    {data?.user?.firstName} {data?.user?.lastName}
                  </Text>
                  <Text className="text-blue-100 text-sm md:text-base mt-1">
                    {data?.user?.phone || 'No phone number'}
                  </Text>
                  <Text className="text-blue-100 text-sm md:text-base mt-1">
                    {data?.user?.email}
                  </Text>
                </View>
                <TouchableOpacity
                  className="bg-white px-4 py-4 rounded-full self-end"
                  onPress={() => router.push("/profile/edit-user-info")}
                  disabled={isLoading}
                >
                  <Text className="text-[#1969fe] font-semibold">Edit profile</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>

        {/* Menu Items */}
        <View className="px-4 py-6">
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              onPress={() => router.push(item.route as any)}
              className="flex-row items-center justify-between py-4 border-b border-gray-100"
              disabled={isLoading}
            >
              <View className="flex-1 flex-row items-center">
                <View className="w-12 h-12 bg-gray-100 rounded-full items-center justify-center mr-3">
                  <item.icon size={20} color="#1969fe" />
                </View>
                <View className="flex-1">
                  <Text className="text-gray-900 font-semibold text-base">
                    {item.label}
                  </Text>
                  <Text className="text-gray-500 text-sm mt-0.5">
                    {item.subtitle}
                  </Text>
                </View>
              </View>
              <ChevronRight size={20} color="#999" />
            </TouchableOpacity>
          ))}

          {/* Logout Button */}
          <TouchableOpacity
            className="flex-row items-center justify-between py-4 mb-11"
            onPress={openLogoutConfirmation}
            disabled={isLoading}
          >
            <View className="flex-1 flex-row items-center">
              <View className="w-10 h-10 bg-red-100 rounded-lg items-center justify-center mr-3">
                <LogOut size={20} color="#FF3333" />
              </View>
              <View className="flex-1">
                <Text className="text-gray-900 font-semibold text-base">
                  Log Out
                </Text>
                <Text className="text-gray-500 text-sm mt-0.5">
                  Sign out of your account securely.
                </Text>
              </View>
            </View>
            <ChevronRight size={20} color="#999" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push("/profile/delete-account")}
            className="mb-10 bg-[#991616] flex-row justify-center p-4 rounded-full items-center gap-2 mt-3">
            <TrashSharpIcon size={17} color="#fafafa" />
            <Text className="text-white font-semibold">Delete Account</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Logout Confirmation Modal */}
      <Modal
        visible={showLogoutModal}
        transparent={true}
        animationType="slide"
        onRequestClose={closeLogoutConfirmation}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl px-4 md:px-8 pt-4 min-h-64">
            <View className="items-center mb-4">
              <View className="w-12 h-1.5 bg-gray-400 rounded-full mb-4" />
            </View>

            <Text className="text-xl md:text-2xl font-semibold mb-6 text-gray-800 text-center">
              Are you sure you want to log out?
            </Text>

            {isLogoutLoading ? (
              <View className="items-center justify-center py-4">
                <ActivityIndicator size="large" color="#0052FF" />
                <Text className="mt-2 text-gray-600">
                  Logging out...
                </Text>
              </View>
            ) : (
              <View className="flex-row justify-between gap-4">
                <TouchableOpacity
                  className="flex-1 py-4 rounded-full items-center bg-gray-100"
                  onPress={closeLogoutConfirmation}
                  disabled={isLogoutLoading}
                >
                  <Text className="text-gray-800 text-base md:text-xl font-medium">
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  className="flex-1 py-4 rounded-full items-center bg-red-500"
                  onPress={handleLogout}
                  disabled={isLogoutLoading}
                >
                  <Text className="text-white text-base md:text-xl font-medium">
                    Log Out
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}