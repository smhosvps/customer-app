import { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Image,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import AntDesign from "@expo/vector-icons/AntDesign";
import Ionicons from "@expo/vector-icons/Ionicons";
import { PaystackProvider } from "react-native-paystack-webview";
import PaystackPayment from "@/components/payment/PaystackPayment";
import { useGetUserQuery } from "@/redux/api/apiSlice";
import { useGetWalletBalanceQuery } from "@/redux/features/wallet/walletApi";
import { router } from "expo-router";

// ========== CUSTOM ROUNDING (same as other screens) ==========
const customRound = (num: number): number => {
  const fractional = num - Math.floor(num);
  return fractional < 0.5 ? Math.floor(num) : Math.ceil(num);
};

export default function TopUpScreen() {
  const navigation = useNavigation();
  const { data: userData }: any = useGetUserQuery();
  const { data: walletData, refetch } = useGetWalletBalanceQuery({});

  const [amount, setAmount] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [formattedBalance, setFormattedBalance] = useState("₦0");

  useEffect(() => {
    if (walletData?.data?.wallet) {
      const rawBalance = walletData.data.wallet.balance;
      // Use custom rounding for consistency
      const rounded = customRound(rawBalance);
      setFormattedBalance(`₦${rounded.toLocaleString()}`);
    }
  }, [walletData]);

  const handleAmountChange = (text: string) => {
    const numericText = text.replace(/[^0-9]/g, "");
    setAmount(numericText);
  };

  const getFormattedAmount = () => {
    if (!amount) return "0";
    const num = parseInt(amount);
    return isNaN(num) ? "0" : num.toLocaleString();
  };

  const getNumericAmount = () => {
    if (!amount) return 0;
    const num = parseInt(amount);
    return isNaN(num) ? 0 : num;
  };

  const handleQuickAmount = (quickAmount: number) => {
    setAmount(quickAmount.toString());
  };

  const handlePaymentSuccess = () => {
    refetch();
    setShowSuccess(true);
    setAmount("");
  };

  const handlePaymentError = (error: any) => {
    console.error("Payment error:", error);
    setErrorMessage(error?.data?.message || "An error occurred during payment. Please try again.");
    setShowError(true);
  };

  const closeSuccessModal = () => {
    setShowSuccess(false);
    navigation.goBack();
  };

  const closeErrorModal = () => {
    setShowError(false);
    setErrorMessage("");
  };

  const numericAmount = getNumericAmount();
  const isAmountValid = numericAmount >= 500;

  return (
    <PaystackProvider
      debug={process.env.NODE_ENV === "development"}
      publicKey={
        process.env.EXPO_PUBLIC_PAYSTACK_PUBLIC_KEY ||
        "pk_test_e6cc577914dad17f263f0931a46d69479f303c26"
      }
      currency="NGN"
      defaultChannels={["card", "bank", "mobile_money"]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1 bg-white"
      >
        <SafeAreaView className="flex-1 bg-white">
          <View className="flex-row justify-between items-center px-4 py-3">
            <View className="flex-row justify-start gap-2 items-center">
              <TouchableOpacity onPress={() => router.back()}>
                <Ionicons name="arrow-back-outline" size={24} color="#242526" />
              </TouchableOpacity>
              <Text className="text-lg font-normal text-[#242526]">Back</Text>
              <View className="w-6" />
            </View>
          </View>

          <View className="px-4 pb-4 pt-2">
            <Text className="text-2xl font-bold text-black mb-2 font-inter-bold">
              Top up your wallet
            </Text>
            <Text className="text-[14px] text-gray-500 leading-5 font-inter-regular">
              Track your delivery progress and other information.
            </Text>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 40 }}
          >
            {/* Current Balance */}
            <View className="bg-[#1969fe] mx-4 my-4 p-5 rounded-xl items-center">
              <Text className="text-sm text-gray-100 mb-2">
                Current Balance
              </Text>
              <Text className="text-3xl font-bold text-white">
                {formattedBalance}
              </Text>
            </View>

            {/* Description */}
            <View className="px-4 py-3">
              <Text className="text-sm text-gray-500 leading-5">
                Choose how much you want to add and your preferred payment
                method.
              </Text>
            </View>

            {/* Quick Amount Buttons */}
            <View className="px-4 py-5">
              <Text className="text-sm font-semibold text-black mb-3">
                Quick Select
              </Text>
              <View className="flex-row flex-wrap gap-3">
                {[1000, 2500, 5000, 10000, 15000, 20000].map((quickAmount) => (
                  <TouchableOpacity
                    key={quickAmount}
                    className={`px-5 py-3 rounded-lg border ${
                      amount === quickAmount.toString()
                        ? "bg-[#1969fe] border-[#1969fe]"
                        : "border-gray-200"
                    }`}
                    onPress={() => handleQuickAmount(quickAmount)}
                  >
                    <Text
                      className={`text-sm font-semibold ${
                        amount === quickAmount.toString()
                          ? "text-white"
                          : "text-gray-600"
                      }`}
                    >
                      ₦{quickAmount.toLocaleString()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Amount Input */}
            <View className="px-4 py-5">
              <Text className="text-sm font-semibold text-black mb-3">
                Or Enter Custom Amount
              </Text>
              <View className="flex-row items-center border-2 border-gray-200 rounded-xl px-4 py-4 mb-2">
                <Text className="text-xl font-semibold text-black mr-2">
                  ₦
                </Text>
                <TextInput
                  className="flex-1 text-xl font-semibold text-black p-0"
                  value={getFormattedAmount()}
                  onChangeText={handleAmountChange}
                  placeholder="0"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="numeric"
                  maxLength={9}
                />
              </View>
              <Text className="text-xs text-gray-500 mb-1">
                Minimum top-up: ₦500
              </Text>

              {numericAmount > 0 && numericAmount < 500 && (
                <Text className="text-xs text-red-500">
                  Amount must be at least ₦500
                </Text>
              )}
            </View>

            {/* Paystack Payment Component */}
            <View className="px-4 py-5">
              {isAmountValid ? (
                <PaystackPayment
                  amount={numericAmount}
                  email={userData?.user?.email || ""}
                  onSuccess={handlePaymentSuccess}
                  onError={handlePaymentError}
                />
              ) : (
                <View className="bg-gray-200 p-4 rounded-full items-center">
                  <Text className="text-gray-500 text-base font-semibold">
                    {numericAmount === 0
                      ? "Enter amount"
                      : "Minimum amount is ₦500"}
                  </Text>
                </View>
              )}
            </View>
          </ScrollView>

          {/* Success Modal */}
          <Modal visible={showSuccess} transparent={true} animationType="fade">
            <View className="flex-1 bg-black/50 justify-center px-6">
              <View className="bg-white rounded-3xl px-6 py-8 items-center">
                <TouchableOpacity
                  className="absolute top-4 right-4 z-10"
                  onPress={closeSuccessModal}
                >
                  <AntDesign name="close" size={24} color="#000" />
                </TouchableOpacity>

                <Image
                  source={require("@/assets/images/success-icon.png")}
                  className="w-24 h-24 mb-5"
                />

                <Text className="text-xl font-bold text-black mb-3 text-center">
                  Wallet Funded Successfully!
                </Text>
                <Text className="text-sm text-gray-500 text-center leading-5 mb-6">
                  You’re all set for your next delivery.
                </Text>

                <TouchableOpacity
                  className="bg-[#1969fe] w-full py-4 rounded-full items-center"
                  onPress={closeSuccessModal}
                >
                  <Text className="text-white text-base font-semibold">
                    Back to Wallet
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>

          {/* Error Modal */}
          <Modal visible={showError} transparent={true} animationType="fade">
            <View className="flex-1 bg-black/50 justify-center px-6">
              <View className="bg-white rounded-3xl px-6 py-8 items-center">
                <TouchableOpacity
                  className="absolute top-4 right-4 z-10"
                  onPress={closeErrorModal}
                >
                  <AntDesign name="close" size={24} color="#000" />
                </TouchableOpacity>

                <View className="w-24 h-24 bg-red-100 rounded-full items-center justify-center mb-5">
                  <AntDesign name="closecircleo" size={48} color="#EF4444" />
                </View>

                <Text className="text-xl font-bold text-black mb-3 text-center">
                  Payment Failed
                </Text>
                <Text className="text-sm text-gray-500 text-center leading-5 mb-6">
                  {errorMessage}
                </Text>

                <TouchableOpacity
                  className="bg-[#1969fe] w-full py-4 rounded-full items-center"
                  onPress={closeErrorModal}
                >
                  <Text className="text-white text-base font-semibold">
                    Try Again
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </PaystackProvider>
  );
}