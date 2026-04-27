import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import SessionProvider from '@/components/SessionProvider';

const inter = Inter({ subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  title: '活动报名与在线选座系统',
  description: '一个功能完整的活动报名与在线选座平台，支持座位选择、订单管理、电子票等功能。',
  keywords: ['活动报名', '在线选座', '电子票', '活动管理', 'Next.js'],
  authors: [{ name: 'SoloCoder' }],
  openGraph: {
    title: '活动报名与在线选座系统',
    description: '一个功能完整的活动报名与在线选座平台',
    type: 'website',
  },
  viewport: 'width=device-width, initial-scale=1',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className={`${inter.className} min-h-screen flex flex-col`}>
        <SessionProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </SessionProvider>
      </body>
    </html>
  );
}
