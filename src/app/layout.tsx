import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { TptProvider } from '@/context/TptContext';
import './globals.css';

const dmSans = localFont({
  src: [
    { path: './fonts/dm-sans-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/dm-sans-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './fonts/dm-sans-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './fonts/dm-sans-latin-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-dm-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SI-PITA CIRACAS — Sistem Penelusuran Imunisasi dan Terapi Pencegahan TB Ciracas',
  description:
    'Platform kolaborasi Puskesmas Kecamatan Ciracas, Kader Kesehatan RW 01–06, Posyandu, dan UKS Sekolah untuk penelusuran imunisasi dan Terapi Pencegahan Tuberkulosis (TPT).',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="id" className={dmSans.variable}>
      <body className="font-sans antialiased bg-[#F8FAFC] text-[#0F172A] min-h-screen overflow-x-hidden">
        <TptProvider>{children}</TptProvider>
      </body>
    </html>
  );
}
