// SPDX-License-Identifier: MIT
pragma solidity ^0.8.13;

import {Test, console} from "forge-std/Test.sol";
import {Escrow} from "../src/Escrow.sol";

contract EscrowTest is Test {
    Escrow public escrow;

    address payable buyer = payable(makeAddr("buyer"));
    address payable seller = payable(makeAddr("seller"));
    address payable hacker = payable(makeAddr("hacker"));
    address ownerWallet = makeAddr("owner");

    uint256 constant AMOUNT = 1 ether;
    uint256 constant FEE = (AMOUNT * 100) / 10_000; // 0.01 ETH
    uint256 constant SELLER_AMOUNT = AMOUNT - FEE; // 0.99 ETH

    function setUp() public {
        vm.prank(ownerWallet);
        escrow = new Escrow();
        vm.deal(buyer, 10 ether);
    }

    // --- HAPPY PATH ---

    function test_CreateAndDeposit() public {
        vm.prank(buyer);
        uint256 id = escrow.createAndDeposit{value: AMOUNT}(seller);

        Escrow.EscrowData memory data = escrow.getEscrow(id);
        assertEq(data.amount, AMOUNT);
        assertEq(data.fee, FEE);
        assertEq(data.sellerAmount, SELLER_AMOUNT);
        assertEq(uint(data.state), uint(Escrow.State.AWAITING_DELIVERY));
    }

    function test_Release_SellerGetsFeeDeducted() public {
        vm.prank(buyer);
        uint256 id = escrow.createAndDeposit{value: AMOUNT}(seller);

        uint256 sellerBefore = seller.balance;

        vm.prank(buyer);
        escrow.release(id);

        // Seller dapat 0.99 ETH
        assertEq(seller.balance, sellerBefore + SELLER_AMOUNT);

        // Fee terakumulasi di contract
        assertEq(escrow.accumulatedFees(), FEE);

        // State complete
        assertEq(uint(escrow.getState(id)), uint(Escrow.State.COMPLETE));
    }

    function test_Refund_BuyerGetsFullAmount() public {
        vm.prank(buyer);
        uint256 id = escrow.createAndDeposit{value: AMOUNT}(seller);

        uint256 buyerBefore = buyer.balance;

        vm.prank(buyer);
        escrow.refund(id);

        // Buyer dapat full 1 ETH kembali
        assertEq(buyer.balance, buyerBefore + AMOUNT);

        // Tidak ada fee terakumulasi
        assertEq(escrow.accumulatedFees(), 0);
    }

    function test_WithdrawFees() public {
        // Buat dan release escrow supaya ada fee
        vm.prank(buyer);
        uint256 id = escrow.createAndDeposit{value: AMOUNT}(seller);
        vm.prank(buyer);
        escrow.release(id);

        uint256 ownerBefore = escrow.owner().balance;

        // Owner withdraw fees
        vm.prank(ownerWallet);
        escrow.withdrawFees();

        // Owner dapat fee 0.01 ETH
        assertEq(ownerWallet.balance, ownerBefore + FEE);
        assertEq(escrow.accumulatedFees(), 0);
    }

    function test_AccumulatedFees_MultipleEscrows() public {
        // Buat 3 escrow dan release semua
        vm.startPrank(buyer);
        uint256 id1 = escrow.createAndDeposit{value: 1 ether}(seller);
        uint256 id2 = escrow.createAndDeposit{value: 2 ether}(seller);
        uint256 id3 = escrow.createAndDeposit{value: 3 ether}(seller);
        vm.stopPrank();

        vm.startPrank(buyer);
        escrow.release(id1);
        escrow.release(id2);
        escrow.release(id3);
        vm.stopPrank();

        // Total fee = 1% dari (1+2+3) ETH = 0.06 ETH
        uint256 expectedFees = (6 ether * 100) / 10_000;
        assertEq(escrow.accumulatedFees(), expectedFees);
    }

    // --- UNHAPPY PATH ---

    function test_RevertIf_WithdrawFeesNotOwner() public {
        vm.prank(buyer);
        uint256 id = escrow.createAndDeposit{value: AMOUNT}(seller);
        vm.prank(buyer);
        escrow.release(id);

        vm.prank(hacker);
        vm.expectRevert();
        escrow.withdrawFees();
    }

    function test_RevertIf_NoFeesToWithdraw() public {
        vm.prank(ownerWallet); // harus prank owner dulu
        vm.expectRevert(Escrow.NoFeesToWithdraw.selector);
        escrow.withdrawFees();
    }

    function test_RevertIf_SellerTriesRelease() public {
        vm.prank(buyer);
        uint256 id = escrow.createAndDeposit{value: AMOUNT}(seller);

        vm.prank(seller);
        vm.expectRevert(
            abi.encodeWithSelector(Escrow.OnlyBuyer.selector, seller)
        );
        escrow.release(id);
    }

    function test_RevertIf_ReleaseAfterComplete() public {
        vm.prank(buyer);
        uint256 id = escrow.createAndDeposit{value: AMOUNT}(seller);
        vm.prank(buyer);
        escrow.release(id);

        vm.prank(buyer);
        vm.expectRevert(
            abi.encodeWithSelector(
                Escrow.InvalidState.selector,
                Escrow.State.COMPLETE,
                Escrow.State.AWAITING_DELIVERY
            )
        );
        escrow.release(id);
    }

    function test_RevertIf_ZeroDeposit() public {
        vm.prank(buyer);
        vm.expectRevert(Escrow.InvalidAmount.selector);
        escrow.createAndDeposit{value: 0}(seller);
    }
}
