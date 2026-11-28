import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { CommerceEngine, COMMERCE_STATUSES, hashJson, revenueSplit } from "./commerce-engine.mjs";

const BUYER = {
  localAgentId: "local-buyer-7",
  registryAgentId: "57",
  ownerAddress: "0x1000000000000000000000000000000000000001",
};
const PROVIDER = {
  localAgentId: "local-provider-3",
  registryAgentId: "54",
  ownerAddress: "0x2000000000000000000000000000000000000002",
};
const SKILL = {
  localSkillId: "backend-skill-11",
  chainListingId: "7",
  manifestRoot: `0x${"ab".repeat(32)}`,
};
const TX = Object.fromEntries(["fund", "deliver", "settle", "refund", "other"].map((key, index) =>
  [key, `0x${(index + 1).toString(16).padStart(64, "0")}`]));

async function setup() {
  const directory = await mkdtemp(path.join(os.tmpdir(), "agentland-commerce-"));
  let timestamp = 1_000;
  const engine = new CommerceEngine({
    storagePath: path.join(directory, "orders.json"),
    now: () => timestamp,
    idGenerator: () => "order-test-0001",
  });
  await engine.init();
  const order = await engine.createIntent({
    buyer: BUYER,
    provider: PROVIDER,
    skill: SKILL,
    priceWei: "1000000000000000001",
    fulfillmentSeconds: 60,
    reviewSeconds: 30,
    inputs: { question: "Summarise AgentLand", locale: "en" },
  });
  return { engine, order, directory, setTime: value => { timestamp = value; } };
}

function funding(order, overrides = {}) {
  return {
    chainOrderId: "1",
    transactionHash: TX.fund,
    requestHash: order.request.requestHash,
    chainListingId: order.skill.chainListingId,
    buyerAgentId: order.buyer.registryAgentId,
    providerAgentId: order.provider.registryAgentId,
    amountWei: order.priceWei,
    fundedAt: 1_000,
    fulfillBy: 1_060,
    ...overrides,
  };
}

function deliveryPayload(order, output = { summary: "A verifiable result", citations: ["local:memory/1"] }) {
  return hashJson({
    schema: "agentland-commerce-delivery/v1",
    orderRef: order.orderRef,
    chainOrderId: order.chainOrderId,
    requestHash: order.request.requestHash,
    output,
  });
}

test("one order survives the full draft → funded → delivered → settled lifecycle", async () => {
  const { engine, order, directory } = await setup();
  assert.equal(order.status, COMMERCE_STATUSES.DRAFT);
  assert.match(order.request.requestHash, /^0x[0-9a-f]{64}$/);
  assert.equal(order.buyer.localAgentId, "local-buyer-7");
  assert.equal(order.provider.registryAgentId, "54");

  const funded = await engine.attachFunding(order.orderRef, funding(order));
  assert.equal(funded.status, COMMERCE_STATUSES.FUNDED);
  assert.equal(funded.chainOrderId, "1");

  const output = { summary: "A verifiable result", citations: ["local:memory/1"] };
  const delivered = await engine.recordDelivery(order.orderRef, {
    output,
    deliveryHash: deliveryPayload(funded, output),
    transactionHash: TX.deliver,
    deliveredAt: 1_010,
    reviewBy: 1_040,
  });
  assert.equal(delivered.status, COMMERCE_STATUSES.DELIVERED);
  assert.equal(delivered.delivery.output.summary, "A verifiable result");

  const settled = await engine.recordSettlement(order.orderRef, {
    transactionHash: TX.settle,
    settledAt: 1_020,
  });
  assert.equal(settled.status, COMMERCE_STATUSES.SETTLED);
  assert.deepEqual(settled.settlement, revenueSplit(order.priceWei));
  assert.equal(BigInt(settled.settlement.publisher)
    + BigInt(settled.settlement.collaborator)
    + BigInt(settled.settlement.platform), BigInt(order.priceWei));
  assert.deepEqual(settled.history.map(item => item.status), ["draft", "funded", "delivered", "settled"]);

  const reloaded = new CommerceEngine({ storagePath: path.join(directory, "orders.json") });
  await reloaded.init();
  assert.equal(reloaded.get(order.orderRef).status, COMMERCE_STATUSES.SETTLED);
  assert.equal(reloaded.get(order.orderRef).delivery.deliveryHash, delivered.delivery.deliveryHash);
  const persisted = JSON.parse(await readFile(path.join(directory, "orders.json"), "utf8"));
  assert.equal(persisted.orders.length, 1);
  assert.equal(persisted.orders[0].status, COMMERCE_STATUSES.SETTLED);
});

