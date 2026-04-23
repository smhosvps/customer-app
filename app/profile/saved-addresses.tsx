import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import {
  Home,
  Briefcase,
  Plus,
  Trash2,
  MapPin,
  X,
} from "lucide-react-native";
import { useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { useGetUserQuery } from "@/redux/api/apiSlice";
import {
  useAddAddressMutation,
  useGetAddressesQuery,
  useRemoveAddressMutation,
} from "@/redux/features/user/userApi";
import Toast from "react-native-toast-message";
import { Ionicons } from "@expo/vector-icons";

interface Address {
  _id?: string;
  addressType: "home" | "work" | "other";
  street: string;
  city: string;
  state: string;
  country: string;
  isDefault?: boolean;
}

interface AddressFormData {
  addressType: "home" | "work" | "other";
  street: string;
  city: string;
  state: string;
  country: string;
}

export default function SavedAddressesScreen() {
  const router = useRouter();

  const { data: userData, isLoading: userLoading, refetch: userRefetch }: any = useGetUserQuery();
  const userId = userData?.user?._id;

  const {
    data: addressesResponse,
    isLoading: addressesLoading,
    refetch,
  }: any = useGetAddressesQuery(userId);

  const [addAddress, { isLoading: isAdding }] = useAddAddressMutation();
  const [removeAddress, { isLoading: isRemoving }] = useRemoveAddressMutation();

  const [modalVisible, setModalVisible] = useState(false);
  const [formData, setFormData] = useState<AddressFormData>({
    addressType: "home",
    street: "",
    city: "",
    state: "",
    country: "Nigeria",
  });

  // Delete confirmation modal state
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [addressToDelete, setAddressToDelete] = useState<Address | null>(null);

  // Reset form when modal closes
  const resetForm = () => {
    setFormData({
      addressType: "home",
      street: "",
      city: "",
      state: "",
      country: "Nigeria",
    });
  };

  const handleOpenModal = () => {
    resetForm();
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    resetForm();
  };

  const handleInputChange = (field: keyof AddressFormData, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const validateForm = (): boolean => {
    if (!formData.street.trim()) {
      Toast.show({ type: "error", text1: "Street address is required" });
      return false;
    }
    if (!formData.city.trim()) {
      Toast.show({ type: "error", text1: "City is required" });
      return false;
    }
    if (!formData.state.trim()) {
      Toast.show({ type: "error", text1: "State is required" });
      return false;
    }
    return true;
  };

  const handleSaveAddress = async () => {
    if (!validateForm()) return;

    try {
      await addAddress({ id: userId, formData }).unwrap();
      // Toast.show({ type: "success", text1: "Address added successfully" });
      await refetch();
      await userRefetch()
      handleCloseModal();
    } catch (error: any) {
      console.error("Save address error:", error);
      Toast.show({
        type: "error",
        text1: error?.data?.message || "Failed to save address",
      });
    }
  };

  const handleDeletePress = (address: Address) => {
    setAddressToDelete(address);
    setDeleteModalVisible(true);
  };

  const confirmDelete = async () => {
    if (!addressToDelete?._id) return;

    try {
      await removeAddress({
        addressId: addressToDelete._id,
        id: userId,
      }).unwrap();
      refetch();
      await userRefetch()
    } catch (error: any) {
      console.error("Delete address error:", error);
      // Toast.show({
      //   type: "error",
      //   text1: error?.data?.message || "Failed to delete address",
      // });
    } finally {
      setDeleteModalVisible(false);
      setAddressToDelete(null);
    }
  };

  const getAddressIcon = (type: string) => {
    switch (type) {
      case "home":
        return <Home size={20} color="#0052FF" />;
      case "work":
        return <Briefcase size={20} color="#0052FF" />;
      default:
        return <MapPin size={20} color="#0052FF" />;
    }
  };

  const getAddressTypeLabel = (type: string) => {
    switch (type) {
      case "home":
        return "Home";
      case "work":
        return "Work";
      default:
        return "Other";
    }
  };

  const addresses = addressesResponse?.data || [];

  if (userLoading || addressesLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white justify-center items-center">
        <ActivityIndicator size="large" color="#0052FF" />
        <Text className="mt-4 text-gray-600">Loading addresses...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View className="px-4 py-4 border-b border-gray-100">
          <TouchableOpacity
            onPress={() => router.back()}
            className="flex-row items-center mb-4"
            disabled={isAdding || isRemoving}
          >
            <Ionicons name="arrow-back-outline" size={24} color="#242526" />
            <Text className="text-lg font-normal text-[#242526] ml-1">
              Back
            </Text>
          </TouchableOpacity>
          <Text className="text-2xl font-bold text-gray-900">
            Saved Addresses
          </Text>
          <Text className="text-gray-600 mt-2">
            Add your most-used locations for faster bookings.
          </Text>
        </View>

        <View className="px-4 py-6">
          {/* Address List */}
          {addresses.length === 0 ? (
            <View className="items-center py-8">
              <MapPin size={48} color="#9CA3AF" />
              <Text className="text-gray-500 text-lg mt-4">
                No addresses saved
              </Text>
              <Text className="text-gray-400 text-center mt-2">
                Add your frequently used addresses for quicker access
              </Text>
            </View>
          ) : (
            addresses.map((address: Address) => (
              <View
                key={address._id}
                className="flex-row items-center justify-between py-4 border-b border-gray-100"
              >
                <View className="flex-row items-center flex-1">
                  <View className="w-10 h-10 bg-gray-100 rounded-lg items-center justify-center mr-3">
                    {getAddressIcon(address.addressType)}
                  </View>
                  <View className="flex-1">
                    <View className="flex-row items-center">
                      <Text className="text-gray-900 font-semibold capitalize">
                        {getAddressTypeLabel(address.addressType)}
                      </Text>
                      {address.isDefault && (
                        <View className="bg-green-100 px-2 py-1 rounded-full ml-2">
                          <Text className="text-green-800 text-xs font-medium">
                            Default
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text className="text-gray-600 text-sm mt-1">
                      {address.street}, {address.city}, {address.state}{" "}
                    </Text>
                    <Text className="text-gray-500 text-xs mt-1">
                      {address.country}
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-center gap-3">
                  <TouchableOpacity
                    onPress={() => handleDeletePress(address)}
                    disabled={isAdding || isRemoving}
                  >
                    <Trash2 size={18} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}

          {/* Add New Address */}
          <TouchableOpacity
            className="flex-row items-center py-4 border-b border-gray-100"
            onPress={handleOpenModal}
            disabled={isAdding || isRemoving}
          >
            <View className="w-10 h-10 bg-gray-100 rounded-lg items-center justify-center mr-3">
              <Plus size={20} color="#0052FF" />
            </View>
            <Text className="text-[#0052FF] font-semibold">
              Add New Address
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Add Address Modal (no edit mode) */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={handleCloseModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1"
        >
          <View className="flex-1 justify-end bg-black/50">
            <View className="bg-white rounded-t-3xl max-h-[90%]">
              {/* Header */}
              <View className="flex-row justify-between items-center p-4 border-b border-gray-200">
                <Text className="text-lg font-semibold text-gray-900">
                  Add New Address
                </Text>
                <TouchableOpacity onPress={handleCloseModal}>
                  <X size={24} color="#000" />
                </TouchableOpacity>
              </View>

              <ScrollView className="p-4" showsVerticalScrollIndicator={false}>
                {/* Address Type Selection */}
                <View className="mb-4">
                  <Text className="text-sm font-medium text-gray-700 mb-2">
                    Address Type
                  </Text>
                  <View className="flex-row flex-nowrap gap-2">
                    {["home", "work", "other"].map((type) => (
                      <TouchableOpacity
                        key={type}
                        className={`flex-1 py-3 rounded-lg border ${formData.addressType === type
                            ? "border-[#0052FF] bg-blue-50"
                            : "border-gray-300 bg-white"
                          }`}
                        onPress={() =>
                          handleInputChange("addressType", type as any)
                        }
                      >
                        <Text
                          className={`text-center font-medium ${formData.addressType === type
                              ? "text-[#0052FF]"
                              : "text-gray-600"
                            }`}
                        >
                          {getAddressTypeLabel(type)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Street Address */}
                <View className="mb-4">
                  <Text className="text-sm font-medium text-gray-700 mb-2">
                    Street Address
                  </Text>
                  <TextInput
                    className="border border-gray-300 rounded-lg p-3 text-gray-900"
                    placeholder="Enter street address"
                    value={formData.street}
                    onChangeText={(value) => handleInputChange("street", value)}
                  />
                </View>

                {/* City and State */}
                <View className="flex-row mb-4 gap-3">
                  <View className="flex-1">
                    <Text className="text-sm font-medium text-gray-700 mb-2">
                      City
                    </Text>
                    <TextInput
                      className="border border-gray-300 rounded-lg p-3 text-gray-900"
                      placeholder="Enter city"
                      value={formData.city}
                      onChangeText={(value) => handleInputChange("city", value)}
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-medium text-gray-700 mb-2">
                      State
                    </Text>
                    <TextInput
                      className="border border-gray-300 rounded-lg p-3 text-gray-900"
                      placeholder="Enter state"
                      value={formData.state}
                      onChangeText={(value) =>
                        handleInputChange("state", value)
                      }
                    />
                  </View>
                </View>

                {/* Country */}
                <View className="mb-6">
                  <Text className="text-sm font-medium text-gray-700 mb-2">
                    Country
                  </Text>
                  <TextInput
                    className="border border-gray-300 rounded-lg p-3 text-gray-900"
                    placeholder="Enter country"
                    value={formData.country}
                    onChangeText={(value) =>
                      handleInputChange("country", value)
                    }
                  />
                </View>

                {/* Save Button */}
                <TouchableOpacity
                  className={`bg-[#0052FF] rounded-full py-4 items-center justify-center android:mb-8 ios:mb-6 ${isAdding ? "opacity-70" : ""
                    }`}
                  onPress={handleSaveAddress}
                  disabled={isAdding}
                >
                  {isAdding ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text className="text-white font-bold text-lg">
                      Save Address
                    </Text>
                  )}
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={deleteModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setDeleteModalVisible(false)}
      >
        <View className="flex-1 justify-center items-center bg-black/50">
          <View className="bg-white rounded-2xl p-6 w-4/5 max-w-sm">
            <View className="items-center mb-4">
              <View className="w-16 h-16 rounded-full bg-red-100 items-center justify-center mb-3">
                <Trash2 size={32} color="#EF4444" />
              </View>
              <Text className="text-xl font-bold text-black text-center">
                Delete Address
              </Text>
              <Text className="text-sm text-gray-500 text-center mt-2 leading-5">
                Are you sure you want to delete this address? This action cannot be undone.
              </Text>
            </View>

            <View className="flex-row gap-3">
              <TouchableOpacity
                className="flex-1 bg-gray-200 py-3 rounded-lg items-center"
                onPress={() => setDeleteModalVisible(false)}
              >
                <Text className="text-gray-700 font-semibold">Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                className="flex-1 bg-red-600 py-3 rounded-lg items-center"
                onPress={confirmDelete}
              >
                <Text className="text-white font-semibold">Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Toast />
    </SafeAreaView>
  );
}