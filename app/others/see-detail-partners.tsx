import { View, Text, ScrollView, TouchableOpacity, Image, Linking, Alert } from 'react-native'
import React from 'react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ArrowLeft, Star, MapPin, Clock, Check, User, Phone, Navigation } from 'lucide-react-native'

// Define the partner interface (reuse from previous screen)
interface DeliveryPartner {
  _id: string
  name: string
  phone: string
  rating: number
  vehicle: {
    type: string
    model?: string
    plateNumber?: string
    color?: string
    year?: number
  }
  location?: {
    coordinates: number[]
    lat?: number
    lng?: number
  }
  distance: number
  estimatedArrival: number
  totalDeliveries: number
  completedDeliveries: number
  avatar?: {
    url: string
    public_id: string
  }
  verificationStatus?: {
    identity: boolean
    vehicle: boolean
    backgroundCheck: boolean
    verified: boolean
    submitted?: boolean
  }
  earnings?: {
    total: number
    pending: number
    available: number
  }
}

// Helper functions
const formatPhoneNumber = (phone: string) => {
  if (!phone) return ''
  const digits = phone.replace(/\D/g, '')
  if (digits.length === 11) {
    return `0${digits.slice(1, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`
  }
  return phone
}

const getVehicleIcon = (type: string) => {
  const icons: { [key: string]: string } = {
    bicycle: '🚲',
    bike: '🏍️',
    car: '🚗',
    van: '🚚',
  }
  return icons[type] || '🚚'
}

