'use client';

import { useState } from 'react';
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther, formatEther, isAddress } from 'viem';
import { ESCROW_ABI, ESCROW_ADDRESS } from '@/lib/escrow';

const STATE_LABELS: Record<number, { label: string; color: string }> = {
  0: { label: 'AWAITING DELIVERY', color: 'text-yellow-400' },
  1: { label: 'COMPLETE', color: 'text-green-400' },
  2: { label: 'REFUNDED', color: 'text-red-400' }
};

function TxStatus({ hash, onSuccess }: { hash?: `0x${string}`; onSuccess?: () => void }) {
  const { isLoading, isSuccess } = useWaitForTransactionReceipt({ hash });
  if (!hash) return null;
  if (isLoading)
    return (
      <div className='tx-status tx-status-pending'>
        <span className='tx-spinner' /> CONFIRMING TX...{' '}
        <a href={`https://sepolia.basescan.org/tx/${hash}`} target='_blank' rel='noopener noreferrer' className='underline opacity-70'>
          {hash.slice(0, 10)}...
        </a>
      </div>
    );
  if (isSuccess) {
    onSuccess?.();
    return (
      <div className='tx-status tx-status-success'>
        ✓ TX CONFIRMED —{' '}
        <a href={`https://sepolia.basescan.org/tx/${hash}`} target='_blank' rel='noopener noreferrer' className='underline'>
          VIEW ON BASESCAN ↗
        </a>
      </div>
    );
  }
  return null;
}

function CreateEscrow() {
  const { isConnected } = useAccount();
  const [seller, setSeller] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');

  const { writeContract, data: hash, isPending } = useWriteContract();

  const handleCreate = () => {
    setError('');
    if (!isAddress(seller)) return setError('Invalid seller address');
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) return setError('Invalid amount');

    writeContract({
      address: ESCROW_ADDRESS,
      abi: ESCROW_ABI,
      functionName: 'createAndDeposit',
      args: [seller as `0x${string}`],
      value: parseEther(amount)
    });
  };

  const fee = amount && !isNaN(Number(amount)) ? Number(amount) * 0.01 : 0;
  const sellerGets = amount && !isNaN(Number(amount)) ? Number(amount) * 0.99 : 0;

  return (
    <div className='action-card'>
      <div className='action-card-header'>
        <span className='action-num'>01</span>
        <div>
          <h3 className='action-title'>Create Escrow</h3>
          <p className='action-desc'>Lock ETH in escrow for a seller. 1% platform fee applies on release.</p>
        </div>
      </div>

      <div className='input-group'>
        <label className='input-label'>SELLER ADDRESS</label>
        <input className='dapp-input' placeholder='0x...' value={seller} onChange={(e) => setSeller(e.target.value)} />
      </div>

      <div className='input-group'>
        <label className='input-label'>AMOUNT (ETH)</label>
        <input className='dapp-input' placeholder='0.01' type='number' min='0' step='0.001' value={amount} onChange={(e) => setAmount(e.target.value)} />
        {amount && Number(amount) > 0 && (
          <div className='fee-preview'>
            <span>
              Platform fee (1%): <span className='text-yellow-400'>{fee.toFixed(6)} ETH</span>
            </span>
            <span>
              Seller receives: <span className='text-green-400'>{sellerGets.toFixed(6)} ETH</span>
            </span>
          </div>
        )}
      </div>

      {error && <p className='input-error'>{error}</p>}

      <button className='dapp-btn dapp-btn-primary' onClick={handleCreate} disabled={!isConnected || isPending}>
        {isPending ? 'CONFIRM IN WALLET...' : 'CREATE & DEPOSIT →'}
      </button>

      <TxStatus
        hash={hash}
        onSuccess={() => {
          setSeller('');
          setAmount('');
        }}
      />
    </div>
  );
}

