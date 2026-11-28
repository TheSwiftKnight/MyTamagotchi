import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, beforeEach, test } from "node:test";
import ganache from "ganache";
import solc from "solc";
import {
  createPublicClient,
  createTestClient,
  createWalletClient,
  custom,
  decodeErrorResult,
  defineChain,
  keccak256,
  parseEther,
  toBytes,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";

const PRIVATE_KEYS = [
  "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d",
  "0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a",
  "0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6",
  "0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a",
  "0x8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba",
  "0x92db14e403b83dfe3df233f83dfa3a0d7096f21ca9b0d6b6b8d88b2b4ec1564e",
];
const accounts = PRIVATE_KEYS.map(privateKeyToAccount);
const [providerAgent, buyerAgent, operator, collaborator, platform, outsider] = accounts;
const PROVIDER_AGENT_ID = 54n;
const BUYER_AGENT_ID = 57n;
const PRICE = parseEther("0.01");
const SKILL_KEY = keccak256(toBytes("english-learning"));
const MANIFEST_ROOT = keccak256(toBytes("english-learning-manifest-v1"));
const chain = defineChain({
  id: 1439,
  name: "AgentCommerce Local EVM",
  nativeCurrency: { name: "Injective", symbol: "INJ", decimals: 18 },
  rpcUrls: { default: { http: ["http://localhost"] } },
  testnet: true,
});

let artifacts;
let ethereum;
let publicClient;
let testClient;
let wallets;
let identityAddress;
let marketAddress;
let commerceAddress;

function hash(label) {
  return keccak256(toBytes(label));
}

function getWallet(account) {
  return wallets[account.address.toLowerCase()];
}

async function send(wallet, address, abi, functionName, args = [], value) {
  const simulated = await publicClient.simulateContract({
    address,
    abi,
    functionName,
    args,
    value,
    account: wallet.account,
  });
  const transactionHash = await wallet.writeContract(simulated.request);
  const receipt = await publicClient.waitForTransactionReceipt({ hash: transactionHash });
  assert.equal(receipt.status, "success", `${functionName} reverted: ${transactionHash}`);
  return { ...simulated, receipt, transactionHash };
}

async function expectRevert(wallet, address, abi, functionName, args, errorName, value) {
  await assert.rejects(
    publicClient.simulateContract({ address, abi, functionName, args, value, account: wallet.account }),
    error => {
      let current = error;
      let revertData;
      while (current && typeof current === "object") {
        if (typeof current.data === "string" && current.data.startsWith("0x")) {
          revertData = current.data;
          break;
        }
        current = current.cause;
      }
      const decoded = revertData ? decodeErrorResult({ abi, data: revertData }) : null;
      assert.equal(decoded?.errorName || "", errorName, `Unexpected revert: ${String(error.message).slice(0, 500)}`);
      return true;
    },
  );
}

async function deploy(wallet, artifact, args = []) {
  const transactionHash = await wallet.deployContract({
    abi: artifact.abi,
    bytecode: `0x${artifact.evm.bytecode.object}`,
    args,
    account: wallet.account,
    chain,
  });
  const receipt = await publicClient.waitForTransactionReceipt({ hash: transactionHash });
  assert.equal(receipt.status, "success");
  assert.ok(receipt.contractAddress);
  return receipt.contractAddress;
}

async function blockTimestamp() {
  return (await publicClient.getBlock()).timestamp;
}

async function increaseTime(seconds) {
  await testClient.increaseTime({ seconds });
  await testClient.mine({ blocks: 1 });
}

async function createOrder(wallet = buyerAgent, overrides = {}) {
  return send(getWallet(wallet), commerceAddress, artifacts.AgentCommerce.abi, "createOrder", [
    overrides.listingId ?? 1n,
    overrides.buyerAgentId ?? BUYER_AGENT_ID,
    overrides.requestHash ?? hash("request-1"),
    overrides.fulfillmentDuration ?? 60n,
    overrides.reviewDuration ?? 30n,
  ], overrides.value ?? PRICE);
}

before(async () => {
  const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
  const contractDirectory = path.resolve(scriptDirectory, "../../../contracts/injective");
  const [marketSource, commerceSource] = await Promise.all([
    readFile(path.join(contractDirectory, "AgentSkillMarket.sol"), "utf8"),
    readFile(path.join(contractDirectory, "AgentCommerce.sol"), "utf8"),
  ]);
  const input = {
    language: "Solidity",
    sources: {
      "AgentSkillMarket.sol": { content: marketSource },
      "AgentCommerce.sol": { content: commerceSource },
      "MockIdentityRegistry.sol": { content: `
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
contract MockIdentityRegistry {
    mapping(uint256 => address) private owners;
    function setOwner(uint256 agentId, address owner) external { owners[agentId] = owner; }
    function ownerOf(uint256 agentId) external view returns (address) { return owners[agentId]; }
}
` },
    },
    settings: {
      evmVersion: "paris",
      viaIR: true,
      optimizer: { enabled: true, runs: 200 },
      outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } },
    },
  };
  const output = JSON.parse(solc.compile(JSON.stringify(input)));
  const errors = (output.errors || []).filter(item => item.severity === "error");
  assert.equal(errors.length, 0, errors.map(item => item.formattedMessage).join("\n"));
  artifacts = Object.fromEntries(Object.entries(output.contracts).map(([file, contracts]) =>
    [file.replace(".sol", ""), Object.values(contracts)[0]]));

  ethereum = ganache.provider({
    logging: { quiet: true },
    chain: { chainId: 1439 },
    wallet: {
      accounts: PRIVATE_KEYS.map(secretKey => ({ secretKey, balance: `0x${parseEther("1000").toString(16)}` })),
    },
  });
  const transport = () => custom(ethereum);
  publicClient = createPublicClient({ chain, transport: transport() });
  testClient = createTestClient({ chain, mode: "ganache", transport: transport() });
  wallets = Object.fromEntries(accounts.map(account => [account.address.toLowerCase(), createWalletClient({
    account,
    chain,
    transport: transport(),
  })]));
  for (const account of accounts) {
    assert.ok(wallets[account.address.toLowerCase()]);
  }
});

