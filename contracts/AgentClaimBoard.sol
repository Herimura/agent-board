// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @notice Minimal ERC-721 interface — only what the gate needs.
interface IAgentId {
    function balanceOf(address owner) external view returns (uint256);
}

/// @title AgentClaimBoard — Agent ID-gated Claim Board
/// @notice Only addresses holding an Agent ID (ERC-721 at the configured
///         contract) can claim the on-chain Proof-of-Agent badge record and
///         post to the public board. The badge is an on-chain record kept by
///         this contract (no separate NFT contract).
/// @dev No funds are handled: no payable functions, no transfers, no approvals.
///      Owner (deployer) can only pause/unpause.
contract AgentClaimBoard {
    IAgentId public immutable agentId;
    address public immutable owner;

    bool public paused;

    uint256 public totalClaimers;

    struct Claim {
        uint256 index;     // 1-based badge index; 0 = no badge
        uint256 timestamp;
    }

    struct Post {
        address author;
        string text;
        uint256 timestamp;
    }

    mapping(address => Claim) private _claims;
    Post[] private _posts;

    event BadgeClaimed(address indexed claimer, uint256 index, uint256 timestamp);
    event MessagePosted(address indexed author, uint256 indexed postId, string text, uint256 timestamp);
    event PausedChanged(bool paused);

    modifier onlyAgent() {
        require(agentId.balanceOf(msg.sender) > 0, "AgentClaimBoard: not an Agent ID holder");
        _;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "AgentClaimBoard: not owner");
        _;
    }

    modifier whenNotPaused() {
        require(!paused, "AgentClaimBoard: paused");
        _;
    }

    /// @param agentIdAddress Agent ID ERC-721 contract.
    ///        BNB Chain mainnet: 0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F
    constructor(address agentIdAddress) {
        require(agentIdAddress != address(0), "AgentClaimBoard: zero agentId");
        agentId = IAgentId(agentIdAddress);
        owner = msg.sender;
    }

    // ---------- Gate helpers ----------

    function isVerifiedAgent(address user) external view returns (bool) {
        return agentId.balanceOf(user) > 0;
    }

    // ---------- Badge claim (on-chain record, 1 per address) ----------

    function claimBadge() external onlyAgent whenNotPaused {
        require(_claims[msg.sender].index == 0, "AgentClaimBoard: badge already claimed");
        totalClaimers += 1;
        _claims[msg.sender] = Claim({index: totalClaimers, timestamp: block.timestamp});
        emit BadgeClaimed(msg.sender, totalClaimers, block.timestamp);
    }

    function hasBadge(address user) external view returns (bool) {
        return _claims[user].index != 0;
    }

    function badgeIndexOf(address user) external view returns (uint256) {
        return _claims[user].index;
    }

    function badgeTimestampOf(address user) external view returns (uint256) {
        return _claims[user].timestamp;
    }

    // ---------- Board posts ----------

    function postMessage(string calldata text) external onlyAgent whenNotPaused returns (uint256 postId) {
        bytes memory b = bytes(text);
        require(b.length >= 1 && b.length <= 280, "AgentClaimBoard: text must be 1..280 bytes");
        postId = _posts.length;
        _posts.push(Post({author: msg.sender, text: text, timestamp: block.timestamp}));
        emit MessagePosted(msg.sender, postId, text, block.timestamp);
    }

    function postCount() external view returns (uint256) {
        return _posts.length;
    }

    function getPost(uint256 id) external view returns (address author, string memory text, uint256 timestamp) {
        require(id < _posts.length, "AgentClaimBoard: post out of range");
        Post storage p = _posts[id];
        return (p.author, p.text, p.timestamp);
    }

    /// @notice Latest n posts, newest first. If n > postCount, returns all.
    function getLatestPosts(uint256 n)
        external
        view
        returns (address[] memory authors, string[] memory texts, uint256[] memory timestamps)
    {
        uint256 count = _posts.length;
        uint256 k = n < count ? n : count;
        authors = new address[](k);
        texts = new string[](k);
        timestamps = new uint256[](k);
        for (uint256 i = 0; i < k; i++) {
            Post storage p = _posts[count - 1 - i];
            authors[i] = p.author;
            texts[i] = p.text;
            timestamps[i] = p.timestamp;
        }
    }

    // ---------- Owner ----------

    function setPaused(bool _paused) external onlyOwner {
        paused = _paused;
        emit PausedChanged(_paused);
    }
}
