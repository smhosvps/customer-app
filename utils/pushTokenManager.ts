import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const PUSH_TOKEN_KEY = '@push_token';
const TOKEN_SYNCED_KEY = '@token_synced';

// Save push token locally
export const savePushTokenLocally = async (token:any) => {
  try {
    await AsyncStorage.setItem(PUSH_TOKEN_KEY, token);
    console.log('Push token saved locally:', token);
    return true;
  } catch (error) {
    console.error('Error saving push token:', error);
    return false;
  }
};

// Get stored push token
export const getStoredPushToken = async () => {
  try {
    const token = await AsyncStorage.getItem(PUSH_TOKEN_KEY);
    return token;
  } catch (error) {
    console.error('Error getting push token:', error);
    return null;
  }
};

// Check if token was already synced with backend
export const isTokenSynced = async () => {
  try {
    const synced = await AsyncStorage.getItem(TOKEN_SYNCED_KEY);
    return synced === 'true';
  } catch (error) {
    return false;
  }
};

// Mark token as synced
export const markTokenAsSynced = async () => {
  try {
    await AsyncStorage.setItem(TOKEN_SYNCED_KEY, 'true');
  } catch (error) {
    console.error('Error marking token as synced:', error);
  }
};

// Clear token data (useful for logout)
export const clearPushTokenData = async () => {
  try {
    await AsyncStorage.multiRemove([PUSH_TOKEN_KEY, TOKEN_SYNCED_KEY]);
  } catch (error) {
    console.error('Error clearing push token data:', error);
  }
};

// Sync token with backend when user is authenticated
export const syncTokenWithBackend = async (token:any, userId:any) => {
  if (!token || !userId) return false;
  
  try {
    // Call your backend API to store the token
    const response = await fetch('YOUR_BACKEND_URL/api/users/update-push-token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userId,
        playerId: token,
        deviceType: Platform.OS,
      }),
    });
    
    if (response.ok) {
      await markTokenAsSynced();
      console.log('Push token synced with backend');
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error syncing token with backend:', error);
    return false;
  }
};