import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  BackHandler,
  StatusBar,
  Platform,
  PermissionsAndroid,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, WebViewNavigation } from 'react-native-webview';
import { useRoute, RouteProp, useNavigation } from '@react-navigation/native';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { COLORS } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';

type VideoCallRouteProp = RouteProp<RootStackParamList, 'VideoCall'>;

const VideoCallScreen: React.FC = () => {
  const route = useRoute<VideoCallRouteProp>();
  const navigation = useNavigation();
  const { user } = useAuth();
  const webViewRef = useRef<WebView>(null);
  
  const { bookingId, tutorName, studentName } = route.params;
  
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [callEnded, setCallEnded] = useState(false);
  const [permissionsGranted, setPermissionsGranted] = useState(false);
  const [checkingPermissions, setCheckingPermissions] = useState(true);

  // Generate a unique room name based on booking ID
  const roomName = `englishyaari-session-${bookingId.replace(/[^a-zA-Z0-9]/g, '')}`;
  
  // User display name
  const displayName = user?.fullName || tutorName || studentName || 'Participant';

  // Jitsi Meet URL with configuration
  const jitsiUrl = `https://meet.jit.si/${roomName}#config.prejoinPageEnabled=false&config.startWithAudioMuted=false&config.startWithVideoMuted=false&config.disableDeepLinking=true&config.toolbarButtons=["microphone","camera","hangup","chat","tileview","fullscreen"]&userInfo.displayName="${encodeURIComponent(displayName)}"`;

  // Request camera and microphone permissions
  const requestPermissions = async () => {
    if (Platform.OS === 'android') {
      try {
        const grants = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.CAMERA,
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        ]);
        
        const cameraGranted = grants[PermissionsAndroid.PERMISSIONS.CAMERA] === PermissionsAndroid.RESULTS.GRANTED;
        const audioGranted = grants[PermissionsAndroid.PERMISSIONS.RECORD_AUDIO] === PermissionsAndroid.RESULTS.GRANTED;
        
        if (cameraGranted && audioGranted) {
          setPermissionsGranted(true);
        } else {
          Alert.alert(
            'Permissions Required',
            'Camera and microphone permissions are required for video calls. Please grant these permissions in your device settings.',
            [
              { text: 'Go Back', onPress: () => navigation.goBack() },
              { 
                text: 'Try Again', 
                onPress: () => requestPermissions()
              }
            ]
          );
        }
      } catch (error) {
        console.error('Permission error:', error);
        setPermissionsGranted(true); // Allow anyway, WebView will handle
      }
    } else {
      // iOS permissions are handled differently
      setPermissionsGranted(true);
    }
    setCheckingPermissions(false);
  };

  useEffect(() => {
    requestPermissions();
  }, []);

  // Handle hardware back button on Android
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      handleEndCall();
      return true;
    });

    return () => backHandler.remove();
  }, []);

  // JavaScript to inject into WebView to detect when call ends
  const injectedJavaScript = `
    (function() {
      // Listen for Jitsi API events
      window.addEventListener('message', function(event) {
        if (event.data && event.data.type === 'JITSI_HANGUP') {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'CALL_ENDED' }));
        }
      });

      // Detect page unload/navigation which happens when user clicks hangup
      window.addEventListener('beforeunload', function(e) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'CALL_ENDED' }));
      });

      // Monitor for Jitsi hangup button click
      const observer = new MutationObserver(function(mutations) {
        // Check if we're on a "meeting ended" or "disconnected" page
        const body = document.body.textContent.toLowerCase();
        if (body.includes('you have left the meeting') || 
            body.includes('the meeting has been disconnected') ||
            body.includes('meeting has ended')) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'CALL_ENDED' }));
        }
      });

      observer.observe(document.body, { childList: true, subtree: true, characterData: true });

      true; // Required for Android
    })();
  `;

  const handleEndCall = () => {
    Alert.alert(
      'End Call',
      'Are you sure you want to end this video call?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'End Call', 
          style: 'destructive',
          onPress: () => {
            setCallEnded(true);
            navigation.goBack();
          }
        },
      ]
    );
  };

  const handleWebViewMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'CALL_ENDED') {
        setCallEnded(true);
        navigation.goBack();
      }
    } catch (e) {
      // Ignore parse errors
    }
  };

  const handleNavigationStateChange = (navState: WebViewNavigation) => {
    // Detect if user has left the meeting (URL changes)
    if (navState.url && !navState.url.includes(roomName) && !isLoading) {
      setCallEnded(true);
      navigation.goBack();
    }
  };

  const handleError = () => {
    setHasError(true);
    setIsLoading(false);
  };

  const handleRetry = () => {
    setHasError(false);
    setIsLoading(true);
    webViewRef.current?.reload();
  };

  if (callEnded) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.endedContainer}>
          <Text style={styles.endedIcon}>📞</Text>
          <Text style={styles.endedText}>Call Ended</Text>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (checkingPermissions) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Checking permissions...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!permissionsGranted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>🎥</Text>
          <Text style={styles.errorTitle}>Permissions Required</Text>
          <Text style={styles.errorMessage}>
            Camera and microphone access are needed for video calls.
          </Text>
          <View style={styles.errorButtons}>
            <TouchableOpacity style={styles.retryButton} onPress={requestPermissions}>
              <Text style={styles.retryButtonText}>Grant Permissions</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
              <Text style={styles.cancelButtonText}>Go Back</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (hasError) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorTitle}>Connection Error</Text>
          <Text style={styles.errorMessage}>
            Unable to connect to video call. Please check your internet connection.
          </Text>
          <View style={styles.errorButtons}>
            <TouchableOpacity style={styles.retryButton} onPress={handleRetry}>
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
              <Text style={styles.cancelButtonText}>Go Back</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      
      {/* Header with End Call button */}
      <SafeAreaView style={styles.header} edges={['top']}>
        <View style={styles.headerContent}>
          <View style={styles.headerInfo}>
            <Text style={styles.headerTitle}>Video Session</Text>
            <Text style={styles.headerSubtitle}>
              Room: {roomName.slice(0, 20)}...
            </Text>
          </View>
          <TouchableOpacity 
            style={styles.endCallButton}
            onPress={handleEndCall}
          >
            <Text style={styles.endCallButtonText}>End Call</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {/* Loading indicator */}
      {isLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Connecting to video call...</Text>
          <Text style={styles.loadingSubtext}>Please wait while we set up your session</Text>
        </View>
      )}

      {/* Jitsi Meet WebView */}
      <WebView
        ref={webViewRef}
        source={{ uri: jitsiUrl }}
        style={[styles.webview, isLoading && styles.webviewHidden]}
        onLoadStart={() => setIsLoading(true)}
        onLoadEnd={() => setIsLoading(false)}
        onError={handleError}
        onHttpError={handleError}
        onMessage={handleWebViewMessage}
        onNavigationStateChange={handleNavigationStateChange}
        injectedJavaScript={injectedJavaScript}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        mediaPlaybackRequiresUserAction={false}
        allowsInlineMediaPlayback={true}
        allowsFullscreenVideo={true}
        userAgent="Mozilla/5.0 (Linux; Android 10; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.120 Mobile Safari/537.36"
        // Permissions for camera and microphone
        mediaCapturePermissionGrantType="grant"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    backgroundColor: '#1a1a1a',
    zIndex: 10,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  endCallButton: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  endCallButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  webview: {
    flex: 1,
    backgroundColor: '#000',
  },
  webviewHidden: {
    opacity: 0,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
  },
  loadingText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 20,
  },
  loadingSubtext: {
    color: '#888',
    fontSize: 14,
    marginTop: 8,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#111',
  },
  errorIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
  },
  errorMessage: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 24,
  },
  errorButtons: {
    flexDirection: 'row',
    gap: 16,
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  cancelButton: {
    backgroundColor: '#333',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
  },
  cancelButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  endedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#111',
    padding: 32,
  },
  endedIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  endedText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 24,
  },
  backButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
  },
  backButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});

export default VideoCallScreen;
