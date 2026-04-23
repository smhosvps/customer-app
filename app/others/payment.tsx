import { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Modal,
  Image
} from "react-native";
import { Check, Wallet, CreditCard, Clock, MapPin } from "lucide-react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGetCusomerWalletBalanceQuery, usePayDeliveryMutation } from "@/redux/features/deliveryApi/deliveryApi";
import { useGetUserQuery } from "@/redux/api/apiSlice";
import { PaystackProvider } from "react-native-paystack-webview";
import PaystackPaymentChooseType from "@/components/payment/PaystackPaymentChooseType";
import { Ionicons } from "@expo/vector-icons";
import SuccessIcon from "../../assets/images/success-icon.png";

type PaymentMethod = "wallet" | "paystack";

// ========== CUSTOM ROUNDING (same as other screens) ==========
const customRound = (num: number): number => {
  const fractional = num - Math.floor(num);
  return fractional < 0.5 ? Math.floor(num) : Math.ceil(num);
};

export default function PaymentScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { data: userData }: any = useGetUserQuery();
  const [payDelivery, { isLoading: isPayingDelivery }] = usePayDeliveryMutation();

  // Wallet balance query
  const {
    data: walletData,
    refetch: refetchWallet,
    isLoading: isWalletLoading
  } = useGetCusomerWalletBalanceQuery(undefined, {
    skip: !userData?.user?._id,
  });

  // Get params from previous screen
  const {
    deliveryId,
    deliveryOption,
    distance,
    amount,
    subtotal,
    tax,
    deliveryType,
    estimatedTime
  } = params;

  const deliveryDistance = parseFloat(distance as string) || 0;
  const rawTotalAmount = parseFloat(amount as string) || 0;
  const rawSubtotalAmount = parseFloat(subtotal as string) || 0;
  const rawTaxAmount = parseFloat(tax as string) || 0;

  // ✅ Apply custom rounding to all amounts
  const totalAmount = customRound(rawTotalAmount);
  const subtotalAmount = customRound(rawSubtotalAmount);
  const taxAmount = customRound(rawTaxAmount);

  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod>("wallet");
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paystackSuccess, setPaystackSuccess] = useState(false);
  const [countdown, setCountdown] = useState(3);

  // ✅ Round wallet balance for display and comparison
  const rawWalletBalance = walletData?.data?.balance || 0;
  const walletBalance = customRound(rawWalletBalance);
  const hasEnoughWalletBalance = walletBalance >= totalAmount;

  // Auto-navigate countdown effect
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (successModalVisible && countdown > 0) {
      timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
    } else if (successModalVisible && countdown === 0) {
      handleAutoNavigate();
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [successModalVisible, countdown]);

  const handleAutoNavigate = () => {
    setSuccessModalVisible(false);
    setCountdown(3);
    router.push({
      pathname: "/others/available-partners",
      params: { deliveryId },
    });
  };

  // Handle payment success from Paystack
  const handlePaystackSuccess = async (transaction: any) => {
    setPaystackSuccess(true);
    try {
      const response = await payDelivery({
        deliveryId: deliveryId as string,
        data: {
          deliveryType: deliveryOption,
          distance: deliveryDistance,
          paymentMethod: "paystack",
          amount: totalAmount,
          subtotal: subtotalAmount,
          tax: taxAmount,
          reference: transaction.reference
        },
      }).unwrap();

      if (response.success) {
        setSuccessModalVisible(true);
      }
    } catch (err: any) {
      console.error("Payment processing error:", err);
      Alert.alert("Error", err.data?.message || "Failed to process payment. Please try again.");
    } finally {
      setPaystackSuccess(false);
    }
  };

  const handlePaystackCancel = () => {
    Alert.alert("Payment Cancelled", "You cancelled the payment");
  };

  const handlePaystackError = (error: any) => {
    console.error("Paystack error:", error);
    Alert.alert("Payment Error", "An error occurred during payment. Please try again.");
  };

  // Direct navigation to choose-type when back is pressed (NO modal)
  const handleBackPress = () => {
    router.push({
      pathname: "/others/choose-type",
      params: { deliveryId: deliveryId as string },
    });
  };

  const handleWalletPayment = async () => {
    if (!deliveryId) {
      Alert.alert("Error", "Delivery ID not found");
      return;
    }

    if (!hasEnoughWalletBalance) {
      Alert.alert(
        "Insufficient Balance",
        `Your wallet balance (₦${walletBalance.toLocaleString()}) is insufficient for this delivery.`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Top Up", onPress: () => router.push("/(tabs)/wallet") }
        ]
      );
      return;
    }

    setIsProcessing(true);
    try {
      const response = await payDelivery({
        deliveryId: deliveryId as string,
        data: {
          deliveryType: deliveryOption,
          distance: deliveryDistance,
          paymentMethod: "wallet",
          amount: totalAmount,
          subtotal: subtotalAmount,
          tax: taxAmount,
          reference: `WALLET_${userData?.user?._id}_${Date.now()}`
        },
      }).unwrap();

      await refetchWallet();
      setSuccessModalVisible(true);
    } catch (error: any) {
      console.error("Wallet payment error:", error);
      let errorMessage = "Payment failed. Please try again.";
      if (error.data?.message) {
        errorMessage = error.data.message;
      } else if (error.data?.data?.deficit) {
        // Round deficit amount as well
        const deficit = customRound(error.data.data.deficit);
        errorMessage = `Insufficient balance. You need ₦${deficit.toLocaleString()} more.`;
      }
      Alert.alert("Payment Failed", errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSuccessModalClose = () => {
    setSuccessModalVisible(false);
    setCountdown(3);
    router.replace({
      pathname: "/others/available-partners",
      params: { deliveryId },
    });
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <PaystackProvider
        debug={__DEV__}
        publicKey="pk_test_e6cc577914dad17f263f0931a46d69479f303c26"
        currency="NGN"
      >

        <TouchableOpacity
          onPress={handleBackPress}
          className="flex-row items-center py-4 ml-4"
        >
          <Ionicons name="arrow-back-outline" size={24} color="#242526" />
          <Text className="text-lg font-bold text-[#242526]">Back</Text>
        </TouchableOpacity>
        <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
          {/* Title */}
          <Text className="text-2xl font-bold text-black mt-2">Payment</Text>
          <Text className="text-gray-500 text-base mt-2 leading-6">
            Complete your payment to confirm your delivery
          </Text>

          {/* Wallet Loading State */}
          {isWalletLoading && (
            <View className="mt-4 p-3 bg-blue-50 rounded-lg flex-row items-center justify-center">
              <ActivityIndicator size="small" color="#3B82F6" />
              <Text className="ml-2 text-blue-800 text-sm">Checking wallet balance...</Text>
            </View>
          )}

          {/* Order Summary Card */}
          <View className="mt-6 p-4 bg-blue-50 rounded-xl">
            <Text className="font-semibold text-gray-800 mb-3">Order Summary</Text>
            <View className="flex-row items-center mb-3">
              <MapPin size={16} color="#3B82F6" />
              <Text className="ml-2 text-gray-600 flex-1">
                Delivery Type: <Text className="font-semibold">{deliveryType}</Text>
              </Text>
            </View>
            <View className="flex-row items-center mb-3">
              <Clock size={16} color="#3B82F6" />
              <Text className="ml-2 text-gray-600 flex-1">
                Estimated Time: <Text className="font-semibold">{estimatedTime} minutes</Text>
              </Text>
            </View>
            <View className="border-t border-blue-200 pt-3 mt-1">
              <View className="flex-row justify-between mb-2">
                <Text className="text-gray-600">Subtotal:</Text>
                <Text className="font-medium">₦{subtotalAmount.toLocaleString()}</Text>
              </View>
              <View className="flex-row justify-between mb-2">
                <Text className="text-gray-600">Tax (7.5% VAT):</Text>
                <Text className="font-medium">₦{taxAmount.toLocaleString()}</Text>
              </View>
              <View className="border-t border-blue-200 pt-2 mt-1">
                <View className="flex-row justify-between">
                  <Text className="text-gray-800 font-semibold text-lg">Total:</Text>
                  <Text className="text-xl font-bold text-blue-600">
                    ₦{totalAmount.toLocaleString()}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Payment Methods */}
          <Text className="text-lg font-bold text-black mt-6 mb-3">Select Payment Method</Text>

          {/* Wallet Option */}
          <TouchableOpacity
            onPress={() => setSelectedPaymentMethod("wallet")}
            className={`flex-row items-center p-4 border rounded-xl mb-3 ${selectedPaymentMethod === "wallet"
              ? "border-blue-500 bg-blue-50"
              : "border-gray-200"
              }`}
          >
            <Wallet size={24} color={selectedPaymentMethod === "wallet" ? "#3B82F6" : "#6B7280"} />
            <View className="flex-1 ml-3">
              <Text className={`font-semibold ${selectedPaymentMethod === "wallet" ? "text-blue-600" : "text-gray-800"}`}>
                Pay with Wallet
              </Text>
              <Text className="text-xs text-gray-500 mt-1">
                {isWalletLoading ? "Loading balance..." : `Balance: ₦${walletBalance.toLocaleString()}`}
              </Text>
            </View>
            {selectedPaymentMethod === "wallet" && !isWalletLoading && <Check size={20} color="#3B82F6" />}
            {isWalletLoading && selectedPaymentMethod === "wallet" && <ActivityIndicator size="small" color="#3B82F6" />}
          </TouchableOpacity>

          {/* Paystack Option */}
          <TouchableOpacity
            onPress={() => setSelectedPaymentMethod("paystack")}
            className={`flex-row items-center p-4 border rounded-xl mb-3 ${selectedPaymentMethod === "paystack"
              ? "border-blue-500 bg-blue-50"
              : "border-gray-200"
              }`}
          >
            <CreditCard size={24} color={selectedPaymentMethod === "paystack" ? "#3B82F6" : "#6B7280"} />
            <View className="flex-1 ml-3">
              <Text className={`font-semibold ${selectedPaymentMethod === "paystack" ? "text-blue-600" : "text-gray-800"}`}>
                Pay with Card/Bank
              </Text>
              <Text className="text-xs text-gray-500 mt-1">Paystack (Cards, Bank Transfer, USSD)</Text>
            </View>
            {selectedPaymentMethod === "paystack" && <Check size={20} color="#3B82F6" />}
          </TouchableOpacity>

          {/* Payment Button Section */}
          <View className="mt-6">

            {selectedPaymentMethod === "paystack" && (
              <PaystackPaymentChooseType
                amount={totalAmount}
                email={userData?.user?.email || ""}
                deliveryId={deliveryId as string}
                deliveryCode={`DEL-${Date.now().toString().slice(-6)}`}
                onSuccess={handlePaystackSuccess}
                onCancel={handlePaystackCancel}
                onError={handlePaystackError}
              />
            )}

            {selectedPaymentMethod === "wallet" && (
              <View className="w-full">
                <TouchableOpacity
                  onPress={handleWalletPayment}
                  disabled={isProcessing || !hasEnoughWalletBalance || isPayingDelivery || isWalletLoading}
                  className={`w-full py-4 px-6 rounded-full items-center ${isProcessing || !hasEnoughWalletBalance || isPayingDelivery || isWalletLoading
                    ? "bg-gray-300"
                    : "bg-[#1969fe]"
                    }`}
                >
                  {isProcessing || isPayingDelivery || isWalletLoading ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text className="text-white text-base font-semibold">
                      {hasEnoughWalletBalance
                        ? `Pay ₦${totalAmount.toLocaleString()} with Wallet`
                        : "Insufficient Balance"}
                    </Text>
                  )}
                </TouchableOpacity>

                {!hasEnoughWalletBalance && !isWalletLoading && (
                  <TouchableOpacity
                    onPress={() => router.push("/(tabs)/wallet")}
                    className="mt-3 py-3 px-4 rounded-full border-2 border-blue-500 items-center"
                  >
                    <Text className="text-blue-600 text-sm font-semibold">Top Up Wallet</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>

          {/* Note */}
          <View className="mt-6 p-3 bg-yellow-50 rounded-lg mb-4">
            <Text className="text-yellow-800 text-sm">
              💡 By completing this payment, you agree to our terms of service and authorize this charge.
            </Text>
          </View>
        </ScrollView>

        {/* Success Modal with Auto-navigation */}
        <Modal
          animationType="fade"
          transparent={true}
          visible={successModalVisible}
          onRequestClose={handleSuccessModalClose}
        >
          <View className="flex-1 justify-center items-center bg-black/50">
            <View className="bg-white rounded-2xl p-6 w-4/5 max-w-sm">
              <TouchableOpacity
                className="items-end"
                onPress={handleSuccessModalClose}
              >
                <Ionicons name="close" size={24} color="gray" />
              </TouchableOpacity>
              <View className="items-center mb-4">
                <View className=" items-center justify-center mb-3">
                  <Image
                    source={SuccessIcon}
                    className="w-16 h-16 mr-3"
                    resizeMode="contain"
                  />
                </View>
                <Text className="text-xl font-bold text-black text-center">Payment Successful!</Text>
              </View>
              <View className="bg-gray-50 p-4 rounded-lg mb-4">
                <Text className="text-center text-gray-600">
                  Your payment has been processed successfully. We're now finding the best dispatcher for you.
                </Text>
              </View>
              <View className="bg-blue-50 p-3 rounded-lg mb-4">
                <Text className="text-center text-blue-800 text-sm">
                  Amount Paid: ₦{totalAmount.toLocaleString()}
                </Text>
                <Text className="text-center text-blue-800 text-sm">
                  Payment Method: {selectedPaymentMethod === "wallet" ? "Wallet" : "Paystack"}
                </Text>
              </View>
              <View className="bg-gray-100 p-2 rounded-lg mb-3">
                <Text className="text-center text-gray-600 text-sm">
                  Redirecting in {countdown} seconds...
                </Text>
              </View>
              <TouchableOpacity
                className="bg-blue-500 py-3 rounded-full items-center"
                onPress={handleSuccessModalClose}
              >
                <Text className="text-white font-semibold">Find Dispatcher</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </PaystackProvider>
    </SafeAreaView>
  );
}