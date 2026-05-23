import { WalletButton } from '@/components/WalletButton';
import { ContractInfo } from '@/components/ContractInfo';
import { EscrowPanel } from '@/components/EscrowPanel';
import { ESCROW_ADDRESS, CONTRACT_META } from '@/lib/escrow';

export default function Home() {
  return (
    <div className='page-wrapper'>
      {/* Grid background */}
      <div className='grid-bg' aria-hidden='true' />

      {/* Glow blobs */}
      <div className='glow-blue' aria-hidden='true' />
      <div className='glow-purple' aria-hidden='true' />

      {/* Navbar */}
      <header className='navbar'>
        <div className='navbar-inner'>
          <div className='navbar-brand'>
            <span className='brand-dot' />
            <span className='brand-name'>ESCROW</span>
            <span className='brand-tag'>PROTOCOL</span>
          </div>
          <div className='navbar-right'>
            <span className='network-badge'>
              <span className='network-dot' />
              BASE SEPOLIA
            </span>
            <WalletButton />
          </div>
        </div>
      </header>

      <main className='main-content'>
        {/* Hero */}
        <section className='hero'>
          <div className='hero-eyebrow'>
            <span className='eyebrow-line' />
            TRUSTLESS · ON-CHAIN · BASE NETWORK
            <span className='eyebrow-line' />
          </div>
          <h1 className='hero-title'>
            Escrow
            <br />
            <span className='hero-title-accent'>Protocol</span>
          </h1>
          <p className='hero-desc'>
            A trustless peer-to-peer ETH escrow smart contract deployed on Base Sepolia. Funds are held on-chain and only released when the buyer confirms
            delivery. Built with Solidity, Foundry, OpenZeppelin, and Next.js + wagmi.
          </p>

          <div className='hero-tags'>
            {['Solidity ^0.8.13', 'Foundry', 'OpenZeppelin', 'wagmi v2', 'Next.js 15', 'Base Sepolia'].map((t) => (
              <span key={t} className='hero-tag'>
                {t}
              </span>
            ))}
          </div>

          <div className='hero-address'>
            <span className='hero-address-label'>CONTRACT</span>
            <a href={CONTRACT_META.basescanUrl} target='_blank' rel='noopener noreferrer' className='hero-address-val'>
              {ESCROW_ADDRESS} ↗
            </a>
          </div>
        </section>

        {/* How it works */}
        <section className='howto'>
          <div className='section-tag mb-6'>HOW IT WORKS</div>
          <div className='howto-steps'>
            {[
              {
                n: '01',
                title: 'Buyer Deposits',
                desc: 'Buyer creates escrow and locks ETH on-chain. Funds are held by the smart contract.'
              },
              {
                n: '02',
                title: 'Seller Delivers',
                desc: 'Seller fulfills the agreement off-chain. Buyer verifies delivery.'
              },
              {
                n: '03',
                title: 'Funds Released',
                desc: 'Buyer releases funds. Seller receives 99% ETH. 1% platform fee stays in contract.'
              },
              {
                n: '04',
                title: 'Or Refunded',
                desc: 'If delivery fails, buyer can refund. Full amount returned, no fee deducted.'
              }
            ].map((s) => (
              <div key={s.n} className='howto-step'>
                <span className='howto-num'>{s.n}</span>
                <h3 className='howto-title'>{s.title}</h3>
                <p className='howto-desc'>{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Contract Info */}
        <ContractInfo />

        {/* Escrow Panel */}
        <EscrowPanel />

        {/* Footer */}
        <footer className='footer'>
          <p className='footer-text'>
            Deployed on Base Sepolia ·{' '}
            <a href={CONTRACT_META.basescanUrl} target='_blank' rel='noopener noreferrer' className='footer-link'>
              View on Basescan ↗
            </a>
          </p>
          <p className='footer-sub'>Built for portfolio purposes · Not audited · Do not use in production</p>
        </footer>
      </main>
    </div>
  );
}
