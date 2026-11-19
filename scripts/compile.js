// Compile contracts with solc-js (standard JSON I/O), write ABI+bytecode to build/
const fs = require('fs');
const path = require('path');
const solc = require('solc');

const root = path.join(__dirname, '..');
const sources = {};
for (const f of ['AgentClaimBoard.sol', 'MockAgentId.sol']) {
  sources[f] = { content: fs.readFileSync(path.join(root, 'contracts', f), 'utf8') };
}

const input = {
  language: 'Solidity',
  sources,
  settings: {
    evmVersion: 'paris', // explicit, widely-supported target (avoids newer opcodes some VMs reject)
    optimizer: { enabled: true, runs: 200 },
    outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } },
  },
};

const output = JSON.parse(solc.compile(JSON.stringify(input)));
let hasError = false;
for (const e of output.errors || []) {
  console.log(`${e.severity.toUpperCase()}: ${e.formattedMessage.trim()}`);
  if (e.severity === 'error') hasError = true;
}
if (hasError) process.exit(1);

const buildDir = path.join(root, 'build');
fs.mkdirSync(buildDir, { recursive: true });
for (const [file, contracts] of Object.entries(output.contracts)) {
  for (const [name, c] of Object.entries(contracts)) {
    const artifact = { contractName: name, source: file, abi: c.abi, bytecode: '0x' + c.evm.bytecode.object };
    fs.writeFileSync(path.join(buildDir, `${name}.json`), JSON.stringify(artifact, null, 2));
    console.log(`Wrote build/${name}.json  (bytecode ${c.evm.bytecode.object.length / 2} bytes, abi ${c.abi.length} entries)`);
  }
}
console.log('solc version:', solc.version());
console.log('COMPILE OK');