function LookupEscrow() {
  const [id, setId] = useState('');

  const { data: escrow, refetch } = useReadContract({
    address: ESCROW_ADDRESS,
    abi: ESCROW_ABI,
    functionName: 'getEscrow',
    args: [BigInt(id || '0')],
    query: { enabled: false }
  });

  const { writeContract: writeRelease, data: releaseHash, isPending: releasePending } = useWriteContract();
  const { writeContract: writeRefund, data: refundHash, isPending: refundPending } = useWriteContract();

  const { isConnected, address } = useAccount();

  const handleLookup = () => {
    if (id !== '') refetch();
  };

  const stateInfo = escrow ? (STATE_LABELS[escrow.state] ?? { label: 'UNKNOWN', color: 'text-zinc-400' }) : null;
  const isBuyer = escrow && address?.toLowerCase() === escrow.buyer.toLowerCase();

  return (
    <div className='action-card'>
      <div className='action-card-header'>
        <span className='action-num'>02</span>
        <div>
          <h3 className='action-title'>Lookup & Manage</h3>
          <p className='action-desc'>Look up any escrow by ID. Release or refund if you are the buyer.</p>
        </div>
      </div>

      <div className='input-group'>
        <label className='input-label'>ESCROW ID</label>
        <div className='input-row'>
          <input className='dapp-input' placeholder='0' type='number' min='0' value={id} onChange={(e) => setId(e.target.value)} />
          <button className='dapp-btn dapp-btn-ghost' onClick={handleLookup}>
            LOOKUP
          </button>
        </div>
      </div>

      {escrow && (
        <div className='escrow-result'>
          <div className='escrow-result-row'>
            <span className='escrow-result-key'>STATUS</span>
            <span className={`font-mono text-xs font-bold ${stateInfo?.color}`}>● {stateInfo?.label}</span>
          </div>
          <div className='escrow-result-row'>
            <span className='escrow-result-key'>BUYER</span>
            <span className='escrow-result-val'>
              {escrow.buyer.slice(0, 8)}...{escrow.buyer.slice(-6)}
              {isBuyer && <span className='ml-2 text-blue-400 text-xs'>(YOU)</span>}
            </span>
          </div>
          <div className='escrow-result-row'>
            <span className='escrow-result-key'>SELLER</span>
            <span className='escrow-result-val'>
              {escrow.seller.slice(0, 8)}...{escrow.seller.slice(-6)}
            </span>
          </div>
          <div className='escrow-result-row'>
            <span className='escrow-result-key'>AMOUNT</span>
            <span className='escrow-result-val'>{formatEther(escrow.amount)} ETH</span>
          </div>
          <div className='escrow-result-row'>
            <span className='escrow-result-key'>SELLER GETS</span>
            <span className='escrow-result-val text-green-400'>{formatEther(escrow.sellerAmount)} ETH</span>
          </div>
          <div className='escrow-result-row'>
            <span className='escrow-result-key'>FEE</span>
            <span className='escrow-result-val text-yellow-400'>{formatEther(escrow.fee)} ETH</span>
          </div>
          <div className='escrow-result-row'>
            <span className='escrow-result-key'>CREATED</span>
            <span className='escrow-result-val'>{new Date(Number(escrow.createdAt) * 1000).toLocaleString()}</span>
          </div>

          {isBuyer && escrow.state === 0 && (
            <div className='escrow-actions'>
              <button
                className='dapp-btn dapp-btn-green'
                disabled={!isConnected || releasePending}
                onClick={() =>
                  writeRelease({
                    address: ESCROW_ADDRESS,
                    abi: ESCROW_ABI,
                    functionName: 'release',
                    args: [BigInt(id)]
                  })
                }
              >
                {releasePending ? 'CONFIRMING...' : '✓ RELEASE TO SELLER'}
              </button>
              <button
                className='dapp-btn dapp-btn-red'
                disabled={!isConnected || refundPending}
                onClick={() =>
                  writeRefund({
                    address: ESCROW_ADDRESS,
                    abi: ESCROW_ABI,
                    functionName: 'refund',
                    args: [BigInt(id)]
                  })
                }
              >
                {refundPending ? 'CONFIRMING...' : '↩ REFUND TO ME'}
              </button>
            </div>
          )}

          {!isBuyer && escrow.state === 0 && <p className='text-zinc-500 text-xs mt-3 font-mono'>* Only the buyer can release or refund this escrow</p>}

          <TxStatus hash={releaseHash} onSuccess={() => refetch()} />
          <TxStatus hash={refundHash} onSuccess={() => refetch()} />
        </div>
      )}
    </div>
  );
}

export function EscrowPanel() {
  const { isConnected } = useAccount();

  return (
    <section className='contract-section'>
      <div className='section-header'>
        <div className='section-tag'>INTERACT</div>
        <h2 className='section-title'>Escrow Actions</h2>
      </div>

      {!isConnected && (
        <div className='not-connected-banner'>
          <span className='text-yellow-400'>⚠</span>
          Connect your wallet to interact with the contract
        </div>
      )}

      <div className='actions-grid'>
        <CreateEscrow />
        <LookupEscrow />
      </div>
    </section>
  );
}
