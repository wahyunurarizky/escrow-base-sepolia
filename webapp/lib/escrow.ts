export const ESCROW_ADDRESS = '0xCFeC37c1CdBa61126B6Ea65222496086967AC902' as const;

export const ESCROW_ABI = [
  {
    type: 'constructor',
    inputs: [],
    stateMutability: 'nonpayable'
  },
  {
    type: 'function',
    name: 'FEE_BPS',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view'
  },
  {
    type: 'function',
    name: 'BPS_DENOMINATOR',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view'
  },
  {
    type: 'function',
    name: 'accumulatedFees',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view'
  },
  {
    type: 'function',
    name: 'escrowCount',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view'
  },
  {
    type: 'function',
    name: 'owner',
    inputs: [],
    outputs: [{ name: '', type: 'address' }],
    stateMutability: 'view'
  },
  {
    type: 'function',
    name: 'createAndDeposit',
    inputs: [{ name: 'seller', type: 'address' }],
    outputs: [{ name: 'id', type: 'uint256' }],
    stateMutability: 'payable'
  },
  {
    type: 'function',
    name: 'release',
    inputs: [{ name: 'id', type: 'uint256' }],
    outputs: [],
    stateMutability: 'nonpayable'
  },
  {
    type: 'function',
    name: 'refund',
    inputs: [{ name: 'id', type: 'uint256' }],
    outputs: [],
    stateMutability: 'nonpayable'
  },
  {
    type: 'function',
    name: 'withdrawFees',
    inputs: [],
    outputs: [],
    stateMutability: 'nonpayable'
  },
  {
    type: 'function',
    name: 'getEscrow',
    inputs: [{ name: 'id', type: 'uint256' }],
    outputs: [
      {
        name: '',
        type: 'tuple',
        components: [
          { name: 'buyer', type: 'address' },
          { name: 'seller', type: 'address' },
          { name: 'amount', type: 'uint256' },
          { name: 'sellerAmount', type: 'uint256' },
          { name: 'fee', type: 'uint256' },
          { name: 'state', type: 'uint8' },
          { name: 'createdAt', type: 'uint256' }
        ]
      }
    ],
    stateMutability: 'view'
  },
  {
    type: 'function',
    name: 'getState',
    inputs: [{ name: 'id', type: 'uint256' }],
    outputs: [{ name: '', type: 'uint8' }],
    stateMutability: 'view'
  },
  {
    type: 'event',
    name: 'EscrowCreated',
    inputs: [
      { name: 'id', type: 'uint256', indexed: true },
      { name: 'buyer', type: 'address', indexed: true },
      { name: 'seller', type: 'address', indexed: true },
      { name: 'amount', type: 'uint256', indexed: false },
      { name: 'fee', type: 'uint256', indexed: false }
    ]
  },
  {
    type: 'event',
    name: 'FundsReleased',
    inputs: [
      { name: 'id', type: 'uint256', indexed: true },
      { name: 'seller', type: 'address', indexed: true },
      { name: 'sellerAmount', type: 'uint256', indexed: false },
      { name: 'fee', type: 'uint256', indexed: false }
    ]
  },
  {
    type: 'event',
    name: 'FundsRefunded',
    inputs: [
      { name: 'id', type: 'uint256', indexed: true },
      { name: 'buyer', type: 'address', indexed: true },
      { name: 'amount', type: 'uint256', indexed: false }
    ]
  }
] as const;

