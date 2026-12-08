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
  title: 'KomaWall — Motion & Video Live Wallpapers for Windows',
  description:
    'Upload any video or browse 60 FPS animated scenes with hover motion preview. Copy one Windows CMD command to set a live desktop wallpaper without Node.js.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#050508] text-zinc-100 selection:bg-[#efff4f]/25 selection:text-white">
        {children}
      </body>
    </html>
  );
}
