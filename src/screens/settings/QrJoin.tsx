import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { useRef, useState } from 'react';
import { Platform, View } from 'react-native';

import { Button, Txt } from '@/components/kit';
import { Radius, Spacing, themed } from '@/constants/theme';
import { parseFamilyQr } from '@/domain/family-qr';

const CAMERA_HEIGHT = 220;

type QrJoinProps = {
  /** Called with the house code read from the QR, once. */
  onCode: (code: string) => void;
};

/** Opens the camera in place to read the QR on the owner's phone. */
export function QrJoin({ onCode }: QrJoinProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const isHandling = useRef(false);
  const styles = useStyles();

  // The web preview has no camera to point at a phone.
  if (Platform.OS === 'web') return null;

  const handleOpen = async (): Promise<void> => {
    setMessage('');
    const granted = permission?.granted === true || (await requestPermission()).granted;
    if (!granted) return setMessage('اسمح للتطبيق بالكاميرا من إعدادات الموبايل.');
    isHandling.current = false;
    setIsOpen(true);
  };

  const handleScanned = ({ data }: BarcodeScanningResult): void => {
    // The camera reports the same code many times a second; the first valid one is enough.
    if (isHandling.current) return;
    const code = parseFamilyQr(data);
    if (code === null) return setMessage('الكود ده مش من بيتنا. امسح الـ QR اللي على موبايل صاحب البيت.');
    isHandling.current = true;
    setIsOpen(false);
    setMessage('');
    onCode(code);
  };

  return (
    <View style={styles.block}>
      <Button
        label={isOpen ? 'اقفل الكاميرا' : 'امسح QR صاحب البيت'}
        onPress={isOpen ? () => setIsOpen(false) : () => void handleOpen()}
      />
      {isOpen && (
        <CameraView
          style={styles.camera}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={handleScanned}
        />
      )}
      {message !== '' && <Txt kind="label">{message}</Txt>}
    </View>
  );
}

const useStyles = themed(() => ({
  block: { gap: Spacing.two },
  camera: { height: CAMERA_HEIGHT, borderRadius: Radius.control, overflow: 'hidden' },
}));