export const ESCROW_SOURCE = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.13;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/// @title Escrow
/// @notice Escrow ETH antara buyer & seller dengan platform fee
contract Escrow is ReentrancyGuard, Ownable {
    uint256 public constant FEE_BPS = 100;
    uint256 public constant BPS_DENOMINATOR = 10_000;

    enum State { AWAITING_DELIVERY, COMPLETE, REFUNDED }

    struct EscrowData {
        address payable buyer;
        address payable seller;
        uint256 amount;
        uint256 sellerAmount;
        uint256 fee;
        State state;
        uint256 createdAt;
    }

    mapping(uint256 => EscrowData) public escrows;
    uint256 public escrowCount;
    uint256 public accumulatedFees;

    error OnlyBuyer(address caller);
    error OnlySeller(address caller);
    error InvalidState(State current, State expected);
    error InvalidAmount();
    error TransferFailed();
    error EscrowNotFound(uint256 id);
    error NoFeesToWithdraw();

    event EscrowCreated(uint256 indexed id, address indexed buyer, address indexed seller, uint256 amount, uint256 fee);
    event FundsDeposited(uint256 indexed id, uint256 amount);
    event FundsReleased(uint256 indexed id, address indexed seller, uint256 sellerAmount, uint256 fee);
    event FundsRefunded(uint256 indexed id, address indexed buyer, uint256 amount);
    event FeesWithdrawn(address indexed owner, uint256 amount);

    constructor() Ownable(msg.sender) {}

    modifier onlyBuyer(uint256 id) {
        if (msg.sender != escrows[id].buyer) revert OnlyBuyer(msg.sender);
        _;
    }
    modifier inState(uint256 id, State expected) {
        if (escrows[id].state != expected) revert InvalidState(escrows[id].state, expected);
        _;
    }
    modifier escrowExists(uint256 id) {
        if (id >= escrowCount) revert EscrowNotFound(id);
        _;
    }

    function createAndDeposit(address payable seller) external payable returns (uint256 id) {
        if (msg.value == 0) revert InvalidAmount();
        uint256 fee = (msg.value * FEE_BPS) / BPS_DENOMINATOR;
        uint256 sellerAmount = msg.value - fee;
        id = escrowCount++;
        escrows[id] = EscrowData({
            buyer: payable(msg.sender), seller: seller,
            amount: msg.value, sellerAmount: sellerAmount,
            fee: fee, state: State.AWAITING_DELIVERY,
            createdAt: block.timestamp
        });
        emit EscrowCreated(id, msg.sender, seller, msg.value, fee);
        emit FundsDeposited(id, msg.value);
    }

    function release(uint256 id) external escrowExists(id) onlyBuyer(id) inState(id, State.AWAITING_DELIVERY) nonReentrant {
        EscrowData storage escrow = escrows[id];
        uint256 sellerAmount = escrow.sellerAmount;
        uint256 fee = escrow.fee;
        escrow.state = State.COMPLETE;
        escrow.amount = 0; escrow.sellerAmount = 0; escrow.fee = 0;
        accumulatedFees += fee;
        (bool ok,) = escrow.seller.call{value: sellerAmount}("");
        if (!ok) revert TransferFailed();
        emit FundsReleased(id, escrow.seller, sellerAmount, fee);
    }

    function refund(uint256 id) external escrowExists(id) onlyBuyer(id) inState(id, State.AWAITING_DELIVERY) nonReentrant {
        EscrowData storage escrow = escrows[id];
        uint256 amount = escrow.amount;
        escrow.state = State.REFUNDED;
        escrow.amount = 0; escrow.sellerAmount = 0; escrow.fee = 0;
        (bool ok,) = escrow.buyer.call{value: amount}("");
        if (!ok) revert TransferFailed();
        emit FundsRefunded(id, escrow.buyer, amount);
    }

    function withdrawFees() external onlyOwner nonReentrant {
        uint256 amount = accumulatedFees;
        if (amount == 0) revert NoFeesToWithdraw();
        accumulatedFees = 0;
        (bool ok,) = owner().call{value: amount}("");
        if (!ok) revert TransferFailed();
        emit FeesWithdrawn(owner(), amount);
    }

    function getEscrow(uint256 id) external view escrowExists(id) returns (EscrowData memory) {
        return escrows[id];
    }
    function getState(uint256 id) external view escrowExists(id) returns (State) {
        return escrows[id].state;
    }
}`;

export const CONTRACT_META = {
  name: 'Escrow',
  version: '1.0.0',
  network: 'Base Sepolia',
  chainId: 84532,
  address: ESCROW_ADDRESS,
  basescanUrl: `https://sepolia.basescan.org/address/${ESCROW_ADDRESS}`,
  compiler: 'Solc 0.8.35',
  license: 'MIT',
  features: [
    'CEI Pattern (Reentrancy Safe)',
    'OpenZeppelin ReentrancyGuard',
    'OpenZeppelin Ownable',
    'Custom Errors (Gas Optimized)',
    'Basis Points Fee System',
    'Fee Accumulation Pattern',
    'State Machine Architecture',
    'Indexed Events for Indexing'
  ]
};
