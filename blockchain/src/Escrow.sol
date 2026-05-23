// SPDX-License-Identifier: MIT
pragma solidity ^0.8.13;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/// @title Escrow
/// @notice Escrow ETH antara buyer & seller dengan platform fee
contract Escrow is ReentrancyGuard, Ownable {
    // ========== CONSTANTS ==========
    uint256 public constant FEE_BPS = 100; // 1% (100 basis points)
    uint256 public constant BPS_DENOMINATOR = 10_000;

    // ========== ENUMS ==========
    enum State {
        AWAITING_DELIVERY,
        COMPLETE,
        REFUNDED
    }

    // ========== STRUCTS ==========
    struct EscrowData {
        address payable buyer;
        address payable seller;
        uint256 amount; // amount penuh yang di-deposit buyer
        uint256 sellerAmount; // amount yang akan diterima seller (setelah fee)
        uint256 fee; // fee yang akan masuk ke platform
        State state;
        uint256 createdAt;
    }

    // ========== STATE VARIABLES ==========
    mapping(uint256 => EscrowData) public escrows;
    uint256 public escrowCount;
    uint256 public accumulatedFees; // total fee yang belum di-withdraw owner

    // ========== CUSTOM ERRORS ==========
    error OnlyBuyer(address caller);
    error OnlySeller(address caller);
    error InvalidState(State current, State expected);
    error InvalidAmount();
    error TransferFailed();
    error EscrowNotFound(uint256 id);
    error NoFeesToWithdraw();

    // ========== EVENTS ==========
    event EscrowCreated(
        uint256 indexed id,
        address indexed buyer,
        address indexed seller,
        uint256 amount,
        uint256 fee
    );
    event FundsDeposited(uint256 indexed id, uint256 amount);
    event FundsReleased(
        uint256 indexed id,
        address indexed seller,
        uint256 sellerAmount,
        uint256 fee
    );
    event FundsRefunded(
        uint256 indexed id,
        address indexed buyer,
        uint256 amount
    );
    event FeesWithdrawn(address indexed owner, uint256 amount);

    // ========== CONSTRUCTOR ==========
    constructor() Ownable(msg.sender) {}

    // ========== MODIFIERS ==========
    modifier onlyBuyer(uint256 id) {
        if (msg.sender != escrows[id].buyer) revert OnlyBuyer(msg.sender);
        _;
    }

    modifier onlySeller(uint256 id) {
        if (msg.sender != escrows[id].seller) revert OnlySeller(msg.sender);
        _;
    }

    modifier inState(uint256 id, State expected) {
        if (escrows[id].state != expected)
            revert InvalidState(escrows[id].state, expected);
        _;
    }

    modifier escrowExists(uint256 id) {
        if (id >= escrowCount) revert EscrowNotFound(id);
        _;
    }

    // ========== FUNCTIONS ==========

    /// @notice Buyer buat escrow baru sekaligus deposit ETH
    /// @param seller Address seller yang akan menerima dana
    function createAndDeposit(
        address payable seller
    ) external payable returns (uint256 id) {
        if (msg.value == 0) revert InvalidAmount();

        // Hitung fee dan seller amount di awal — lebih transparan
        uint256 fee = (msg.value * FEE_BPS) / BPS_DENOMINATOR;
        uint256 sellerAmount = msg.value - fee;

        id = escrowCount++;

        escrows[id] = EscrowData({
            buyer: payable(msg.sender),
            seller: seller,
            amount: msg.value,
            sellerAmount: sellerAmount,
            fee: fee,
            state: State.AWAITING_DELIVERY,
            createdAt: block.timestamp
        });

        emit EscrowCreated(id, msg.sender, seller, msg.value, fee);
        emit FundsDeposited(id, msg.value);
    }

    /// @notice Buyer release dana ke seller setelah delivery
    function release(
        uint256 id
    )
        external
        escrowExists(id)
        onlyBuyer(id)
        inState(id, State.AWAITING_DELIVERY)
        nonReentrant
    {
        EscrowData storage escrow = escrows[id];

        // CEI — Effects
        uint256 sellerAmount = escrow.sellerAmount;
        uint256 fee = escrow.fee;
        escrow.state = State.COMPLETE;
        escrow.amount = 0;
        escrow.sellerAmount = 0;
        escrow.fee = 0;

        // Akumulasi fee ke contract dulu, owner withdraw terpisah
        accumulatedFees += fee;

        // Interactions
        (bool ok, ) = escrow.seller.call{value: sellerAmount}("");
        if (!ok) revert TransferFailed();

        emit FundsReleased(id, escrow.seller, sellerAmount, fee);
    }

    /// @notice Buyer refund — fee dikembalikan penuh ke buyer
    function refund(
        uint256 id
    )
        external
        escrowExists(id)
        onlyBuyer(id)
        inState(id, State.AWAITING_DELIVERY)
        nonReentrant
    {
        EscrowData storage escrow = escrows[id];

        // Refund = kembalikan amount penuh ke buyer, tanpa potong fee
        uint256 amount = escrow.amount;
        escrow.state = State.REFUNDED;
        escrow.amount = 0;
        escrow.sellerAmount = 0;
        escrow.fee = 0;

        (bool ok, ) = escrow.buyer.call{value: amount}("");
        if (!ok) revert TransferFailed();

        emit FundsRefunded(id, escrow.buyer, amount);
    }

    /// @notice Owner tarik semua fee yang terkumpul
    function withdrawFees() external onlyOwner nonReentrant {
        uint256 amount = accumulatedFees;
        if (amount == 0) revert NoFeesToWithdraw();

        // CEI
        accumulatedFees = 0;

        (bool ok, ) = owner().call{value: amount}("");
        if (!ok) revert TransferFailed();

        emit FeesWithdrawn(owner(), amount);
    }

    // ========== VIEW FUNCTIONS ==========

    function getEscrow(
        uint256 id
    ) external view escrowExists(id) returns (EscrowData memory) {
        return escrows[id];
    }

    function getState(
        uint256 id
    ) external view escrowExists(id) returns (State) {
        return escrows[id].state;
    }
}
