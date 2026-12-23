import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'Thurowell home page preview',
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: '#0b2c3b', colorScheme: 'dark' };

export default function DesignsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
