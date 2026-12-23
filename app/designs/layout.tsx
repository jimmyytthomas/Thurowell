import type { Metadata, Viewport } from 'next';
import DesignSwitcher from './DesignSwitcher';

export const metadata: Metadata = {
  title: 'Thurowell home page previews',
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: '#000000', colorScheme: 'dark' };

// One slow fade shared by all three designs.
const CSS = `
@keyframes quiet-in { from { opacity: 0; transform: translateY(10px); } }
.quiet-in { animation: quiet-in 900ms cubic-bezier(.22,.7,.25,1) both; }
@media (prefers-reduced-motion: reduce) { .quiet-in { animation: none; } }
`;

export default function DesignsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <DesignSwitcher />
      {children}
    </>
  );
}
