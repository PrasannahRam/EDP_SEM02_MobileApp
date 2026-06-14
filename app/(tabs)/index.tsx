import { useState, useRef } from 'react';
import {
  ActivityIndicator,
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import WifiManager from 'react-native-wifi-reborn';

type WifiCredentials = {
  ssid: string;
  password: string;
  isHidden: boolean;
};

type ConnectedWifi = {
  ssid: string;
  connectedAt: string;
};

const DEFAULT_STATUS = 'Tap the button to scan a Wi-Fi QR code.';

function unescapeWifiValue(value: string) {
  return value.replace(/\\([\\;,:"])/g, '$1').trim();
}

function parseWifiPayload(rawValue: string): WifiCredentials | null {
  const trimmed = rawValue.trim();
  const parts = trimmed.split(' ').map((part) => part.trim());
  if (parts.length >= 2 && parts[0] && parts[1]) {
    return {
      ssid: parts[0],
      password: parts[1],
      isHidden: parts[2]?.toLowerCase() === 'true',
    };
  }

  return null;
}

export default function ConnectScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scannerVisible, setScannerVisible] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [statusMessage, setStatusMessage] = useState(DEFAULT_STATUS);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const [connectedWifi, setConnectedWifi] = useState<ConnectedWifi | null>(null);
  const scanLockRef = useRef(false);

  const connectToWifi = async (credentials: WifiCredentials) => {
    setIsConnecting(true);
    setStatusMessage(`Connecting to ${credentials.ssid}...`);
    setScannerError(null);

    try {
      const wifiManager = WifiManager as {
        connectToProtectedSSID?: (
          ssid: string,
          password: string,
          isWep: boolean,
          isHidden: boolean,
        ) => Promise<void>;
        getCurrentWifiSSID?: () => Promise<string>;
      } | null;

      if (!wifiManager?.connectToProtectedSSID) {
        throw new Error(
          'Wi-Fi connection is unavailable in this build. Use a development build with the native Wi-Fi module installed.',
        );
      }

      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location permission is required for Wi-Fi connections',
            message: 'SetupPortal needs location permission to connect to the Wi-Fi network from the scanned QR code.',
            buttonNegative: 'Deny',
            buttonPositive: 'Allow',
          },
        );

        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          throw new Error('Location permission was denied.');
        }
      }

      await wifiManager.connectToProtectedSSID(
        credentials.ssid,
        credentials.password,
        false,
        credentials.isHidden,
      );

      let connectedSSID = credentials.ssid;

      try {
        const currentSSID = await wifiManager.getCurrentWifiSSID?.();
        if (currentSSID) {
          connectedSSID = currentSSID;
        }
      } catch {
        // If the SSID lookup fails, we still have the QR's SSID as a fallback.
      }

      setConnectedWifi({
        ssid: connectedSSID,
        connectedAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
      setStatusMessage(`Successfully connected to ${connectedSSID}.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to connect to the selected Wi-Fi network.';
      setScannerError(message);
      setStatusMessage(message);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleBarcodeScanned = ({ data }: BarcodeScanningResult) => {
    if (scanLockRef.current || isConnecting) {
      return;
    }

    scanLockRef.current = true;
    const parsed = parseWifiPayload(data);
    if (!parsed) {
      setScannerError('The QR code must include a Wi-Fi SSID and password.');
      setStatusMessage('Scan a valid Wi-Fi QR code and try again.');
      scanLockRef.current = false;
      return;
    }

    setScannerVisible(false);

    void connectToWifi(parsed).finally(() => {
      scanLockRef.current = false;
    });
  };

  const openScanner = async () => {
    setScannerError(null);

    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        setStatusMessage('Camera permission is required to scan the Wi-Fi QR code.');
        return;
      }
    }

    scanLockRef.current = false;
    setScannerVisible(true);
    setStatusMessage('Point the camera at the Wi-Fi QR code.');
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={styles.kicker}>Connect tab</Text>
          <Text style={styles.title}>Connect a device in one scan.</Text>
          <Text style={styles.subtitle}>
            Scan the QR code, extract the Wi-Fi credentials, and join the network automatically.
          </Text>
        </View>

        <Pressable
          onPress={openScanner}
          style={({ pressed }) => [styles.connectButton, pressed && styles.connectButtonPressed]}>
          <Text style={styles.connectButtonText}>Connect a device</Text>
        </Pressable>

        <View style={styles.statusCard}>
          <Text style={styles.cardLabel}>Status</Text>
          <Text style={styles.cardValue}>{isConnecting ? 'Connecting...' : statusMessage}</Text>
          {isConnecting ? <ActivityIndicator color="#0B5CAD" style={styles.spinner} /> : null}
          {scannerError ? <Text style={styles.errorText}>{scannerError}</Text> : null}
        </View>

        <View style={styles.statusCard}>
          <Text style={styles.cardLabel}>Connected Wi-Fi</Text>
          {connectedWifi ? (
            <>
              <Text style={styles.cardValue}>{connectedWifi.ssid}</Text>
              <Text style={styles.cardMeta}>Connected at {connectedWifi.connectedAt}</Text>
            </>
          ) : (
            <Text style={styles.cardMeta}>No Wi-Fi connected yet.</Text>
          )}
        </View>
      </ScrollView>

      {scannerVisible ? (
        <View style={styles.scannerOverlay}>
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={handleBarcodeScanned}
          />

          <View style={styles.scannerShade} />

          <View style={styles.scannerSheet}>
            <Text style={styles.scannerTitle}>Scan Wi-Fi QR</Text>
            <Text style={styles.scannerText}>
              The code should contain the network name and password.
            </Text>
            <Pressable
              onPress={() => {
                scanLockRef.current = false;
                setScannerVisible(false);
              }}
              style={({ pressed }) => [styles.secondaryButton, pressed && styles.secondaryButtonPressed]}>
              <Text style={styles.secondaryButtonText}>Cancel scan</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F3F7FB',
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 18,
  },
  hero: {
    gap: 10,
  },
  kicker: {
    color: '#0B5CAD',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  title: {
    color: '#102A43',
    fontSize: 34,
    fontWeight: '800',
    lineHeight: 40,
  },
  subtitle: {
    color: '#486581',
    fontSize: 16,
    lineHeight: 24,
  },
  connectButton: {
    alignItems: 'center',
    alignSelf: 'stretch',
    backgroundColor: '#0B5CAD',
    borderRadius: 18,
    paddingVertical: 18,
    shadowColor: '#0B5CAD',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 18,
    elevation: 4,
  },
  connectButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  connectButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  statusCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    shadowColor: '#102A43',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 2,
    gap: 8,
  },
  cardLabel: {
    color: '#829AB1',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  cardValue: {
    color: '#102A43',
    fontSize: 18,
    fontWeight: '700',
  },
  cardMeta: {
    color: '#627D98',
    fontSize: 14,
    lineHeight: 20,
  },
  spinner: {
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  errorText: {
    color: '#B42318',
    fontSize: 14,
    lineHeight: 20,
  },
  scannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
  },
  scannerShade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(8, 15, 26, 0.28)',
  },
  scannerSheet: {
    backgroundColor: '#102A43',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    gap: 10,
    padding: 24,
  },
  scannerTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  scannerText: {
    color: '#D9E2EC',
    fontSize: 15,
    lineHeight: 22,
  },
  secondaryButton: {
    alignItems: 'center',
    borderColor: '#D9E2EC',
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 14,
  },
  secondaryButtonPressed: {
    opacity: 0.86,
  },
  secondaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
