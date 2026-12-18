import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Inter, Sacramento } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  variable: '--font-jakarta',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
});

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
});

const sacramento = Sacramento({
  variable: '--font-script',
  subsets: ['latin'],
  weight: ['400'],
});

export const metadata: Metadata = {
  title: 'Kanso — Architectural Real Estate & Private Advisory',
  description:
    'Architectural residences vetted for natural light, structural integrity, and transparent private acquisition.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${inter.variable} ${sacramento.variable} antialiased`}
    >
      <body className="bg-[#FBF9F6] text-[#141311] selection:bg-[#D96B27] selection:text-white overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
