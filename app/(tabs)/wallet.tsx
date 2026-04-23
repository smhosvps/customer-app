
// import {
//   View,
//   Text,
//   ScrollView,
//   TouchableOpacity,
//   ActivityIndicator,
//   RefreshControl,
// } from "react-native";
// import { SafeAreaView } from "react-native-safe-area-context";
// import { router } from "expo-router";
// import Ionicons from "@expo/vector-icons/Ionicons";
// import MaterialIcons from "@expo/vector-icons/MaterialIcons";
// import { format } from "date-fns";
// import {
//   useGetTransactionsQuery,
//   useGetWalletBalanceQuery,
// } from "@/redux/features/wallet/walletApi";

// export default function WalletScreen() {
//   // Fetch wallet balance
//   const {
//     data: walletData,
//     isLoading: isLoadingBalance,
//     refetch: refetchBalance,
//     isFetching: isFetchingBalance,
//   } = useGetWalletBalanceQuery({});

//   // Fetch transactions
//   const {
//     data: walletTransactions,
//     isLoading: isLoadingTransactions,
//     refetch: refetchTransactions,
//     isFetching: isFetchingTransactions,
//   } = useGetTransactionsQuery({});

//   const isLoading = isLoadingBalance || isLoadingTransactions;
//   const isRefreshing = isFetchingBalance || isFetchingTransactions;

//   const handleRefresh = () => {
//     refetchBalance();
//     refetchTransactions();
//   };

//   // Extract data from responses

//   const transactions = walletTransactions?.data?.transactions || [];
//   const totalTransactions = walletTransactions?.data?.total || 0;

//   // Format date
//   const formatDate = (dateString: string) => {
//     try {
//       return format(new Date(dateString), "MMM dd, hh:mm a");
//     } catch {
//       return "Invalid date";
//     }
//   };

//   // Format amount
//   const formatAmount = (amount: number, type: string) => {
//     const formatted = amount.toLocaleString();
//     return type === "credit" ? `+₦${formatted}` : `-₦${formatted}`;
//   };

//   if (isLoading) {
//     return (
//       <SafeAreaView className="flex-1 bg-white">
//         <View className="flex-1 items-center justify-center">
//           <ActivityIndicator size="large" color="#0052CC" />
//           <Text className="mt-4 text-gray-600">Loading wallet...</Text>
//         </View>
//       </SafeAreaView>
//     );
//   }

//   return (
//     <SafeAreaView className="flex-1 bg-white">
//       <View className="flex-1">
//         {/* Header */}
//         <View className="px-4 pt-6 pb-4">
//           <Text className="text-2xl font-bold text-gray-900">Wallet</Text>
//           <Text className="mt-2 text-sm text-gray-600 leading-5">
//             Top up your balance and pay for deliveries faster, without entering
//             card details every time.
//           </Text>
//         </View>

//         {/* Balance Card */}
//         <View className="mx-4 mt-4 bg-[#1969fe] rounded-2xl p-5">
//           <View className="flex-row justify-between items-start">
//             <View className="flex-1">
//               <View className="flex-row items-center mb-2">
//                 <Ionicons name="eye-outline" size={16} color="#FFFFFF" />
//                 <Text className="ml-2 text-white text-sm font-semibold">
//                   Available Balance
//                 </Text>
//               </View>
//               <Text className="text-white text-3xl font-bold">
//                 {formattedBalance}
//               </Text>

//               {/* Quick Stats */}
//               <View className="mt-4 flex-row items-center">
//                 <View className="flex-row items-center mr-6">
//                   <MaterialIcons name="swap-vert" size={16} color="#FFFFFF" />
//                   <Text className="ml-1 text-white text-xs">
//                     {totalTransactions}{" "}
//                     {totalTransactions === 1 ? "transaction" : "transactions"}
//                   </Text>
//                 </View>
//               </View>
//             </View>

//             <TouchableOpacity
//               onPress={() => router.push("/wallet/top-up")}
//               className="bg-white px-5 py-3 rounded-full flex-row items-center"
//               activeOpacity={0.8}
//             >
//               <Ionicons name="add-circle-outline" size={20} color="#1969fe" />
//               <Text className="ml-2 text-[#1969fe] text-sm font-semibold">
//                 Top up
//               </Text>
//             </TouchableOpacity>
//           </View>
//         </View>

