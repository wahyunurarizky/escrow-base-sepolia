import type { Metadata } from 'next';
import { Space_Mono, Syne } from 'next/font/google';
import { Providers } from '@/components/providers';
import './globals.css';

const spaceMono = Space_Mono({
  weight: ['400', '700'],
  variable: '--font-mono',
  subsets: ['latin']
});

const syne = Syne({
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-syne',
  subsets: ['latin']
});

export const metadata: Metadata = {
  title: 'Escrow Protocol — Base Sepolia',
  description: 'A trustless ETH escrow smart contract deployed on Base Sepolia. Built with Solidity, Foundry, and Next.js.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang='en' className={`${spaceMono.variable} ${syne.variable}`}>
      <body className='min-h-screen bg-[#080810] text-zinc-100 antialiased'>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