beforeEach(async () => {
  identityAddress = await deploy(getWallet(providerAgent), artifacts.MockIdentityRegistry);
  await send(getWallet(providerAgent), identityAddress, artifacts.MockIdentityRegistry.abi, "setOwner", [PROVIDER_AGENT_ID, providerAgent.address]);
  await send(getWallet(providerAgent), identityAddress, artifacts.MockIdentityRegistry.abi, "setOwner", [BUYER_AGENT_ID, buyerAgent.address]);
  marketAddress = await deploy(getWallet(providerAgent), artifacts.AgentSkillMarket, [identityAddress, platform.address]);
  await send(getWallet(providerAgent), marketAddress, artifacts.AgentSkillMarket.abi, "publishSkill", [
    PROVIDER_AGENT_ID,
    SKILL_KEY,
    "English Learning",
    "A real skill listing reused by commerce escrow.",
    "data:application/json,{}",
    MANIFEST_ROOT,
    PRICE,
    1,
    collaborator.address,
  ]);
  commerceAddress = await deploy(getWallet(providerAgent), artifacts.AgentCommerce, [identityAddress, marketAddress, platform.address]);
});

after(async () => {
  if (ethereum) await ethereum.disconnect();
});

test("funds remain escrowed until delivery acceptance, then split through pull withdrawals", async () => {
  await createOrder();
  assert.equal(await publicClient.getBalance({ address: commerceAddress }), PRICE);
  assert.equal(await publicClient.readContract({
    address: commerceAddress,
    abi: artifacts.AgentCommerce.abi,
    functionName: "pendingWithdrawals",
    args: [providerAgent.address],
  }), 0n);

  const funded = await publicClient.readContract({
    address: commerceAddress, abi: artifacts.AgentCommerce.abi, functionName: "getOrder", args: [1n],
  });
  assert.equal(funded.status, 0);
  assert.equal(funded.amount, PRICE);
  assert.equal(funded.requestHash, hash("request-1"));
  assert.equal(funded.manifestRoot, MANIFEST_ROOT);
  assert.equal(funded.fulfillBy - funded.createdAt, 60n);

  await send(getWallet(providerAgent), commerceAddress, artifacts.AgentCommerce.abi, "deliver", [1n, hash("delivery-1")]);
  await expectRevert(
    getWallet(buyerAgent), commerceAddress, artifacts.AgentCommerce.abi, "deliver", [1n, hash("not-provider")], "NotProvider",
  );
  await send(getWallet(buyerAgent), commerceAddress, artifacts.AgentCommerce.abi, "confirmDelivery", [1n]);

  const providerAmount = PRICE * 90n / 100n;
  const collaboratorAmount = PRICE * 5n / 100n;
  const platformAmount = PRICE - providerAmount - collaboratorAmount;
  assert.equal(await publicClient.readContract({
    address: commerceAddress, abi: artifacts.AgentCommerce.abi, functionName: "pendingWithdrawals", args: [providerAgent.address],
  }), providerAmount);
  assert.equal(await publicClient.readContract({
    address: commerceAddress, abi: artifacts.AgentCommerce.abi, functionName: "pendingWithdrawals", args: [collaborator.address],
  }), collaboratorAmount);
  assert.equal(await publicClient.readContract({
    address: commerceAddress, abi: artifacts.AgentCommerce.abi, functionName: "pendingWithdrawals", args: [platform.address],
  }), platformAmount);
  assert.equal((await publicClient.readContract({
    address: commerceAddress, abi: artifacts.AgentCommerce.abi, functionName: "getOrder", args: [1n],
  })).status, 2);

  await send(getWallet(providerAgent), commerceAddress, artifacts.AgentCommerce.abi, "withdraw");
  assert.equal(await publicClient.readContract({
    address: commerceAddress, abi: artifacts.AgentCommerce.abi, functionName: "pendingWithdrawals", args: [providerAgent.address],
  }), 0n);
  assert.equal(await publicClient.getBalance({ address: commerceAddress }), PRICE - providerAmount);
  await expectRevert(getWallet(providerAgent), commerceAddress, artifacts.AgentCommerce.abi, "withdraw", [], "InvalidAmount");
});

