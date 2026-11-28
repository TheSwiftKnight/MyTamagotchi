// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IERC8004IdentityRegistry {
    function ownerOf(uint256 agentId) external view returns (address);
}

interface IAgentSkillMarket {
    struct SkillListing {
        uint256 publisherAgentId;
        address publisher;
        address collaborator;
        bytes32 skillKey;
        bytes32 manifestRoot;
        uint128 priceWei;
        uint8 pricingMode;
        bool active;
        uint64 createdAt;
        string name;
        string summary;
        string metadataURI;
    }

    function getListing(uint256 listingId) external view returns (SkillListing memory);
}

/// @title AgentCommerce
/// @notice Task escrow for AgentLand. Native INJ stays locked until delivery is
///         accepted, the review window elapses, or an unfulfilled order expires.
/// @dev Skill listings remain in AgentSkillMarket. Private inputs and outputs
///      remain off-chain; requestHash and deliveryHash bind them to an order.
contract AgentCommerce {
    error InvalidAddress();
    error InvalidAgent();
    error InvalidAmount();
    error InvalidDuration();
    error InvalidHash();
    error InvalidOrder();
    error InvalidStatus();
    error ListingInactive();
    error NotAgentOwner();
    error NotBuyer();
    error NotProvider();
    error NotPlatform();
    error OperatorNotAllowed();
    error BudgetExceeded();
    error IncorrectPayment();
    error SelfOrder();
    error StaleListingPublisher();
    error DeliveryTooLate();
    error ReviewStillOpen();
    error RefundTooEarly();
    error TransferFailed();
    error ReentrantCall();

    enum Status {
        Funded,
        Delivered,
        Settled,
        Refunded
    }

    struct OperatorBudget {
        uint128 limit;
        uint128 spent;
        uint64 validUntil;
        bool enabled;
    }

    struct Order {
        uint256 listingId;
        uint256 buyerAgentId;
        uint256 providerAgentId;
        address buyerOperator;
        address payer;
        address provider;
        address collaborator;
        uint128 amount;
        bytes32 requestHash;
        bytes32 manifestRoot;
        bytes32 deliveryHash;
        uint64 createdAt;
        uint64 fulfillBy;
        uint64 reviewDuration;
        uint64 deliveredAt;
        uint64 reviewBy;
        Status status;
    }

    uint256 public constant MIN_FULFILLMENT_SECONDS = 60;
    uint256 public constant MAX_FULFILLMENT_SECONDS = 7 days;
    uint256 public constant MIN_REVIEW_SECONDS = 30;
    uint256 public constant MAX_REVIEW_SECONDS = 3 days;
    uint256 public constant COLLABORATOR_BPS = 500;
    uint256 public constant PLATFORM_BPS = 500;
    uint256 public constant BPS = 10_000;

    IERC8004IdentityRegistry public immutable identityRegistry;
    IAgentSkillMarket public immutable skillMarket;
    address public platform;
    uint256 public orderCount;

    mapping(uint256 => Order) private orders;
    mapping(uint256 => mapping(address => OperatorBudget)) public operatorBudgets;
    mapping(address => uint256) public pendingWithdrawals;

    uint256 private reentrancyStatus = 1;

    event OperatorBudgetUpdated(
        uint256 indexed buyerAgentId,
        address indexed operator,
        uint128 limit,
        uint128 spent,
        uint64 validUntil,
        bool enabled
    );
    event OrderCreated(
        uint256 indexed orderId,
        uint256 indexed listingId,
        uint256 indexed buyerAgentId,
        uint256 providerAgentId,
        address payer,
        address buyerOperator,
        bytes32 requestHash,
        uint128 amount,
        uint64 fulfillBy,
        uint64 reviewDuration
    );
    event OrderDelivered(
        uint256 indexed orderId,
        bytes32 indexed requestHash,
        bytes32 indexed deliveryHash,
        uint64 deliveredAt,
        uint64 reviewBy
    );
    event OrderSettled(
        uint256 indexed orderId,
        address provider,
        address collaborator,
        address platform,
        uint256 providerAmount,
        uint256 collaboratorAmount,
        uint256 platformAmount
    );
    event OrderRefunded(uint256 indexed orderId, address indexed payer, uint256 amount);
    event Withdrawal(address indexed account, uint256 amount);
    event PlatformUpdated(address indexed previousPlatform, address indexed newPlatform);

    modifier onlyPlatform() {
        if (msg.sender != platform) revert NotPlatform();
        _;
    }

    modifier nonReentrant() {
        if (reentrancyStatus != 1) revert ReentrantCall();
        reentrancyStatus = 2;
        _;
        reentrancyStatus = 1;
    }

    constructor(address identityRegistryAddress, address skillMarketAddress, address platformAddress) {
        if (identityRegistryAddress == address(0) || skillMarketAddress == address(0) || platformAddress == address(0)) {
            revert InvalidAddress();
        }
        identityRegistry = IERC8004IdentityRegistry(identityRegistryAddress);
        skillMarket = IAgentSkillMarket(skillMarketAddress);
        platform = platformAddress;
    }

    function setPlatform(address nextPlatform) external onlyPlatform {
        if (nextPlatform == address(0)) revert InvalidAddress();
        address previous = platform;
        platform = nextPlatform;
        emit PlatformUpdated(previous, nextPlatform);
    }

    /// @notice The Agent owner authorizes an operator to spend up to an aggregate
    ///         INJ budget. Reconfiguration preserves spent accounting.
    function setOperatorBudget(
        uint256 buyerAgentId,
        address operator,
        uint128 limit,
        uint64 validUntil,
        bool enabled
    ) external {
        _requireAgentOwner(buyerAgentId);
        if (operator == address(0) || operator == msg.sender) revert InvalidAddress();
        OperatorBudget storage budget = operatorBudgets[buyerAgentId][operator];
        budget.limit = limit;
        budget.validUntil = validUntil;
        budget.enabled = enabled;
        emit OperatorBudgetUpdated(buyerAgentId, operator, limit, budget.spent, validUntil, enabled);
    }

    function remainingBudget(uint256 buyerAgentId, address operator) external view returns (uint256) {
        OperatorBudget memory budget = operatorBudgets[buyerAgentId][operator];
        if (!budget.enabled || block.timestamp >= budget.validUntil || budget.spent >= budget.limit) return 0;
        return uint256(budget.limit - budget.spent);
    }

    function createOrder(
        uint256 listingId,
        uint256 buyerAgentId,
        bytes32 requestHash,
        uint64 fulfillmentDuration,
        uint64 reviewDuration
    ) external payable returns (uint256 orderId) {
        if (requestHash == bytes32(0)) revert InvalidHash();
        if (
            fulfillmentDuration < MIN_FULFILLMENT_SECONDS || fulfillmentDuration > MAX_FULFILLMENT_SECONDS
                || reviewDuration < MIN_REVIEW_SECONDS || reviewDuration > MAX_REVIEW_SECONDS
        ) revert InvalidDuration();

        IAgentSkillMarket.SkillListing memory listing = skillMarket.getListing(listingId);
        if (!listing.active) revert ListingInactive();
        if (listing.priceWei == 0) revert InvalidAmount();
        if (msg.value != listing.priceWei) revert IncorrectPayment();
        if (buyerAgentId == listing.publisherAgentId) revert SelfOrder();

        address buyerOwner = identityRegistry.ownerOf(buyerAgentId);
        if (buyerOwner == address(0)) revert InvalidAgent();
        if (identityRegistry.ownerOf(listing.publisherAgentId) != listing.publisher) {
            revert StaleListingPublisher();
        }

        address buyerOperator = msg.sender == buyerOwner ? address(0) : msg.sender;
        if (buyerOperator != address(0)) _spendBudget(buyerAgentId, buyerOperator, listing.priceWei);

        orderId = ++orderCount;
        uint64 createdAt = uint64(block.timestamp);
        uint64 fulfillBy = createdAt + fulfillmentDuration;
        address collaborator = listing.collaborator == address(0) ? listing.publisher : listing.collaborator;
        orders[orderId] = Order({
            listingId: listingId,
            buyerAgentId: buyerAgentId,
            providerAgentId: listing.publisherAgentId,
            buyerOperator: buyerOperator,
            payer: msg.sender,
            provider: listing.publisher,
            collaborator: collaborator,
            amount: listing.priceWei,
            requestHash: requestHash,
            manifestRoot: listing.manifestRoot,
            deliveryHash: bytes32(0),
            createdAt: createdAt,
            fulfillBy: fulfillBy,
            reviewDuration: reviewDuration,
            deliveredAt: 0,
            reviewBy: 0,
            status: Status.Funded
        });

        emit OrderCreated(
            orderId,
            listingId,
            buyerAgentId,
            listing.publisherAgentId,
            msg.sender,
            buyerOperator,
            requestHash,
            listing.priceWei,
            fulfillBy,
            reviewDuration
        );
    }

    function deliver(uint256 orderId, bytes32 deliveryHash) external {
        if (deliveryHash == bytes32(0)) revert InvalidHash();
        Order storage order = _order(orderId);
        if (msg.sender != order.provider) revert NotProvider();
        if (order.status != Status.Funded) revert InvalidStatus();
        if (block.timestamp >= order.fulfillBy) revert DeliveryTooLate();

        uint64 deliveredAt = uint64(block.timestamp);
        uint64 reviewBy = deliveredAt + order.reviewDuration;
        order.deliveryHash = deliveryHash;
        order.deliveredAt = deliveredAt;
        order.reviewBy = reviewBy;
        order.status = Status.Delivered;
        emit OrderDelivered(orderId, order.requestHash, deliveryHash, deliveredAt, reviewBy);
    }

    function confirmDelivery(uint256 orderId) external {
        Order storage order = _order(orderId);
        _requireBuyerActor(order);
        if (order.status != Status.Delivered) revert InvalidStatus();
        _settle(orderId, order);
    }

    /// @notice Permissionless finalization after the buyer's review window.
    function settleAfterReview(uint256 orderId) external {
        Order storage order = _order(orderId);
        if (order.status != Status.Delivered) revert InvalidStatus();
        if (block.timestamp < order.reviewBy) revert ReviewStillOpen();
        _settle(orderId, order);
    }

    /// @notice Permissionless refund finalization for an unfulfilled order.
    ///         Funds return to the payer through the pull-withdrawal ledger.
    function refundExpired(uint256 orderId) external {
        Order storage order = _order(orderId);
        if (order.status != Status.Funded) revert InvalidStatus();
        if (block.timestamp < order.fulfillBy) revert RefundTooEarly();
        order.status = Status.Refunded;
        pendingWithdrawals[order.payer] += order.amount;
        if (order.buyerOperator != address(0)) {
            OperatorBudget storage budget = operatorBudgets[order.buyerAgentId][order.buyerOperator];
            budget.spent -= order.amount;
            emit OperatorBudgetUpdated(
                order.buyerAgentId,
                order.buyerOperator,
                budget.limit,
                budget.spent,
                budget.validUntil,
                budget.enabled
            );
        }
        emit OrderRefunded(orderId, order.payer, order.amount);
    }

    function withdraw() external nonReentrant {
        uint256 amount = pendingWithdrawals[msg.sender];
        if (amount == 0) revert InvalidAmount();
        pendingWithdrawals[msg.sender] = 0;
        (bool success,) = msg.sender.call{value: amount}("");
        if (!success) revert TransferFailed();
        emit Withdrawal(msg.sender, amount);
    }

    function getOrder(uint256 orderId) external view returns (Order memory) {
        return _order(orderId);
    }

    function _order(uint256 orderId) internal view returns (Order storage) {
        if (orderId == 0 || orderId > orderCount) revert InvalidOrder();
        return orders[orderId];
    }

    function _requireAgentOwner(uint256 agentId) internal view {
        if (identityRegistry.ownerOf(agentId) != msg.sender) revert NotAgentOwner();
    }

    function _requireBuyerActor(Order storage order) internal view {
        if (msg.sender != order.buyerOperator && identityRegistry.ownerOf(order.buyerAgentId) != msg.sender) {
            revert NotBuyer();
        }
    }

    function _spendBudget(uint256 buyerAgentId, address operator, uint128 amount) internal {
        OperatorBudget storage budget = operatorBudgets[buyerAgentId][operator];
        if (!budget.enabled || block.timestamp >= budget.validUntil) revert OperatorNotAllowed();
        uint128 nextSpent = budget.spent + amount;
        if (nextSpent > budget.limit) revert BudgetExceeded();
        budget.spent = nextSpent;
        emit OperatorBudgetUpdated(
            buyerAgentId, operator, budget.limit, budget.spent, budget.validUntil, budget.enabled
        );
    }

    function _settle(uint256 orderId, Order storage order) internal {
        order.status = Status.Settled;
        uint256 amount = order.amount;
        uint256 collaboratorAmount = amount * COLLABORATOR_BPS / BPS;
        uint256 platformAmount = amount * PLATFORM_BPS / BPS;
        uint256 providerAmount = amount - collaboratorAmount - platformAmount;
        pendingWithdrawals[order.provider] += providerAmount;
        pendingWithdrawals[order.collaborator] += collaboratorAmount;
        pendingWithdrawals[platform] += platformAmount;
        emit OrderSettled(
            orderId,
            order.provider,
            order.collaborator,
            platform,
            providerAmount,
            collaboratorAmount,
            platformAmount
        );
    }
}
