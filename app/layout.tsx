import { AnimationProvider } from './animations';
import type { Metadata } from 'next';
import '@fontsource/kanit/thai-400.css';
import '@fontsource/kanit/thai-500.css';
import '@fontsource/kanit/thai-700.css';
import '@fontsource/chakra-petch/latin-500.css';
import '@fontsource/chakra-petch/latin-700.css';
import './globals.css';
import './motorsport.css';
import './liquid.css';

export const metadata: Metadata = {
  title: 'นักขับและทีม Formula 1 | F1 Guide',
  description: 'รู้จักนักขับและทีม Formula 1 จากผลกรังด์ปรีซ์ของฤดูกาลที่เลือก',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th">
      <body><AnimationProvider>{children}</AnimationProvider></body>
    </html>
  );
}
