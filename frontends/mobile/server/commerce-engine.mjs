import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { keccak256, toBytes } from "viem";

export const COMMERCE_STATUSES = Object.freeze({
  DRAFT: "draft",
  FUNDED: "funded",
  DELIVERED: "delivered",
  SETTLED: "settled",
  REFUNDED: "refunded",
});

export class CommerceError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "CommerceError";
    this.code = code;
  }
}

function assert(condition, code, message) {
  if (!condition) throw new CommerceError(code, message);
}

function canonicalValue(value) {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") {
    assert(Number.isFinite(value), "INVALID_REQUEST", "Request numbers must be finite.");
    return value;
  }
  if (Array.isArray(value)) return value.map(canonicalValue);
  if (typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value).sort().map(key => {
        assert(value[key] !== undefined, "INVALID_REQUEST", `Request field ${key} is undefined.`);
        return [key, canonicalValue(value[key])];
      }),
    );
  }
  throw new CommerceError("INVALID_REQUEST", "Request payload must contain JSON values only.");
}

export function canonicalJson(value) {
  return JSON.stringify(canonicalValue(value));
}

export function hashJson(value) {
  return keccak256(toBytes(canonicalJson(value)));
}

function requireHash(value, field) {
  assert(/^0x[0-9a-f]{64}$/i.test(value || ""), "INVALID_HASH", `${field} must be a bytes32 hash.`);
  return value.toLowerCase();
}

function requireTransactionHash(value) {
  return requireHash(value, "transactionHash");
}

function requireAddress(value, field) {
  assert(/^0x[0-9a-f]{40}$/i.test(value || ""), "INVALID_IDENTITY", `${field} must be an EVM address.`);
  return value.toLowerCase();
}

function requireId(value, field, { allowZero = false } = {}) {
  const text = String(value ?? "");
  assert(/^\d+$/.test(text), "INVALID_IDENTITY", `${field} must be an unsigned integer.`);
  const id = BigInt(text);
  assert(allowZero || id > 0n, "INVALID_IDENTITY", `${field} must be greater than zero.`);
  return id.toString();
}

function requireAmount(value) {
  const amount = BigInt(String(value ?? "0"));
  assert(amount > 0n, "INVALID_AMOUNT", "Order price must be greater than zero.");
  return amount.toString();
}

function normalizeIdentity(value, role) {
  assert(value && typeof value === "object", "INVALID_IDENTITY", `${role} identity is required.`);
  assert(String(value.localAgentId || "").trim(), "INVALID_IDENTITY", `${role} localAgentId is required.`);
  return {
    localAgentId: String(value.localAgentId),
    registryAgentId: requireId(value.registryAgentId, `${role}.registryAgentId`),
    ownerAddress: requireAddress(value.ownerAddress, `${role}.ownerAddress`),
  };
}

function clone(value) {
  return structuredClone(value);
}

export function revenueSplit(amountWei) {
  const amount = BigInt(amountWei);
  const collaborator = amount * 5n / 100n;
  const platform = amount * 5n / 100n;
  return {
    publisher: (amount - collaborator - platform).toString(),
    collaborator: collaborator.toString(),
    platform: platform.toString(),
  };
}

export class CommerceEngine {
  constructor({ storagePath, now = () => Math.floor(Date.now() / 1000), idGenerator = randomUUID } = {}) {
    this.storagePath = storagePath;
    this.now = now;
    this.idGenerator = idGenerator;
    this.state = { schema: "agentland-commerce-store/v1", orders: [] };
  }

