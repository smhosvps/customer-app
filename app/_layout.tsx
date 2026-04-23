// import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
// import { Stack } from 'expo-router';
// import { StatusBar } from 'expo-status-bar';
// import 'react-native-reanimated';
// import "../global.css"
// import { OneSignal, LogLevel } from 'react-native-onesignal';
// import { useColorScheme } from '@/hooks/use-color-scheme';
// import { store } from '@/redux/store/store';
// import { AuthProvider } from '@/context/auth';
// import { Provider } from 'react-redux';
// import { useEffect } from 'react';

// export const unstable_settings = {
//   anchor: '(tabs)',
// };

// export default function RootLayout() {
//   const colorScheme = useColorScheme();

//     useEffect(() => {
//     // Enable detailed logging for debugging (remove in production)
//     OneSignal.Debug.setLogLevel(LogLevel.Verbose);

//     // Initialize with your OneSignal App ID
//     OneSignal.initialize('2c0e56a2-f8cf-4a11-a4d6-c65482bb6005');

//     // Request notification permissions
//     OneSignal.Notifications.requestPermission(true);

//     // Get the player ID when user is subscribed
//     OneSignal.User.pushSubscription.addEventListener('change', (event) => {
//       console.log('Push subscription changed:', event);
//       if (event.current.id) {
//         // Store this player ID with your user data
//         saveUserPushToken(event.current.id);
//       }
//     });
//   }, []);

//   return (
//     <AuthProvider>
//       <Provider store={store}>
//         <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
//           <Stack>
//             <Stack.Screen name="index" options={{ headerShown: false }} />
//             <Stack.Screen name="auth/onboarding" options={{ headerShown: false }} />
//             <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
//             <Stack.Screen
//               name="auth/verify-email"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="auth/login-with-email"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="auth/forgot-password"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="auth/privacy-policy"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="auth/terms-conditions"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="wallet/top-up"
//               options={{ headerShown: false, presentation: "modal" }}
//             />
//             <Stack.Screen
//               name="others/payment"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="others/edit-delivery"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="others/send-packages"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="others/recieve-packages"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="tracking-details/tracking-details"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="profile/personal-info"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="profile/saved-addresses"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="profile/security-login"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="notification/notification"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="profile/change-password"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="profile/help-support"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="profile/report-issue"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="profile/contact-support"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="profile/faqs"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="profile/legal-policies"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="profile/privacy-policy"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="profile/terms-conditions"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="auth/register-account"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="auth/verify-otp"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="auth/reset-password"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="profile/edit-user-info"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="wallet/transactions"
//               options={{ headerShown: false, presentation: "modal" }}
//             />
//             <Stack.Screen
//               name="others/choose-type"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="others/see-detail-partners"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="others/review-details"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="others/available-partners"
//               options={{ headerShown: false }}
//             />
//             <Stack.Screen
//               name="profile/delete-account"
//               options={{ headerShown: false }}
//             />
//             {/* <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} /> */}
//           </Stack>
//           <StatusBar style="auto" />
//         </ThemeProvider>
//       </Provider>
//     </AuthProvider>
//   );
// }








import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import "../global.css"
import { OneSignal, LogLevel } from 'react-native-onesignal';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { store } from '@/redux/store/store';
import { AuthProvider } from '@/context/auth';
import { Provider } from 'react-redux';
import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const unstable_settings = {
  anchor: '(tabs)',
};

// Function to save push token to AsyncStorage
export const saveUserPushToken = async (playerId: string) => {
  try {
    await AsyncStorage.setItem('onesignal_player_id', playerId);
    console.log('OneSignal Player ID saved to AsyncStorage:', playerId);
  } catch (error) {
    console.error('Failed to save push token to AsyncStorage:', error);
  }
};

// Function to get push token from AsyncStorage (if needed elsewhere)
export const getUserPushToken = async (): Promise<string | null> => {
  try {
    const playerId = await AsyncStorage.getItem('onesignal_player_id');
    return playerId;
  } catch (error) {
    console.error('Failed to get push token from AsyncStorage:', error);
    return null;
  } 
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    // Enable detailed logging for debugging (remove in production)
    OneSignal.Debug.setLogLevel(LogLevel.Verbose);

    // Initialize with your OneSignal App ID
    OneSignal.initialize('2c0e56a2-f8cf-4a11-a4d6-c65482bb6005');

    // Request notification permissions
    OneSignal.Notifications.requestPermission(true);

    // Check for existing token on app start
    const checkExistingToken = async () => {
      const existingToken = await getUserPushToken();
      if (existingToken) {
        console.log('Existing OneSignal Player ID found:', existingToken);
      }
    };

    checkExistingToken();

    // Get the player ID when user is subscribed
    OneSignal.User.pushSubscription.addEventListener('change', (event) => {
      console.log('Push subscription changed:', event);
      if (event.current.id) {
        // Store this player ID with your user data
        saveUserPushToken(event.current.id);
      }
    });

    // Cleanup listener on unmount
    return () => {
      // Remove event listener if needed
      // OneSignal.User.pushSubscription.removeEventListener('change');
    };
  }, []);

  return (
    <AuthProvider>
      <Provider store={store}>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <Stack>
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="auth/onboarding" options={{ headerShown: false }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="auth/verify-email"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="auth/login-with-email"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="auth/forgot-password"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="auth/privacy-policy"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="auth/terms-conditions"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="wallet/top-up"
              options={{ headerShown: false, presentation: "modal" }}
            />
            <Stack.Screen
              name="others/payment"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="others/edit-delivery"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="others/send-packages"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="others/recieve-packages"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="tracking-details/tracking-details"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="profile/personal-info"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="profile/saved-addresses"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="profile/security-login"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="notification/notification"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="profile/change-password"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="profile/help-support"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="profile/report-issue"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="profile/contact-support"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="profile/faqs"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="profile/legal-policies"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="profile/privacy-policy"
              options={{ headerShown: false }}
            />
            <Stack.Screen name='others/about-driver' options={{ presentation: 'modal', headerShown: false, }} />
            <Stack.Screen
              name="profile/terms-conditions"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="auth/register-account"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="auth/verify-otp"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="auth/reset-password"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="profile/edit-user-info"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="wallet/transactions"
              options={{ headerShown: false, presentation: "modal" }}
            />
            <Stack.Screen
              name="others/choose-type"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="others/about-driver-with-rating"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="others/see-detail-partners"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="others/review-details"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="others/available-partners"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="profile/delete-account"
              options={{ headerShown: false }}
            />
            {/* <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} /> */}
          </Stack>
          <StatusBar style="auto" />
        </ThemeProvider>
      </Provider>
    </AuthProvider>
  );
}
