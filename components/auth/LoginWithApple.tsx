// components/auth/LoginWithApple.tsx
import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Modal, ActivityIndicator } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useAppleLoginMutation } from '@/redux/api/apiSlice';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { useAuth } from '@/context/auth';

export default function LoginWithApple() {
  const [appleLogin, { isLoading: isSigningIn }] = useAppleLoginMutation();
  const { setUserCredentials } = useAuth();
  const [email, setEmail] = useState<string>('');
  const [loadingModalVisible, setLoadingModalVisible] = useState(false);
  const [errorModalVisible, setErrorModalVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Show loading modal when signing in starts, hide when finished
  useEffect(() => {
    if (isSigningIn) {
      setLoadingModalVisible(true);
    } else {
      const timer = setTimeout(() => {
        setLoadingModalVisible(false);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isSigningIn]);

  const getErrorMessage = (error: unknown): string => {
    if (error && typeof error === 'object' && 'data' in error) {
      const fetchError = error as FetchBaseQueryError;
      const data = fetchError.data as { message?: string };
      if (data?.message) {
        return data.message;
      }
    }
    if (error instanceof Error) {
      return error.message;
    }
    return "Login failed. Please try again.";
  };

  const handleAppleSignIn = async () => {
    try {
      const isAvailable = await AppleAuthentication.isAvailableAsync();
      if (!isAvailable) {
        console.log('Apple Sign-In not available on this device');
        // No modal – just log
        return;
      }

      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      if (credential.email) {
        setEmail(credential.email);
      }

      const response = await appleLogin({
        identityToken: credential.identityToken,
        authorizationCode: credential.authorizationCode,
        user: credential.user,
        email: credential.email,
        fullName: credential.fullName,
      }).unwrap();

      setUserCredentials(response);

      setTimeout(() => {
        router.replace("/(tabs)");
      }, 1500);

    } catch (err: any) {
      // Log all errors to console
      console.error("Apple login error:", err);

      // Check for user cancellation – just log, no modal
      if (
        err.code === 'ERR_REQUEST_CANCELED' ||
        (err.message && err.message.toLowerCase().includes('cancel'))
      ) {
        console.log('User cancelled Apple Sign-In');
        return;
      }

      // Check for Apple unavailability (already handled earlier, but safety)
      if (err.code === 'ERR_APPLE_AUTH_UNAVAILABLE') {
        console.log('Apple Authentication unavailable');
        return;
      }

      // Now handle backend errors: only show modal for actual login failures
      let errorMsg = getErrorMessage(err);

      // Special case: account not verified – log and redirect without modal
      if (
        errorMsg.toLowerCase().includes("not verified") ||
        errorMsg.toLowerCase().includes("verify your account")
      ) {
        console.log('Account not verified, redirecting to OTP');
        router.push({
          pathname: "/auth/verify-otp",
          params: {
            email: email,
            method: "email",
          },
        });
        return;
      }

      // For all other backend errors (including 401, 403, etc.) – show modal
      // and suggest using another login method.
      // Customize the message for user type mismatches
      if (err?.status === 403) {
        if (errorMsg.includes('customer')) {
          errorMsg = 'This account is a customer account. Please use the customer app.';
        } else if (errorMsg.includes('rider')) {
          errorMsg = 'This account is a rider account. Please use the rider app.';
        } else {
          errorMsg = 'Login failed. Please try another login option.';
        }
      } else if (err?.status === 401) {
        errorMsg = 'Invalid credentials. Please try another login option.';
      } else {
        errorMsg = 'Login failed. Please try another login option.';
      }

      setErrorMessage(errorMsg);
      setErrorModalVisible(true);
    }
  };

  const closeErrorModal = () => {
    setErrorModalVisible(false);
    setErrorMessage('');
  };

  return (
    <View>
      <AppleAuthentication.AppleAuthenticationButton
        onPress={handleAppleSignIn}
        buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
        buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
        cornerRadius={40}
        style={{ width: "100%", height: 58 }}
      />

      {/* Loading Modal – unchanged */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={loadingModalVisible}
        onRequestClose={() => {
          if (!isSigningIn) {
            setLoadingModalVisible(false);
          }
        }}
      >
        <View style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
        }}>
          <View style={{
            backgroundColor: 'white',
            padding: 30,
            borderRadius: 15,
            alignItems: 'center',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.25,
            shadowRadius: 4,
            elevation: 5,
          }}>
            <ActivityIndicator size="large" color="#000000" />
            <Text style={{
              marginTop: 15,
              fontSize: 16,
              color: '#333',
              fontWeight: '500',
            }}>
              Signing in with Apple...
            </Text>
          </View>
        </View>
      </Modal>

      {/* Error Modal – only shown for login failures */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={errorModalVisible}
        onRequestClose={closeErrorModal}
      >
        <View style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
        }}>
          <View style={{
            backgroundColor: 'white',
            borderRadius: 20,
            padding: 20,
            width: '80%',
            alignItems: 'center',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.25,
            shadowRadius: 4,
            elevation: 5,
          }}>
            <View style={{
              width: 60,
              height: 60,
              borderRadius: 30,
              backgroundColor: '#FEE2E2',
              justifyContent: 'center',
              alignItems: 'center',
              marginBottom: 15,
            }}>
              <Feather name="alert-circle" size={32} color="#DC2626" />
            </View>
            <Text style={{
              fontSize: 18,
              fontWeight: 'bold',
              color: '#DC2626',
              marginBottom: 10,
              textAlign: 'center',
            }}>
              Sign In Failed
            </Text>
            <Text style={{
              fontSize: 14,
              color: '#4B5563',
              textAlign: 'center',
              marginBottom: 20,
              lineHeight: 20,
            }}>
              {errorMessage}
            </Text>
            <TouchableOpacity
              style={{
                backgroundColor: '#000000',
                paddingVertical: 12,
                paddingHorizontal: 24,
                borderRadius: 30,
                width: '100%',
              }}
              onPress={closeErrorModal}
            >
              <Text style={{
                color: 'white',
                fontWeight: '600',
                textAlign: 'center',
                fontSize: 16,
              }}>
                Try Another Option
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}