export default function DetailDeliveryPage() {
  const router = useRouter()
  const params = useLocalSearchParams()
  const { partner: partnerJson, deliveryId } = params

  // Parse partner data
  const partner: DeliveryPartner | null = partnerJson
    ? JSON.parse(partnerJson as string)
    : null

  if (!partner) {
    return (
      <SafeAreaView className="flex-1 bg-white justify-center items-center">
        <Text className="text-red-500 mb-4">Partner information not available</Text>
        <TouchableOpacity
          className="bg-blue-600 px-6 py-3 rounded-full"
          onPress={() => router.back()}
        >
          <Text className="text-white font-semibold">Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  const completionRate =
    partner.totalDeliveries > 0
      ? Math.round((partner.completedDeliveries / partner.totalDeliveries) * 100)
      : 100

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="flex-row items-center px-4 py-3 border-b border-gray-200">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <ArrowLeft size={24} color="#000" />
        </TouchableOpacity>
        <Text className="text-lg font-bold text-black flex-1">Partner Details</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
        {/* Avatar & Basic Info */}
        <View className="items-center mt-6 mb-6">
          <View className="w-28 h-28 bg-blue-100 rounded-full items-center justify-center mb-4 border-4 border-white shadow">
            {partner.avatar?.url ? (
              <Image source={{ uri: partner.avatar.url }} className="w-24 h-24 rounded-full" />
            ) : (
              <User size={48} color="#0052CC" />
            )}
          </View>
          <Text className="text-2xl font-bold text-black mb-1">{partner.name}</Text>
          <View className="flex-row items-center mb-3">
            <Star size={18} color="#F59E0B" fill="#F59E0B" />
            <Text className="text-gray-700 ml-1 font-semibold text-base">
              {partner.rating.toFixed(1)} • {partner.totalDeliveries} deliveries
            </Text>
          </View>
          <View className="flex-row items-center bg-blue-50 px-4 py-2 rounded-full">
            <MapPin size={16} color="#0052CC" />
            <Text className="text-blue-600 ml-1 font-semibold">
              {partner.distance.toFixed(1)} km away
            </Text>
            <View className="w-1 h-1 bg-blue-300 mx-2 rounded-full" />
            <Clock size={16} color="#0052CC" />
            <Text className="text-blue-600 ml-1 font-semibold">
              ETA {partner.estimatedArrival} min
            </Text>
          </View>
        </View>

        {/* Contact Section */}
        <View className="px-4 mb-6">
          <Text className="text-sm font-semibold text-gray-500 uppercase mb-3">Contact</Text>
          <View className="flex-row items-center justify-between bg-gray-50 p-4 rounded-xl">
            <View className="flex-row items-center">
              <View className="w-10 h-10 bg-blue-100 rounded-full items-center justify-center">
                <Phone size={18} color="#0052CC" />
              </View>
              <View className="ml-3">
                <Text className="text-xs text-gray-500">Phone Number</Text>
                <Text className="text-base font-semibold text-black">
                  {formatPhoneNumber(partner.phone)}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => {
                if (partner.phone) {
                  Linking.openURL(`tel:${partner.phone}`)
                } else {
                  Alert.alert('Error', 'Phone number not available')
                }
              }}
              className="bg-green-500 px-4 py-2 rounded-full"
            >
              <Text className="text-white font-semibold">Call</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Vehicle Details */}
        <View className="px-4 mb-6">
          <Text className="text-sm font-semibold text-gray-500 uppercase mb-3">Vehicle</Text>
          <View className="bg-gray-50 p-4 rounded-xl">
            <View className="flex-row items-center mb-3">
              <View className="w-10 h-10 bg-purple-100 rounded-full items-center justify-center">
                <Text className="text-purple-600 text-lg">{getVehicleIcon(partner.vehicle.type)}</Text>
              </View>
              <View className="ml-3">
                <Text className="text-xs text-gray-500">Type</Text>
                <Text className="text-base font-semibold text-black capitalize">
                  {partner.vehicle.type}
                </Text>
              </View>
            </View>
            <View className="flex-row flex-wrap">
              {partner.vehicle.model && (
                <View className="w-1/2 mb-2">
                  <Text className="text-xs text-gray-500">Model</Text>
                  <Text className="text-sm font-semibold text-black">{partner.vehicle.model}</Text>
                </View>
              )}
              {partner.vehicle.plateNumber && (
                <View className="w-1/2 mb-2">
                  <Text className="text-xs text-gray-500">Plate Number</Text>
                  <Text className="text-sm font-semibold text-black">
                    {partner.vehicle.plateNumber}
                  </Text>
                </View>
              )}
              {partner.vehicle.color && (
                <View className="w-1/2 mb-2">
                  <Text className="text-xs text-gray-500">Color</Text>
                  <Text className="text-sm font-semibold text-black capitalize">
                    {partner.vehicle.color}
                  </Text>
                </View>
              )}
              {partner.vehicle.year && (
                <View className="w-1/2 mb-2">
                  <Text className="text-xs text-gray-500">Year</Text>
                  <Text className="text-sm font-semibold text-black">{partner.vehicle.year}</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Performance Stats */}
        <View className="px-4 mb-6">
          <Text className="text-sm font-semibold text-gray-500 uppercase mb-3">Performance</Text>
          <View className="flex-row bg-gray-50 p-4 rounded-xl">
            <View className="flex-1 items-center border-r border-gray-200">
              <Text className="text-2xl font-bold text-blue-600">{partner.totalDeliveries}</Text>
              <Text className="text-xs text-gray-500">Total</Text>
            </View>
            <View className="flex-1 items-center border-r border-gray-200">
              <Text className="text-2xl font-bold text-green-600">{partner.completedDeliveries}</Text>
              <Text className="text-xs text-gray-500">Completed</Text>
            </View>
            <View className="flex-1 items-center">
              <Text className="text-2xl font-bold text-orange-600">{completionRate}%</Text>
              <Text className="text-xs text-gray-500">Success</Text>
            </View>
          </View>
        </View>

        {/* Verification Status */}
        <View className="px-4 mb-6">
          <Text className="text-sm font-semibold text-gray-500 uppercase mb-3">Verification</Text>
          <View className="bg-gray-50 p-4 rounded-xl">
            <View className="flex-row justify-between items-center mb-2">
              <Text className="text-gray-700">Identity Verified</Text>
              {partner.verificationStatus?.identity ? (
                <Check size={18} color="#10B981" />
              ) : (
                <Text className="text-red-500 text-xs">Pending</Text>
              )}
            </View>
            <View className="flex-row justify-between items-center mb-2">
              <Text className="text-gray-700">Vehicle Verified</Text>
              {partner.verificationStatus?.vehicle ? (
                <Check size={18} color="#10B981" />
              ) : (
                <Text className="text-red-500 text-xs">Pending</Text>
              )}
            </View>
            <View className="flex-row justify-between items-center mb-2">
              <Text className="text-gray-700">Background Check</Text>
              {partner.verificationStatus?.backgroundCheck ? (
                <Check size={18} color="#10B981" />
              ) : (
                <Text className="text-red-500 text-xs">Pending</Text>
              )}
            </View>
            <View className="flex-row justify-between items-center pt-2 border-t border-gray-200 mt-2">
              <Text className="text-gray-700 font-semibold">Overall Verified</Text>
              {partner.verificationStatus?.verified ? (
                <View className="bg-green-100 px-3 py-1 rounded-full">
                  <Text className="text-green-700 text-xs font-semibold">✓ Verified</Text>
                </View>
              ) : (
                <View className="bg-yellow-100 px-3 py-1 rounded-full">
                  <Text className="text-yellow-700 text-xs font-semibold">In Progress</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Optional: Show location on map (simplified) */}
        {partner.location?.coordinates && (
          <View className="px-4 mb-6">
            <Text className="text-sm font-semibold text-gray-500 uppercase mb-3">Current Location</Text>
            <View className="bg-gray-50 p-4 rounded-xl flex-row items-center">
              <Navigation size={20} color="#0052CC" />
              <Text className="ml-3 text-gray-700">
                Lat: {partner.location.coordinates[1]?.toFixed(6)}, Lng: {partner.location.coordinates[0]?.toFixed(6)}
              </Text>
            </View>
          </View>
        )}

        {/* Action Buttons */}
        <View className="px-4 flex-row gap-3 mb-8">
          <TouchableOpacity
            className="flex-1 border border-blue-600 py-3 rounded-full items-center"
            onPress={() => router.back()}
          >
            <Text className="text-blue-600 font-semibold">Back</Text>
          </TouchableOpacity>
          <TouchableOpacity
            className="flex-1 bg-blue-600 py-3 rounded-full items-center"
            onPress={() => {
              // Navigate back to available partners screen and optionally pre-select this partner
              // Could also assign directly, but better to go back
              router.back()
              // If you want to select automatically, you'd need to pass a flag and handle in previous screen
            }}
          >
            <Text className="text-white font-semibold">Select Partner</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}