'use client';

import { useConnection, useConnect, useDisconnect, useSwitchChain, useConnectors, useBalance } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { useState } from 'react';

export function WalletButton() {
  const { address, isConnected, chain } = useConnection();
  const connectors = useConnectors();
  const connect = useConnect();
  const disconnect = useDisconnect();
  const switchChain = useSwitchChain();
  const [showMenu, setShowMenu] = useState(false);

  console.log(connectors);

  const { data: balance } = useBalance({
    address,
    chainId: baseSepolia.id
  });

  const shortAddr = address ? `${address.slice(0, 6)}...${address.slice(-4)}` : '';
  const wrongNetwork = isConnected && chain?.id !== baseSepolia.id;

  if (!isConnected) {
    return (
      <div className='relative'>
        <button onClick={() => setShowMenu(!showMenu)} className='wallet-btn'>
          <span className='wallet-btn-dot' />
          CONNECT WALLET
        </button>
        {showMenu && (
          <div className='connector-menu'>
            <p className='connector-label'>SELECT WALLET</p>
            {connectors.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  connect.mutate({ connector: c });
                  setShowMenu(false);
                }}
                className='connector-item'
              >
                <span className='connector-arrow'>›</span> {c.name}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (wrongNetwork) {
    return (
      <button onClick={() => switchChain.mutate({ chainId: baseSepolia.id })} className='wallet-btn wallet-btn-wrong'>
        <span className='wallet-btn-dot wallet-btn-dot-red' />
        WRONG NETWORK — SWITCH
      </button>
    );
  }

  return (
    <div className='relative'>
      <button onClick={() => setShowMenu(!showMenu)} className='wallet-btn wallet-btn-connected'>
        <span className='wallet-btn-dot wallet-btn-dot-green' />
        <span>{shortAddr}</span>
        <span className='wallet-btn-balance'>{balance ? `${Number(balance.decimals).toFixed(4)} ETH` : '—'}</span>
      </button>
      {showMenu && (
        <div className='connector-menu'>
          <p className='connector-label font-mono text-xs text-zinc-400 mb-1 break-all'>{address}</p>
          <button
            onClick={() => {
              disconnect.mutate();
              setShowMenu(false);
            }}
            className='connector-item text-red-400'
          >
            <span className='connector-arrow'>›</span> Disconnect
          </button>
          {connectors.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                connect.mutate({ connector: c });
                setShowMenu(false);
              }}
              className='connector-item'
            >
              <span className='connector-arrow'>›</span> Switch to {c.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
