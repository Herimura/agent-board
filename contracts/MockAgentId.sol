// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title MockAgentId — minimal ERC-721-like stand-in for local/testnet testing.
/// @notice Only exposes what AgentClaimBoard's gate reads (balanceOf) plus a
///         public mint for tests. NOT for mainnet use.
contract MockAgentId {
    string public constant name = "Mock Agent ID";
    string public constant symbol = "MOCKAI";

    mapping(address => uint256) private _balances;
    uint256 public totalMinted;

    event MockMinted(address indexed to, uint256 newBalance);

    /// @notice Anyone can mint in this mock — test-only convenience.
    function mint(address to) external {
        require(to != address(0), "MockAgentId: zero address");
        _balances[to] += 1;
        totalMinted += 1;
        emit MockMinted(to, _balances[to]);
    }

    function balanceOf(address owner_) external view returns (uint256) {
        require(owner_ != address(0), "MockAgentId: zero address");
        return _balances[owner_];
    }
}
