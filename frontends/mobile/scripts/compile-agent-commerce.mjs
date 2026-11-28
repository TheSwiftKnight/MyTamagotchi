import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import solc from "solc";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const contractPath = path.resolve(scriptDirectory, "../../../contracts/injective/AgentCommerce.sol");
const source = await readFile(contractPath, "utf8");
const input = {
  language: "Solidity",
  sources: { "AgentCommerce.sol": { content: source } },
  settings: {
    // Paris bytecode also runs on the local Ganache EVM used by contract tests.
    evmVersion: "paris",
    viaIR: true,
    optimizer: { enabled: true, runs: 200 },
    outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } },
  },
};
const output = JSON.parse(solc.compile(JSON.stringify(input)));
const errors = (output.errors || []).filter(item => item.severity === "error");
if (errors.length) throw new Error(errors.map(item => item.formattedMessage).join("\n"));
const artifact = output.contracts["AgentCommerce.sol"].AgentCommerce;
console.log(JSON.stringify({
  ok: true,
  contract: "AgentCommerce",
  evmVersion: "paris",
  abiEntries: artifact.abi.length,
  bytecodeBytes: artifact.evm.bytecode.object.length / 2,
}, null, 2));
