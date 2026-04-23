import { useEffect, useRef } from 'react';
import { OneSignal, LogLevel } from 'react-native-onesignal';
import { useAuth } from '@/context/auth';
import { 
  savePushTokenLocally, 
  getStoredPushToken,
  syncTokenWithBackend,
  isTokenSynced,
  clearPushTokenData
} from '@/utils/pushTokenManager';

export const usePushNotifications = () => {
  const { user, isAuthenticated }:any = useAuth();
  const tokenRef = useRef(null);

  useEffect(() => {
    // Initialize OneSignal
    initializeOneSignal();

    // Cleanup on unmount
    return () => {
      // Remove event listener if needed
    };
  }, []);

  // Effect to sync token when user becomes authenticated
  useEffect(() => {
    const syncToken = async () => {
      if (isAuthenticated && user?._id && tokenRef.current) {
        const synced = await isTokenSynced();
        if (!synced) {
          await syncTokenWithBackend(tokenRef.current, user._id);
        }
      }
    };

    syncToken();
  }, [isAuthenticated, user]);

  const initializeOneSignal = () => {
    // Enable detailed logging for debugging (remove in production)
    OneSignal.Debug.setLogLevel(LogLevel.Verbose);
    
    // Initialize with your OneSignal App ID
    OneSignal.initialize('2c0e56a2-f8cf-4a11-a4d6-c65482bb6005');
    
    // Request notification permissions
    OneSignal.Notifications.requestPermission(true);
    
    // Set external user ID if user is already authenticated
    if (isAuthenticated && user?.email) {
      OneSignal.User.addAlias('external_id', user.email);
    }
    
    // Listen for push subscription changes
    OneSignal.User.pushSubscription.addEventListener('change', handlePushSubscriptionChange);
    
    // Handle notification opened
    OneSignal.Notifications.addEventListener('click', handleNotificationClick);
    
    // Handle notifications received while app is in foreground
    OneSignal.Notifications.addEventListener('foregroundWillDisplay', handleForegroundNotification);
  };

  const handlePushSubscriptionChange = async (event:any) => {
    console.log('Push subscription changed:', event);
    
    if (event.current.id) {
      tokenRef.current = event.current.id;
      
      // Save token locally
      await savePushTokenLocally(event.current.id);
      
      // If user is authenticated, sync with backend immediately
      if (isAuthenticated && user?._id) {
        await syncTokenWithBackend(event.current.id, user._id);
      }
    }
  };

  const handleNotificationClick = (event:any) => {
    console.log('Notification clicked:', event);
    // Handle navigation based on notification data
    const { notification} = event;
    // You can navigate to specific screens based on notification data
  };

  const handleForegroundNotification = (event:any) => {
    console.log('Foreground notification:', event);
    // You can modify how notifications appear when app is in foreground
    // event.preventDefault(); // Prevent default display
    // event.notification.display(); // Display custom notification
  };

  // Function to update push token after login
  const updatePushTokenAfterLogin = async (userId:any) => {
    const storedToken = await getStoredPushToken();
    if (storedToken) {
      await syncTokenWithBackend(storedToken, userId);
      // Set external user ID
      OneSignal.User.addAlias('external_id', user?.email);
    }
  };


  return {
    updatePushTokenAfterLogin,
  };
};