import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Career Copilot - AI-Powered Career Guidance for India',
  description: 'Get personalized career guidance based on official Indian education sources. Discover colleges, exams, and career paths with AI assistance.',
  keywords: 'career guidance, Indian education, NIRF, JEE, NEET, college admission, career counseling',
  authors: [{ name: 'Career Copilot Team' }],
  openGraph: {
    title: 'Career Copilot - AI-Powered Career Guidance for India',
    description: 'Get personalized career guidance based on official Indian education sources.',
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Career Copilot - AI-Powered Career Guidance for India',
    description: 'Get personalized career guidance based on official Indian education sources.',
  },
  robots: {
    index: true,
    follow: true,
  },
  viewport: {
    width: 'device-width',
    initialScale: 1,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" />
        <meta name="theme-color" content="#3b82f6" />
      </head>
      <body className={inter.className} suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
