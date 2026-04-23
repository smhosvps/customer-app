import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { ChevronRight } from "lucide-react-native";
// import { useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

export default function SecurityLoginScreen() {
  const router = useRouter();
  // const [biometricsEnabled, setBiometricsEnabled] = useState(true);

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView className="flex-1">
        {/* Header */}
        <View className="px-4 py-4 border-b border-gray-100">
          <TouchableOpacity
            onPress={() => router.back()}
            className="flex-row items-center mb-4"
          >
            <Ionicons name="arrow-back-outline" size={24} color="#242526" />
                <Text className="text-lg font-normal text-[#242526] ml-1">Back</Text>
          </TouchableOpacity>
          <Text className="text-2xl font-bold text-gray-900">
            Security & Login
          </Text>
          <Text className="text-gray-600 mt-2">
            Control how you access your account and protect your information.
          </Text>
        </View>

        <View className="px-4 py-6">
             {/* Change Password */}
             <TouchableOpacity
            onPress={() => router.push("/profile/change-password")}
            className="flex-row items-center justify-between py-4 border-b border-gray-100"
          >
            <View>
              <Text className="text-gray-900 font-semibold">
                Change Password
              </Text>
              <Text className="text-gray-600 text-sm mt-1">
                Update your login password.
              </Text>
            </View>
            <ChevronRight size={20} color="#999" />
          </TouchableOpacity>
          {/* Biometrics Login */}

          {/* <View className="flex-row items-center justify-between py-4 border-b border-gray-100">
            <View className="flex-1">
              <Text className="text-gray-900 font-semibold">
                Biometrics login
              </Text>
              <Text className="text-gray-600 text-sm mt-1">
                Offers seamless and highly secure login
              </Text>
            </View>
            <Switch
              value={biometricsEnabled}
              onValueChange={setBiometricsEnabled}
            />
          </View> */}

          {/* Two-Step Verification */}
          {/* <View className="flex-row items-center justify-between py-4 border-b border-gray-100">
            <View className="flex-1">
              <Text className="text-gray-900 font-semibold">
                Two-Step Verification
              </Text>
              <Text className="text-gray-600 text-sm mt-1">
                Add extra security to your account.
              </Text>
            </View>
            <Text className="text-green-600 font-semibold">Turn on</Text>
          </View> */}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