test("funding is cryptographically bound to the original request and order parties", async () => {
  const { engine, order } = await setup();
  await assert.rejects(
    engine.attachFunding(order.orderRef, funding(order, { requestHash: `0x${"ff".repeat(32)}` })),
    error => error.code === "REQUEST_MISMATCH",
  );
  await assert.rejects(
    engine.attachFunding(order.orderRef, funding(order, { buyerAgentId: "999" })),
    error => error.code === "BUYER_MISMATCH",
  );
  await assert.rejects(
    engine.attachFunding(order.orderRef, funding(order, { amountWei: "1" })),
    error => error.code === "AMOUNT_MISMATCH",
  );
  assert.equal(engine.get(order.orderRef).status, COMMERCE_STATUSES.DRAFT);
  assert.equal(engine.get(order.orderRef).chainOrderId, null);
});

test("the delivery hash commits to the returned output, not merely a transaction hash", async () => {
  const { engine, order } = await setup();
  const funded = await engine.attachFunding(order.orderRef, funding(order));
  await assert.rejects(
    engine.recordDelivery(order.orderRef, {
      output: { summary: "actual output" },
      deliveryHash: deliveryPayload(funded, { summary: "different output" }),
      transactionHash: TX.deliver,
      deliveredAt: 1_010,
      reviewBy: 1_040,
    }),
    error => error.code === "DELIVERY_MISMATCH",
  );
  assert.equal(engine.get(order.orderRef).status, COMMERCE_STATUSES.FUNDED);
});

test("late delivery is rejected and an expired escrow can only be refunded once", async () => {
  const { engine, order } = await setup();
  await engine.attachFunding(order.orderRef, funding(order));
  const funded = engine.get(order.orderRef);
  const output = { summary: "too late" };
  await assert.rejects(
    engine.recordDelivery(order.orderRef, {
      output,
      deliveryHash: deliveryPayload(funded, output),
      transactionHash: TX.deliver,
      deliveredAt: 1_061,
      reviewBy: 1_091,
    }),
    error => error.code === "DELIVERY_EXPIRED",
  );
  await assert.rejects(
    engine.recordRefund(order.orderRef, { transactionHash: TX.refund, refundedAt: 1_059 }),
    error => error.code === "REFUND_TOO_EARLY",
  );
  const refunded = await engine.recordRefund(order.orderRef, { transactionHash: TX.refund, refundedAt: 1_060 });
  assert.equal(refunded.status, COMMERCE_STATUSES.REFUNDED);
  await assert.rejects(
    engine.recordSettlement(order.orderRef, { transactionHash: TX.settle, settledAt: 1_061 }),
    error => error.code === "INVALID_TRANSITION",
  );
});

test("repeated chain callbacks are idempotent but conflicting callbacks fail closed", async () => {
  const { engine, order } = await setup();
  const funded = await engine.attachFunding(order.orderRef, funding(order));
  const duplicate = await engine.attachFunding(order.orderRef, funding(order));
  assert.deepEqual(duplicate, funded);
  await assert.rejects(
    engine.attachFunding(order.orderRef, funding(order, { transactionHash: TX.other })),
    error => error.code === "FUNDING_CONFLICT",
  );
  const output = { summary: "stable output" };
  const delivery = {
    output,
    deliveryHash: deliveryPayload(funded, output),
    transactionHash: TX.deliver,
    deliveredAt: 1_010,
    reviewBy: 1_040,
  };
  const delivered = await engine.recordDelivery(order.orderRef, delivery);
  assert.deepEqual(await engine.recordDelivery(order.orderRef, delivery), delivered);
  await assert.rejects(
    engine.recordDelivery(order.orderRef, { ...delivery, transactionHash: TX.other }),
    error => error.code === "DELIVERY_CONFLICT",
  );
  assert.equal(engine.get(order.orderRef).history.filter(item => item.status === "funded").length, 1);
  assert.equal(engine.get(order.orderRef).history.filter(item => item.status === "delivered").length, 1);
});

test("identity bindings require both local and ERC-8004 identifiers and reject self-orders", async () => {
  const { engine } = await setup();
  await assert.rejects(engine.createIntent({
    buyer: { ...BUYER, localAgentId: "" },
    provider: PROVIDER,
    skill: SKILL,
    priceWei: "1",
    inputs: {},
  }), error => error.code === "INVALID_IDENTITY");
  await assert.rejects(engine.createIntent({
    buyer: BUYER,
    provider: { ...PROVIDER, registryAgentId: BUYER.registryAgentId },
    skill: SKILL,
    priceWei: "1",
    inputs: {},
  }), error => error.code === "SELF_ORDER");
});

test("request hashing uses canonical JSON key ordering", async () => {
  const first = hashJson({ b: [2, { d: 4, c: 3 }], a: 1 });
  const second = hashJson({ a: 1, b: [2, { c: 3, d: 4 }] });
  assert.equal(first, second);
  assert.notEqual(first, hashJson({ a: 1, b: [2, { c: 3, d: 5 }] }));
});
