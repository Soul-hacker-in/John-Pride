import type { Metadata, Viewport } from 'next';
import StoreProvider from '@/components/StoreProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Maison Verrel — The Rail',
  description:
    'Boutique storefront featuring The Rail — boys and menswear jackets, overshirts, shirts, and t-shirts.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="is-loading" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://images.higgs.ai" />
      </head>
      <body>
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}