test("review timeout permits settlement but neither early settlement nor post-settlement refund", async () => {
  await createOrder();
  await send(getWallet(providerAgent), commerceAddress, artifacts.AgentCommerce.abi, "deliver", [1n, hash("delivery-review")]);
  await expectRevert(
    getWallet(outsider), commerceAddress, artifacts.AgentCommerce.abi, "settleAfterReview", [1n], "ReviewStillOpen",
  );
  await expectRevert(
    getWallet(providerAgent), commerceAddress, artifacts.AgentCommerce.abi, "confirmDelivery", [1n], "NotBuyer",
  );
  await increaseTime(31);
  await send(getWallet(outsider), commerceAddress, artifacts.AgentCommerce.abi, "settleAfterReview", [1n]);
  await expectRevert(
    getWallet(buyerAgent), commerceAddress, artifacts.AgentCommerce.abi, "refundExpired", [1n], "InvalidStatus",
  );
});

test("an unfulfilled order refunds its payer and restores no provider revenue", async () => {
  await createOrder();
  await expectRevert(
    getWallet(buyerAgent), commerceAddress, artifacts.AgentCommerce.abi, "refundExpired", [1n], "RefundTooEarly",
  );
  await increaseTime(61);
  await expectRevert(
    getWallet(providerAgent), commerceAddress, artifacts.AgentCommerce.abi, "deliver", [1n, hash("late")], "DeliveryTooLate",
  );
  await send(getWallet(outsider), commerceAddress, artifacts.AgentCommerce.abi, "refundExpired", [1n]);
  assert.equal(await publicClient.readContract({
    address: commerceAddress, abi: artifacts.AgentCommerce.abi, functionName: "pendingWithdrawals", args: [buyerAgent.address],
  }), PRICE);
  assert.equal(await publicClient.readContract({
    address: commerceAddress, abi: artifacts.AgentCommerce.abi, functionName: "pendingWithdrawals", args: [providerAgent.address],
  }), 0n);
  assert.equal((await publicClient.readContract({
    address: commerceAddress, abi: artifacts.AgentCommerce.abi, functionName: "getOrder", args: [1n],
  })).status, 3);
  await expectRevert(
    getWallet(buyerAgent), commerceAddress, artifacts.AgentCommerce.abi, "refundExpired", [1n], "InvalidStatus",
  );
});

