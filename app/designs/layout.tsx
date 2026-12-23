import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'Thurowell home page preview',
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: '#0b2c3b', colorScheme: 'dark' };

const CSS = `
@keyframes quiet-in { from { opacity: 0; transform: translateY(10px); } }
@keyframes orb-breath { from { transform: scale(0.84); } to { transform: scale(1.06); } }
@keyframes orb-glow { from { opacity: 0.4; transform: scale(0.84); } to { opacity: 1; transform: scale(1.12); } }
.quiet-in { animation: quiet-in 900ms cubic-bezier(.22,.7,.25,1) both; }
.orb-breath { animation: orb-breath 5s ease-in-out infinite alternate; }
.orb-glow { animation: orb-glow 5s ease-in-out infinite alternate; }
@media (prefers-reduced-motion: reduce) { .quiet-in, .orb-breath, .orb-glow { animation: none; } }
`;

export default function DesignsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {children}
    </>
  );
}