//         {/* Recent Transactions */}
//         <View className="flex-1 mx-4 mt-8">
//           <View className="flex-row justify-between items-center mb-4">
//             <Text className="text-lg font-bold text-gray-900">
//               Recent Transactions
//             </Text>
//             {totalTransactions > 0 && (
//               <TouchableOpacity
//                 onPress={() => router.push("/wallet/transactions")}
//               >
//                 <Text className="text-[#1969fe] text-sm font-semibold">
//                   View All
//                 </Text>
//               </TouchableOpacity>
//             )}
//           </View>

//           {transactions.length === 0 ? (
//             <View className="flex-1 items-center bg-gray-50 rounded-xl py-12">
//               <MaterialIcons name="receipt-long" size={48} color="#9CA3AF" />
//               <Text className="mt-4 text-gray-500 font-medium">
//                 No transactions yet
//               </Text>
//               <Text className="mt-2 text-gray-400 text-sm text-center px-8">
//                 Your transaction history will appear here after you fund your
//                 wallet
//               </Text>
//               <TouchableOpacity
//                 onPress={() => router.push("/wallet/top-up")}
//                 className="mt-6 bg-blue-600 px-6 py-3 rounded-full"
//               >
//                 <Text className="text-white font-semibold">Add Money Now</Text>
//               </TouchableOpacity>
//             </View>
//           ) : (
//             <ScrollView
//               className="flex-1"
//               showsVerticalScrollIndicator={false}
//               refreshControl={
//                 <RefreshControl
//                   refreshing={isRefreshing}
//                   onRefresh={handleRefresh}
//                   colors={["#0052CC"]}
//                   tintColor="#0052CC"
//                 />
//               }
//               contentContainerStyle={{ paddingBottom: 20 }}
//             >
//               <View className="bg-gray-50 rounded-xl overflow-hidden mb-32">
//                 {transactions
//                   .slice(0, 5)
//                   .map((transaction: any, index: number) => (
//                     <TouchableOpacity
//                       key={transaction._id || index}
//                       className={`flex-row items-center p-4 ${index !== transactions.length - 1 ? "border-b border-gray-200" : ""}`}
//                     // onPress={() => router.push(`/wallet/transaction/${transaction._id}`)}
//                     >
//                       <View
//                         className={`w-10 h-10 rounded-full items-center justify-center ${transaction.type === "credit"
//                           ? "bg-blue-100 border border-blue-600"
//                           : "bg-blue-100 border border-blue-600"
//                           }`}
//                       >
//                         <MaterialIcons
//                           name={
//                             transaction.type === "credit"
//                               ? "call-received"
//                               : "call-made"
//                           }
//                           size={20}
//                           color={
//                             transaction.type === "credit" ? "#1969fe" : "#1969fe"
//                           }
//                         />
//                       </View>

//                       <View className="ml-3 flex-1">
//                         <Text className="font-semibold text-gray-900">
//                           {transaction.description}
//                         </Text>
//                         <Text className="text-gray-500 text-xs mt-1">
//                           {formatDate(transaction.createdAt)}
//                         </Text>
//                         <Text className="text-gray-500 text-xs">
//                           Ref: {transaction.reference}
//                         </Text>
//                       </View>

//                       <View className="items-end">
//                         <Text
//                           className={`font-bold ${transaction.type === "credit"
//                             ? "text-green-600"
//                             : "text-red-600"
//                             }`}
//                         >
//                           {formatAmount(transaction.amount, transaction.type)}
//                         </Text>
//                         <View
//                           className={`mt-1 px-2 py-1 rounded-full ${transaction.status === "success"
//                             ? "bg-green-50"
//                             : transaction.status === "pending"
//                               ? "bg-yellow-50"
//                               : "bg-red-50"
//                             }`}
//                         >
//                           <Text
//                             className={`text-xs font-medium capitalize ${transaction.status === "success"
//                               ? "text-green-700 bg-blue-100"
//                               : transaction.status === "pending"
//                                 ? "text-yellow-700"
//                                 : "text-green-700 bg-green-100"
//                               }`}
//                           >
//                             {transaction.status || "COMPLETED"}
//                           </Text>
//                         </View>
//                       </View>
//                     </TouchableOpacity>
//                   ))}