  async init() {
    if (!this.storagePath) return this;
    try {
      const saved = JSON.parse(await readFile(this.storagePath, "utf8"));
      assert(saved.schema === "agentland-commerce-store/v1" && Array.isArray(saved.orders),
        "INVALID_STORE", "Commerce storage has an unsupported schema.");
      this.state = saved;
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    return this;
  }

  async persist() {
    if (!this.storagePath) return;
    await mkdir(path.dirname(this.storagePath), { recursive: true });
    const temporary = `${this.storagePath}.${process.pid}.tmp`;
    await writeFile(temporary, `${JSON.stringify(this.state, null, 2)}\n`);
    await rename(temporary, this.storagePath);
  }

  get(orderRef) {
    const order = this.state.orders.find(item => item.orderRef === orderRef);
    assert(order, "ORDER_NOT_FOUND", `Order ${orderRef} does not exist.`);
    return clone(order);
  }

  list() {
    return this.state.orders.map(clone);
  }

  async createIntent(input) {
    const buyer = normalizeIdentity(input.buyer, "buyer");
    const provider = normalizeIdentity(input.provider, "provider");
    assert(buyer.registryAgentId !== provider.registryAgentId, "SELF_ORDER", "Buyer and provider must differ.");
    assert(input.skill && typeof input.skill === "object", "INVALID_SKILL", "Skill binding is required.");
    const skill = {
      localSkillId: String(input.skill.localSkillId || ""),
      chainListingId: requireId(input.skill.chainListingId, "skill.chainListingId"),
      manifestRoot: requireHash(input.skill.manifestRoot, "skill.manifestRoot"),
    };
    assert(skill.localSkillId.trim(), "INVALID_SKILL", "skill.localSkillId is required.");
    const orderRef = String(input.orderRef || this.idGenerator());
    assert(/^[A-Za-z0-9][A-Za-z0-9_-]{7,127}$/.test(orderRef), "INVALID_ORDER_REF", "Invalid orderRef.");
    assert(!this.state.orders.some(item => item.orderRef === orderRef), "ORDER_EXISTS", "orderRef already exists.");
    const priceWei = requireAmount(input.priceWei);
    const fulfillmentSeconds = Number(input.fulfillmentSeconds ?? 900);
    const reviewSeconds = Number(input.reviewSeconds ?? 300);
    assert(Number.isInteger(fulfillmentSeconds) && fulfillmentSeconds >= 60,
      "INVALID_DEADLINE", "fulfillmentSeconds must be an integer of at least 60 seconds.");
    assert(Number.isInteger(reviewSeconds) && reviewSeconds >= 30,
      "INVALID_DEADLINE", "reviewSeconds must be an integer of at least 30 seconds.");
    const inputs = canonicalValue(input.inputs ?? {});
    const requestHash = hashJson({
      schema: "agentland-commerce-request/v1",
      orderRef,
      buyerAgentId: buyer.registryAgentId,
      providerAgentId: provider.registryAgentId,
      chainListingId: skill.chainListingId,
      manifestRoot: skill.manifestRoot,
      priceWei,
      inputs,
    });
    const timestamp = this.now();
    const order = {
      schema: "agentland-commerce-order/v1",
      orderRef,
      chainOrderId: null,
      buyer,
      provider,
      skill,
      priceWei,
      request: { inputs, requestHash },
      delivery: null,
      fulfillmentSeconds,
      reviewSeconds,
      chain: null,
      status: COMMERCE_STATUSES.DRAFT,
      createdAt: timestamp,
      updatedAt: timestamp,
      history: [{ status: COMMERCE_STATUSES.DRAFT, at: timestamp }],
    };
    this.state.orders.unshift(order);
    await this.persist();
    return clone(order);
  }

  async attachFunding(orderRef, funding) {
    const order = this.state.orders.find(item => item.orderRef === orderRef);
    assert(order, "ORDER_NOT_FOUND", `Order ${orderRef} does not exist.`);
    const chainOrderId = requireId(funding.chainOrderId, "chainOrderId");
    const transactionHash = requireTransactionHash(funding.transactionHash);
    if (order.status === COMMERCE_STATUSES.FUNDED) {
      assert(order.chainOrderId === chainOrderId && order.chain.fundingTxHash === transactionHash,
        "FUNDING_CONFLICT", "Order is already bound to different funding.");
      return clone(order);
    }
    assert(order.status === COMMERCE_STATUSES.DRAFT, "INVALID_TRANSITION", "Only a draft can receive funding.");
    assert(requireHash(funding.requestHash, "requestHash") === order.request.requestHash,
      "REQUEST_MISMATCH", "Chain requestHash does not match the off-chain request.");
    assert(requireId(funding.chainListingId, "chainListingId") === order.skill.chainListingId,
      "LISTING_MISMATCH", "Chain listing does not match the order intent.");
    assert(requireId(funding.buyerAgentId, "buyerAgentId") === order.buyer.registryAgentId,
      "BUYER_MISMATCH", "Chain buyer does not match the order intent.");
    assert(requireId(funding.providerAgentId, "providerAgentId") === order.provider.registryAgentId,
      "PROVIDER_MISMATCH", "Chain provider does not match the order intent.");
    assert(requireAmount(funding.amountWei) === order.priceWei,
      "AMOUNT_MISMATCH", "Escrow amount does not match the order intent.");
    const fundedAt = Number(funding.fundedAt);
    const fulfillBy = Number(funding.fulfillBy);
    assert(Number.isInteger(fundedAt) && Number.isInteger(fulfillBy) && fulfillBy === fundedAt + order.fulfillmentSeconds,
      "DEADLINE_MISMATCH", "Chain fulfillment deadline does not match the order intent.");
    order.chainOrderId = chainOrderId;
    order.chain = {
      fundingTxHash: transactionHash,
      deliveryTxHash: null,
      settlementTxHash: null,
      refundTxHash: null,
      fundedAt,
      fulfillBy,
      deliveredAt: null,
      reviewBy: null,
      settledAt: null,
      refundedAt: null,
    };
    this.transition(order, COMMERCE_STATUSES.FUNDED, fundedAt, transactionHash);
    await this.persist();
    return clone(order);
  }

  async recordDelivery(orderRef, input) {
    const order = this.state.orders.find(item => item.orderRef === orderRef);
    assert(order, "ORDER_NOT_FOUND", `Order ${orderRef} does not exist.`);
    const output = canonicalValue(input.output);
    const deliveryHash = hashJson({
      schema: "agentland-commerce-delivery/v1",
      orderRef,
      chainOrderId: order.chainOrderId,
      requestHash: order.request.requestHash,
      output,
    });
    const transactionHash = requireTransactionHash(input.transactionHash);
    if (order.status === COMMERCE_STATUSES.DELIVERED) {
      assert(order.delivery.deliveryHash === deliveryHash && order.chain.deliveryTxHash === transactionHash,
        "DELIVERY_CONFLICT", "Order already has a different delivery.");
      return clone(order);
    }
    assert(order.status === COMMERCE_STATUSES.FUNDED, "INVALID_TRANSITION", "Only a funded order can be delivered.");
    assert(requireHash(input.deliveryHash, "deliveryHash") === deliveryHash,
      "DELIVERY_MISMATCH", "Submitted deliveryHash does not bind the actual output.");
    const deliveredAt = Number(input.deliveredAt);
    const reviewBy = Number(input.reviewBy);
    assert(Number.isInteger(deliveredAt) && deliveredAt < order.chain.fulfillBy,
      "DELIVERY_EXPIRED", "Delivery must occur before the fulfillment deadline.");
    assert(Number.isInteger(reviewBy) && reviewBy === deliveredAt + order.reviewSeconds,
      "DEADLINE_MISMATCH", "Review deadline does not match the order intent.");
    order.delivery = { output, deliveryHash };
    order.chain.deliveryTxHash = transactionHash;
    order.chain.deliveredAt = deliveredAt;
    order.chain.reviewBy = reviewBy;
    this.transition(order, COMMERCE_STATUSES.DELIVERED, deliveredAt, transactionHash);
    await this.persist();
    return clone(order);
  }

  async recordSettlement(orderRef, input) {
    const order = this.state.orders.find(item => item.orderRef === orderRef);
    assert(order, "ORDER_NOT_FOUND", `Order ${orderRef} does not exist.`);
    const transactionHash = requireTransactionHash(input.transactionHash);
    if (order.status === COMMERCE_STATUSES.SETTLED) {
      assert(order.chain.settlementTxHash === transactionHash,
        "SETTLEMENT_CONFLICT", "Order already has a different settlement.");
      return clone(order);
    }
    assert(order.status === COMMERCE_STATUSES.DELIVERED, "INVALID_TRANSITION", "Only a delivered order can settle.");
    const settledAt = Number(input.settledAt);
    assert(Number.isInteger(settledAt), "INVALID_DEADLINE", "settledAt must be a Unix timestamp.");
    order.chain.settlementTxHash = transactionHash;
    order.chain.settledAt = settledAt;
    order.settlement = revenueSplit(order.priceWei);
    this.transition(order, COMMERCE_STATUSES.SETTLED, settledAt, transactionHash);
    await this.persist();
    return clone(order);
  }

  async recordRefund(orderRef, input) {
    const order = this.state.orders.find(item => item.orderRef === orderRef);
    assert(order, "ORDER_NOT_FOUND", `Order ${orderRef} does not exist.`);
    const transactionHash = requireTransactionHash(input.transactionHash);
    if (order.status === COMMERCE_STATUSES.REFUNDED) {
      assert(order.chain.refundTxHash === transactionHash,
        "REFUND_CONFLICT", "Order already has a different refund.");
      return clone(order);
    }
    assert(order.status === COMMERCE_STATUSES.FUNDED, "INVALID_TRANSITION", "Only an undelivered funded order can refund.");
    const refundedAt = Number(input.refundedAt);
    assert(Number.isInteger(refundedAt) && refundedAt >= order.chain.fulfillBy,
      "REFUND_TOO_EARLY", "Refund is unavailable before the fulfillment deadline.");
    order.chain.refundTxHash = transactionHash;
    order.chain.refundedAt = refundedAt;
    this.transition(order, COMMERCE_STATUSES.REFUNDED, refundedAt, transactionHash);
    await this.persist();
    return clone(order);
  }

  transition(order, status, timestamp, transactionHash) {
    order.status = status;
    order.updatedAt = timestamp;
    order.history.push({ status, at: timestamp, transactionHash });
  }
}
