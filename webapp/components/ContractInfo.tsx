'use client';

import { useState } from 'react';
import { useReadContract } from 'wagmi';
import { formatEther } from 'viem';
import { ESCROW_ABI, ESCROW_ADDRESS, CONTRACT_META, ESCROW_SOURCE } from '@/lib/escrow';

export function ContractInfo() {
  const [showSource, setShowSource] = useState(false);
  const [copied, setCopied] = useState(false);

  const { data: escrowCount } = useReadContract({
    address: ESCROW_ADDRESS,
    abi: ESCROW_ABI,
    functionName: 'escrowCount'
  });

  const { data: accumulatedFees } = useReadContract({
    address: ESCROW_ADDRESS,
    abi: ESCROW_ABI,
    functionName: 'accumulatedFees'
  });

  const { data: owner } = useReadContract({
    address: ESCROW_ADDRESS,
    abi: ESCROW_ABI,
    functionName: 'owner'
  });

  const { data: feeBps } = useReadContract({
    address: ESCROW_ADDRESS,
    abi: ESCROW_ABI,
    functionName: 'FEE_BPS'
  });

  const copy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <section className='contract-section'>
      {/* Header */}
      <div className='section-header'>
        <div className='section-tag'>CONTRACT</div>
        <h2 className='section-title'>On-Chain Details</h2>
      </div>

      {/* Stats Grid */}
      <div className='stats-grid'>
        <div className='stat-card'>
          <p className='stat-label'>TOTAL ESCROWS</p>
          <p className='stat-value'>{escrowCount?.toString() ?? '—'}</p>
        </div>
        <div className='stat-card'>
          <p className='stat-label'>PLATFORM FEE</p>
          <p className='stat-value'>{feeBps ? `${Number(feeBps) / 100}%` : '—'}</p>
        </div>
        <div className='stat-card'>
          <p className='stat-label'>ACCUMULATED FEES</p>
          <p className='stat-value'>{accumulatedFees !== undefined ? `${Number(formatEther(accumulatedFees)).toFixed(6)} ETH` : '—'}</p>
        </div>
        <div className='stat-card'>
          <p className='stat-label'>NETWORK</p>
          <p className='stat-value text-blue-400'>{CONTRACT_META.network}</p>
        </div>
      </div>

      {/* Contract Address */}
      <div className='info-row'>
        <span className='info-key'>ADDRESS</span>
        <div className='info-val-group'>
          <a href={CONTRACT_META.basescanUrl} target='_blank' rel='noopener noreferrer' className='info-link'>
            {CONTRACT_META.address}
          </a>
          <button onClick={() => copy(CONTRACT_META.address)} className='copy-btn'>
            {copied ? '✓' : 'COPY'}
          </button>
          <a href={CONTRACT_META.basescanUrl} target='_blank' rel='noopener noreferrer' className='copy-btn'>
            ↗ BASESCAN
          </a>
        </div>
      </div>

      {/* Owner */}
      <div className='info-row'>
        <span className='info-key'>OWNER</span>
        <span className='info-val font-mono text-xs text-zinc-300 break-all'>{owner ?? '—'}</span>
      </div>

      {/* Meta */}
      <div className='info-row'>
        <span className='info-key'>COMPILER</span>
        <span className='info-val'>{CONTRACT_META.compiler}</span>
      </div>
      <div className='info-row'>
        <span className='info-key'>LICENSE</span>
        <span className='info-val'>{CONTRACT_META.license}</span>
      </div>
      <div className='info-row'>
        <span className='info-key'>CHAIN ID</span>
        <span className='info-val'>{CONTRACT_META.chainId}</span>
      </div>

      {/* Features */}
      <div className='mt-6'>
        <p className='info-key mb-3'>SECURITY & PATTERNS</p>
        <div className='features-grid'>
          {CONTRACT_META.features.map((f) => (
            <div key={f} className='feature-tag'>
              <span className='text-green-400 mr-2'>✓</span>
              {f}
            </div>
          ))}
        </div>
      </div>

      {/* Source Code Toggle */}
      <div className='mt-8'>
        <button onClick={() => setShowSource(!showSource)} className='source-toggle'>
          <span>{showSource ? '▼' : '▶'}</span>
          {showSource ? 'HIDE' : 'VIEW'} SOURCE CODE — Escrow.sol
        </button>

        {showSource && (
          <div className='source-container'>
            <div className='source-header'>
              <span className='text-zinc-400 text-xs'>Escrow.sol</span>
              <button onClick={() => copy(ESCROW_SOURCE)} className='copy-btn'>
                {copied ? '✓ COPIED' : 'COPY'}
              </button>
            </div>
            <pre className='source-code'>{ESCROW_SOURCE}</pre>
          </div>
        )}
      </div>
    </section>
  );
}
