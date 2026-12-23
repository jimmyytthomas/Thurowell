import type { Metadata, Viewport } from 'next';
import { albert } from '@/components/ocean/font';
import OceanStage from '@/components/ocean/OceanStage';
import './globals.css';

export const metadata: Metadata = {
  title: 'Thurowell',
  description: 'Control your breath, control your mind.',
};

export const viewport: Viewport = { themeColor: '#0b2c3b', colorScheme: 'dark' };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={albert.className}>
        <OceanStage />
        {children}
      </body>
    </html>
  );
}
