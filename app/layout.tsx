import type { Metadata } from 'next';
import '@fontsource/kanit/thai-400.css';
import '@fontsource/kanit/thai-500.css';
import '@fontsource/kanit/thai-700.css';
import '@fontsource/chakra-petch/latin-500.css';
import '@fontsource/chakra-petch/latin-700.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'นักขับและทีม F1 2026 | F1 Guide',
  description: 'รู้จัก 22 นักขับและ 11 ทีม Formula 1 ช่วงท้ายฤดูกาล 2026 พร้อมภาพนักขับและรถแข่ง',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
