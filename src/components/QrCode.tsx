import makeQr from 'qrcode-generator';
import { useMemo } from 'react';
import Svg, { Rect } from 'react-native-svg';

import { QrColors } from '@/constants/theme';

/** Modules of empty margin round the code; scanners need it. */
const QUIET_ZONE = 2;
const AUTO_TYPE = 0;

type QrCodeProps = {
  value: string;
  size: number;
};

/** Draws a QR code for a short text as crisp squares, dark on light whatever the app's theme. */
export function QrCode({ value, size }: QrCodeProps) {
  const modules = useMemo(() => {
    const code = makeQr(AUTO_TYPE, 'M');
    code.addData(value);
    code.make();
    const count = code.getModuleCount();
    const dark: { x: number; y: number }[] = [];
    for (let y = 0; y < count; y += 1) {
      for (let x = 0; x < count; x += 1) {
        if (code.isDark(y, x)) dark.push({ x: x + QUIET_ZONE, y: y + QUIET_ZONE });
      }
    }
    return { count, dark };
  }, [value]);

  const span = modules.count + QUIET_ZONE * 2;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${span} ${span}`} accessibilityLabel="رمز QR لكود البيت">
      <Rect x={0} y={0} width={span} height={span} fill={QrColors.light} />
      {modules.dark.map(({ x, y }) => (
        <Rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={QrColors.dark} />
      ))}
    </Svg>
  );
}