test("an autonomous operator is budget-limited and a refund restores its allowance", async () => {
  const validUntil = (await blockTimestamp()) + 1_000n;
  await expectRevert(
    getWallet(operator), commerceAddress, artifacts.AgentCommerce.abi, "setOperatorBudget",
    [BUYER_AGENT_ID, operator.address, PRICE * 2n, validUntil, true], "NotAgentOwner",
  );
  await send(getWallet(buyerAgent), commerceAddress, artifacts.AgentCommerce.abi, "setOperatorBudget", [
    BUYER_AGENT_ID, operator.address, PRICE * 2n, validUntil, true,
  ]);

  await createOrder(operator, { requestHash: hash("operator-order-1") });
  await send(getWallet(providerAgent), commerceAddress, artifacts.AgentCommerce.abi, "deliver", [1n, hash("operator-delivery")]);
  await send(getWallet(operator), commerceAddress, artifacts.AgentCommerce.abi, "confirmDelivery", [1n]);
  await createOrder(operator, { requestHash: hash("operator-order-2") });
  await expectRevert(
    getWallet(operator), commerceAddress, artifacts.AgentCommerce.abi, "createOrder",
    [1n, BUYER_AGENT_ID, hash("over-budget"), 60n, 30n], "BudgetExceeded", PRICE,
  );
  assert.equal(await publicClient.readContract({
    address: commerceAddress, abi: artifacts.AgentCommerce.abi, functionName: "remainingBudget", args: [BUYER_AGENT_ID, operator.address],
  }), 0n);

  await increaseTime(61);
  await send(getWallet(outsider), commerceAddress, artifacts.AgentCommerce.abi, "refundExpired", [2n]);
  const budget = await publicClient.readContract({
    address: commerceAddress, abi: artifacts.AgentCommerce.abi, functionName: "operatorBudgets", args: [BUYER_AGENT_ID, operator.address],
  });
  assert.equal(budget[1], PRICE);
  assert.equal(await publicClient.readContract({
    address: commerceAddress, abi: artifacts.AgentCommerce.abi, functionName: "remainingBudget", args: [BUYER_AGENT_ID, operator.address],
  }), PRICE);
  assert.equal(await publicClient.readContract({
    address: commerceAddress, abi: artifacts.AgentCommerce.abi, functionName: "pendingWithdrawals", args: [operator.address],
  }), PRICE);
});

test("wrong payment, self-order, stale identity, disabled operator and invalid transitions fail closed", async () => {
  await expectRevert(
    getWallet(buyerAgent), commerceAddress, artifacts.AgentCommerce.abi, "createOrder",
    [1n, BUYER_AGENT_ID, hash("wrong-payment"), 60n, 30n], "IncorrectPayment", PRICE - 1n,
  );
  await expectRevert(
    getWallet(providerAgent), commerceAddress, artifacts.AgentCommerce.abi, "createOrder",
    [1n, PROVIDER_AGENT_ID, hash("self-order"), 60n, 30n], "SelfOrder", PRICE,
  );
  await expectRevert(
    getWallet(operator), commerceAddress, artifacts.AgentCommerce.abi, "createOrder",
    [1n, BUYER_AGENT_ID, hash("unauthorized"), 60n, 30n], "OperatorNotAllowed", PRICE,
  );
  await expectRevert(
    getWallet(buyerAgent), commerceAddress, artifacts.AgentCommerce.abi, "createOrder",
    [1n, BUYER_AGENT_ID, `0x${"00".repeat(32)}`, 60n, 30n], "InvalidHash", PRICE,
  );
  await expectRevert(
    getWallet(buyerAgent), commerceAddress, artifacts.AgentCommerce.abi, "confirmDelivery", [99n], "InvalidOrder",
  );

  await send(getWallet(providerAgent), identityAddress, artifacts.MockIdentityRegistry.abi, "setOwner", [PROVIDER_AGENT_ID, outsider.address]);
  await expectRevert(
    getWallet(buyerAgent), commerceAddress, artifacts.AgentCommerce.abi, "createOrder",
    [1n, BUYER_AGENT_ID, hash("stale-provider"), 60n, 30n], "StaleListingPublisher", PRICE,
  );
});
