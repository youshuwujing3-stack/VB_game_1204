import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'The Spike選手管理',
  description: '練習試合向けのバレーボール選手管理およびチーム編成Webアプリ。選手データと独自スキルの相乗効果を高め、強力な3人編成チームをシミュレートします。',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased font-sans select-none bg-[#121318] text-[#f4f4f6]`}
      >
        {children}
      </body>
    </html>
  );
}
