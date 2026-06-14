import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import { Ionicons, Foundation, Entypo } from "@expo/vector-icons";

const SETUP_URL = "http://192.168.4.1";
const MAX_RETRY_ATTEMPTS = 4;
const RETRY_DELAY_MS = 1500;

export default function SetupScreen() {
  const [loadError, setLoadError] = useState(false);
  const [currentUrl, setCurrentUrl] = useState(SETUP_URL);
  const [retryCount, setRetryCount] = useState(0);
  const webViewRef = useRef<WebView>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
      }
    };
  }, []);

  const reloadCurrentPage = () => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }

    setLoadError(false);
    webViewRef.current?.reload();
  };
  const homePage = () => {
  if (retryTimerRef.current) {
    clearTimeout(retryTimerRef.current);
    retryTimerRef.current = null;
  }

  setLoadError(false);

  setCurrentUrl(SETUP_URL);
};

  const scheduleRetry = () => {
    if (retryTimerRef.current) {
      return;
    }

    if (retryCount >= MAX_RETRY_ATTEMPTS) {
      return;
    }

    retryTimerRef.current = setTimeout(() => {
      retryTimerRef.current = null;
      setRetryCount((count) => count + 1);
      setLoadError(false);
      webViewRef.current?.reload();
    }, RETRY_DELAY_MS);
  };

  return (
    <View style={styles.screen}>
      <Pressable
        onPress={reloadCurrentPage}
        style={({ pressed }) => [
          styles.refreshButton,
          pressed && styles.refreshButtonPressed,
        ]}
      >
        <Ionicons name="refresh" size={22} color="#fff" />
      </Pressable>
      <Pressable
        onPress={homePage}
        style={({ pressed }) => [
          styles.homeButton,
          pressed && styles.homeButtonPressed,
        ]}
      >
        <Entypo name="home" size={22} color="#fff" />
      </Pressable>
      <View style={styles.webCard}>
        <WebView
          ref={webViewRef}
          source={{ uri: currentUrl }}
          style={styles.webview}
          originWhitelist={["*"]}
          startInLoadingState
          onLoadStart={() => {
            setLoadError(false);
          }}
          onNavigationStateChange={(event) => {
            if (event.url && event.url !== currentUrl) {
              setCurrentUrl(event.url);
              setRetryCount(0);
            }
          }}
          onLoadEnd={(event) => {
            if (
              "nativeEvent" in event &&
              "url" in event.nativeEvent &&
              event.nativeEvent.url
            ) {
              if (event.nativeEvent.url !== currentUrl) {
                setCurrentUrl(event.nativeEvent.url);
                setRetryCount(0);
              }
            }
          }}
          renderLoading={() => (
            <View style={styles.loader}>
              <ActivityIndicator color="#0B5CAD" />
            </View>
          )}
          onError={() => {
            setLoadError(true);
            scheduleRetry();
          }}
        />

        {loadError ? (
          <View style={styles.errorOverlay}>
            <Text style={styles.errorTitle}>
              Could not load the setup page.
            </Text>
            <Text style={styles.errorText}>
              Reconnecting to {currentUrl}...
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F5F8FC",
    paddingTop: 30,
    gap: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  headerCopy: {
    flex: 1,
    gap: 8,
    paddingLeft: 20,
    paddingTop: 10,
  },
  kicker: {
    color: "#0B5CAD",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  title: {
    color: "#102A43",
    fontSize: 30,
    fontWeight: "800",
  },
  subtitle: {
    color: "#486581",
    fontSize: 15,
    lineHeight: 22,
  },
  refreshButton: {
    position: "absolute",
    bottom: 84,
    right: 24,

    alignItems: "center",
    justifyContent: "center",

    backgroundColor: "#0B5CAD",
    borderRadius: 999,

    paddingHorizontal: 16,
    paddingVertical: 10,

    zIndex: 10,
    elevation: 5, // Android shadow
  },

  refreshButtonPressed: {
    opacity: 0.88,
  },

  refreshButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  webCard: {
    flex: 1,
    overflow: "hidden",
    borderRadius: 0,
    backgroundColor: "#FFFFFF",
    shadowColor: "#102A43",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3,
  },
  webview: {
    flex: 1,
  },
  loader: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  errorOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(16, 42, 67, 0.92)",
    padding: 24,
  },
  errorTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 8,
  },
  errorText: {
    color: "#D9E2EC",
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },
  homeButton: {
    position: "absolute",
    bottom: 24,
    right: 24,

    alignItems: "center",
    justifyContent: "center",

    backgroundColor: "#0B5CAD",
    borderRadius: 999,

    paddingHorizontal: 16,
    paddingVertical: 10,

    zIndex: 10,
    elevation: 5, // Android shadow
  },

  homeButtonPressed: {
    opacity: 0.88,
  },
});
