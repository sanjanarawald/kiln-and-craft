import type { Metadata } from 'next';
import { Playfair, Poppins, Red_Hat_Mono } from 'next/font/google';
import './globals.css';
import { AppProvider } from '@/lib/store';
import { Navbar } from '@/components/layout/Navbar';
import { AssistantWidget } from '@/components/assistant/AssistantWidget';

const playfair = Playfair({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
});

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

const redHatMono = Red_Hat_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'Kiln & Craft — Hands-on Events for Makers',
  description:
    'Discover and host small-group pottery, clay, watercolor, printmaking, textile, and woodcraft events led by independent studios.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${poppins.variable} ${redHatMono.variable}`}
    >
      <body className="min-h-screen bg-white text-ink antialiased">
        <AppProvider>
          <Navbar />
          <main>{children}</main>
          <AssistantWidget />
        </AppProvider>
      </body>
    </html>
  );
}