//                 {totalTransactions > 5 && (
//                   <TouchableOpacity
//                     onPress={() => router.push("/wallet/transactions")}
//                     className="py-4 items-center border-t border-gray-200"
//                   >
//                     <Text className="text-blue-600 font-semibold">
//                       View {totalTransactions - 5} more transactions
//                     </Text>
//                   </TouchableOpacity>
//                 )}
//               </View>
//             </ScrollView>
//           )}
//         </View>
//       </View>
//     </SafeAreaView>
//   );
// }




import React from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { format } from "date-fns";
import {
  useGetTransactionsQuery,
  useGetWalletBalanceQuery,
} from "@/redux/features/wallet/walletApi";

import emptyBoxIconx from "../../assets/images/earnings.png";

// ========== CUSTOM ROUNDING (same as other screens) ==========
const customRound = (num: number): number => {
  const fractional = num - Math.floor(num);
  return fractional < 0.5 ? Math.floor(num) : Math.ceil(num);
};

export default function WalletScreen() {
  // Fetch wallet balance
  const {
    data: walletData,
    isLoading: isLoadingBalance,
    refetch: refetchBalance,
    isFetching: isFetchingBalance,
  } = useGetWalletBalanceQuery({});

  // Fetch transactions
  const {
    data: walletTransactions,
    isLoading: isLoadingTransactions,
    refetch: refetchTransactions,
    isFetching: isFetchingTransactions,
  } = useGetTransactionsQuery({});

  const isLoading = isLoadingBalance || isLoadingTransactions;
  const isRefreshing = isFetchingBalance || isFetchingTransactions;

  const handleRefresh = () => {
    refetchBalance();
    refetchTransactions();
  };


  const walletBalance = `${customRound(walletData?.data?.balance)}` || 0;
  const formattedWalletBalance =
    walletData?.data?.wallet?.formattedBalance ||
    `₦${walletBalance.toLocaleString()}`;

  const transactions = walletTransactions?.data?.transactions || [];
  const totalTransactions = walletTransactions?.data?.total || 0;

  // Format date
  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "MMM dd, hh:mm a");
    } catch {
      return "Invalid date";
    }
  };

  // ✅ Format amount with custom rounding
  const formatAmount = (amount: number, type: string) => {
    const rounded = customRound(amount);
    const formatted = rounded.toLocaleString();
    return type === "credit" ? `+₦${formatted}` : `-₦${formatted}`;
  };

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#0052CC" />
          <Text className="mt-4 text-gray-600">Loading wallet...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-1">
        {/* Header */}
        <View className="px-4 pt-6 pb-4">
          <Text className="text-2xl font-bold text-gray-900">Wallet</Text>
          <Text className="mt-2 text-sm text-gray-600 leading-5">
            Top up your balance and pay for deliveries faster, without entering
            card details every time.
          </Text>
        </View>

        {/* Balance Card */}
        <View className="mx-4 mt-4 bg-[#1969fe] rounded-2xl p-5">
          <View className="flex-row justify-between items-start">
            <View className="flex-1">
              <View className="flex-row items-center mb-2">
                <Ionicons name="eye-outline" size={16} color="#FFFFFF" />
                <Text className="ml-2 text-white text-sm font-semibold">
                  Available Balance
                </Text>
              </View>
              <Text className="text-white text-3xl font-bold">
                {formattedWalletBalance}
              </Text>

              {/* Quick Stats */}
              <View className="mt-4 flex-row items-center">
                <View className="flex-row items-center mr-6">
                  <MaterialIcons name="swap-vert" size={16} color="#FFFFFF" />
                  <Text className="ml-1 text-white text-xs">
                    {totalTransactions}{" "}
                    {totalTransactions === 1 ? "transaction" : "transactions"}
                  </Text>
                </View>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => router.push("/wallet/top-up")}
              className="bg-white px-5 py-3 rounded-full flex-row items-center"
              activeOpacity={0.8}
            >
              <Ionicons name="add-circle-outline" size={20} color="#1969fe" />
              <Text className="ml-2 text-[#1969fe] text-sm font-semibold">
                Top up
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Transactions */}
        <View className="flex-1 mx-4 mt-8">
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-lg font-bold text-gray-900">
              Recent Transactions
            </Text>
            {totalTransactions > 0 && (
              <TouchableOpacity
                onPress={() => router.push("/wallet/transactions")}
              >
                <Text className="text-[#1969fe] text-sm font-semibold">
                  View All
                </Text>
              </TouchableOpacity>
            )}
          </View>
          {transactions.length === 0 ? (
            <View className="flex-1 items-center rounded-xl py-12">
              <View className="rounded-full items-center justify-center">
                <Image
                  source={emptyBoxIconx}
                  className="w-24 h-24"
                  resizeMode="contain"
                />
              </View>
              <Text className="mt-4 text-gray-500 font-medium">
                No transactions yet
              </Text>
              <Text className="mt-2 text-gray-400 text-sm text-center px-8">
                Your transaction history will appear here after you fund your
                wallet
              </Text>
              <TouchableOpacity
                onPress={() => router.push("/wallet/top-up")}
                className="mt-6 bg-blue-600 px-6 py-3 rounded-full"
              >
                <Text className="text-white font-semibold">Add Money Now</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ScrollView
              className="flex-1"
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={handleRefresh}
                  colors={["#0052CC"]}
                  tintColor="#0052CC"
                />
              }
              contentContainerStyle={{ paddingBottom: 20 }}
            >
              <View className="rounded-xl overflow-hidden mb-32">
                {transactions
                  .slice(0, 5)
                  .map((transaction: any, index: number) => (
                    <TouchableOpacity
                      key={transaction._id || index}
                      className={`flex-row items-center p-4 ${index !== transactions.length - 1 ? "border-b border-gray-200" : ""}`}
                    // onPress={() => router.push(`/wallet/transaction/${transaction._id}`)}
                    >
                      <View
                        className={`w-10 h-10 rounded-full items-center justify-center bg-blue-100 border border-blue-600`}
                      >
                        <MaterialIcons
                          name={
                            transaction.type === "credit"
                              ? "call-received"
                              : "call-made"
                          }
                          size={20}
                          color="#1969fe"
                        />
                      </View>

                      <View className="ml-3 flex-1">
                        <Text className="font-semibold text-gray-900">
                          {transaction.description}
                        </Text>
                        <Text className="text-gray-500 text-xs mt-1">
                          {formatDate(transaction.createdAt)}
                        </Text>
                        <Text className="text-gray-500 text-xs">
                          Ref: {transaction.reference}
                        </Text>
                      </View>

                      <View className="items-end">
                        <Text
                          className={`font-bold ${transaction.type === "credit"
                            ? "text-green-600"
                            : "text-red-600"
                            }`}
                        >
                          {formatAmount(transaction.amount, transaction.type)}
                        </Text>
                        <View
                          className={`mt-1 px-2 py-1 rounded-full ${transaction.status === "success"
                            ? "bg-green-50"
                            : transaction.status === "pending"
                              ? "bg-yellow-50"
                              : "bg-red-50"
                            }`}
                        >
                          <Text
                            className={`text-xs font-medium capitalize ${transaction.status === "success"
                              ? "text-green-700"
                              : transaction.status === "pending"
                                ? "text-yellow-700"
                                : "text-red-700"
                              }`}
                          >
                            {transaction.status?.toUpperCase() || "COMPLETED"}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))}

                {totalTransactions > 5 && (
                  <TouchableOpacity
                    onPress={() => router.push("/wallet/transactions")}
                    className="py-4 items-center border-t border-gray-200"
                  >
                    <Text className="text-blue-600 font-semibold">
                      View {totalTransactions - 5} more transactions
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </ScrollView>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}