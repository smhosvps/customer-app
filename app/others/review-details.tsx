
import { useState } from "react"
import { View, Text, TouchableOpacity, ScrollView, Modal } from "react-native"
import { ArrowLeft, MapPin, User, Bike, Wallet, Globe, Check, X } from "lucide-react-native"
import { useRouter } from "expo-router"
import { SafeAreaView } from "react-native-safe-area-context"

type PaymentMethod = "wallet" | "online"

export default function ReviewDeliveryDetails() {
  const router = useRouter()
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("wallet")
  const [showSuccessModal, setShowSuccessModal] = useState(false)

  const handleContinue = () => {
    setShowSuccessModal(true)
  }

  const handleTrackDelivery = () => {
    setShowSuccessModal(false)
    // Navigate to tracking screen
    router.push("/(tabs)/profile")
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
        {/* Header */}
        <TouchableOpacity onPress={() => router.back()} className="flex-row items-center py-4">
          <ArrowLeft size={20} color="#000" />
          <Text className="ml-2 text-base text-black">Back</Text>
        </TouchableOpacity>

        {/* Title */}
        <Text className="text-2xl font-bold text-black mt-2">Review Your Delivery Details</Text>
        <Text className="text-gray-500 text-base mt-2 leading-6">
          Double-check your pickup, drop-off, and package info before sending. Once you confirm, we'll match you with
          the nearest rider for a fast and secure delivery.
        </Text>

        {/* Pickup Details */}
        <Text className="text-lg font-semibold text-black mt-6 mb-4">Pickup Details</Text>

        <View className="border-b border-gray-100 pb-4 mb-4">
          <View className="flex-row items-start">
            <MapPin size={18} color="#9ca3af" className="mt-1" />
            <View className="ml-3 flex-1">
              <Text className="text-gray-400 text-sm">Pickup address</Text>
              <Text className="text-black text-base mt-1">Ignatius Ajuru University of Education</Text>
            </View>
          </View>
        </View>

        <View className="border-b border-gray-100 pb-4 mb-4">
          <View className="flex-row items-start">
            <User size={18} color="#9ca3af" className="mt-1" />
            <View className="ml-3 flex-1">
              <Text className="text-gray-400 text-sm">Sender</Text>
              <Text className="text-black text-base mt-1">Sunday Kingsley Uchenna</Text>
              <Text className="text-black text-base">+234 902 284 9307</Text>
            </View>
          </View>
        </View>

        {/* Dropoff Details */}
        <Text className="text-lg font-semibold text-black mt-4 mb-4">Dropoff Details</Text>

        <View className="border-b border-gray-100 pb-4 mb-4">
          <View className="flex-row items-start">
            <MapPin size={18} color="#9ca3af" className="mt-1" />
            <View className="ml-3 flex-1">
              <Text className="text-gray-400 text-sm">Dropoff address</Text>
              <Text className="text-black text-base mt-1">12 Omereji Street Salvation Ministries</Text>
            </View>
          </View>
        </View>

        <View className="border-b border-gray-100 pb-4 mb-4">
          <View className="flex-row items-start">
            <User size={18} color="#9ca3af" className="mt-1" />
            <View className="ml-3 flex-1">
              <Text className="text-gray-400 text-sm">Receiver</Text>
              <Text className="text-black text-base mt-1">Pricy Pepple</Text>
              <Text className="text-black text-base">+234 703 148 8179</Text>
            </View>
          </View>
        </View>

        {/* Delivery Type */}
        <Text className="text-lg font-semibold text-black mt-4 mb-4">Delivery Type</Text>

        <View className="border-b border-gray-100 pb-4 mb-6">
          <View className="flex-row items-start">
            <Bike size={18} color="#9ca3af" className="mt-1" />
            <View className="ml-3 flex-1">
              <Text className="text-gray-400 text-sm">Fastest option</Text>
              <Text className="text-black text-base mt-1">Bike Delivery</Text>
            </View>
          </View>
        </View>

        {/* Payment Summary */}
        <View className="bg-gray-50 rounded-xl overflow-hidden mb-4">
          <View className="bg-blue-500 px-4 py-3">
            <Text className="text-white font-semibold">Payment Summary</Text>
          </View>
          <View className="px-4 py-3">
            <View className="flex-row justify-between py-2">
              <Text className="text-gray-500 text-sm">Base Charge:</Text>
              <Text className="text-black font-medium">₦1,200</Text>
            </View>
            <View className="flex-row justify-between py-2">
              <Text className="text-gray-500 text-sm">Distance Charge:</Text>
              <Text className="text-black font-medium">₦500</Text>
            </View>
            <View className="flex-row justify-between py-2">
              <Text className="text-gray-500 text-sm">Service Fee:</Text>
              <Text className="text-black font-medium">₦100</Text>
            </View>
            <View className="flex-row justify-between py-2 border-t border-gray-200 mt-2">
              <Text className="text-black font-semibold">Total:</Text>
              <Text className="text-black font-bold text-lg">₦1,800</Text>
            </View>
          </View>
        </View>

        {/* Payment Methods */}
        <TouchableOpacity
          onPress={() => setPaymentMethod("wallet")}
          className={`border rounded-xl p-4 mb-3 flex-row items-center justify-between ${
            paymentMethod === "wallet" ? "border-blue-500 border-2" : "border-gray-200"
          }`}
        >
          <View className="flex-row items-center">
            <View className="w-10 h-10 bg-gray-100 rounded-lg items-center justify-center">
              <Wallet size={20} color="#6b7280" />
            </View>
            <View className="ml-3">
              <Text className="text-gray-400 text-sm">Wallet Balance</Text>
              <Text className="text-black font-bold text-base">₦143,400.00</Text>
            </View>
          </View>
          {paymentMethod === "wallet" && (
            <View className="w-6 h-6 rounded-full bg-blue-500 items-center justify-center">
              <Check size={14} color="#fff" />
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setPaymentMethod("online")}
          className={`border rounded-xl p-4 mb-6 flex-row items-center justify-between ${
            paymentMethod === "online" ? "border-blue-500 border-2" : "border-gray-200"
          }`}
        >
          <View className="flex-row items-center">
            <View className="w-10 h-10 bg-gray-100 rounded-lg items-center justify-center">
              <Globe size={20} color="#6b7280" />
            </View>
            <View className="ml-3">
              <Text className="text-black font-semibold text-base">Online Payment</Text>
              <Text className="text-gray-400 text-sm">Pay using a payment secured gateway</Text>
            </View>
          </View>
          {paymentMethod === "online" && (
            <View className="w-6 h-6 rounded-full bg-blue-500 items-center justify-center">
              <Check size={14} color="#fff" />
            </View>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* Continue Button */}
      <View className="px-4 pb-8 pt-4">
        <TouchableOpacity onPress={handleContinue} className="bg-blue-500 rounded-full py-4 items-center">
          <Text className="text-white text-base font-semibold">Continue</Text>
        </TouchableOpacity>
      </View>

      {/* Payment Success Modal */}
      <Modal
        visible={showSuccessModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSuccessModal(false)}
      >
        <View className="flex-1 bg-black/50 justify-center items-center px-6">
          <View className="bg-white rounded-3xl w-full p-6 relative">
            {/* Close Button */}
            <TouchableOpacity onPress={() => setShowSuccessModal(false)} className="absolute right-4 top-4 z-10">
              <X size={24} color="#000" />
            </TouchableOpacity>

            {/* Content */}
            <View className="items-center pt-4">
              <Text className="text-6xl mb-4">🎉</Text>
              <Text className="text-xl font-bold text-black text-center">Payment Successful!</Text>
              <Text className="text-gray-500 text-center mt-3 leading-6 px-2">
                Your delivery request has been confirmed. A nearby rider is being assigned you'll get live updates as
                soon as they're on the way.
              </Text>

              {/* Track Delivery Button */}
              <TouchableOpacity
                onPress={handleTrackDelivery}
                className="bg-blue-500 rounded-full py-4 px-6 items-center w-full mt-6"
              >
                <Text className="text-white text-base font-semibold">Track delivery</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}
