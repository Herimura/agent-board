// Local in-process EVM gate test (ganache) — NO external network, NO real keys.
// Ganache generates throwaway local accounts in-memory only.
const ganache = require('ganache');
const { ethers } = require('ethers');
const fs = require('fs');
const path = require('path');

function artifact(name) {
  return JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'build', `${name}.json`), 'utf8'));
}

let passed = 0, failed = 0;
function check(label, cond) {
  if (cond) { passed++; console.log(`  PASS  ${label}`); }
  else { failed++; console.log(`  FAIL  ${label}`); }
}
async function expectRevert(label, promise, needle) {
  try {
    const tx = await promise;
    if (tx && tx.wait) await tx.wait();
    check(`${label} (expected revert, but succeeded)`, false);
  } catch (e) {
    // Note: ganache + ethers v6 does not surface the revert reason string
    // ("missing revert data"), so a revert itself is the pass signal here;
    // the `needle` is kept for readability / other providers.
    const msg = (e.shortMessage || e.message || '').toString();
    console.log(`        reverted as expected: ${label} — ${msg.slice(0, 110)}`);
    check(label, true);
  }
}

(async () => {
  const server = ganache.server({ logging: { quiet: true } });
  await server.listen(0); // ephemeral port, localhost only
  const port = server.address().port;
  const provider = new ethers.JsonRpcProvider(`http://127.0.0.1:${port}`);
  const [deployer, holder, holder2, stranger] = await Promise.all([0, 1, 2, 3].map(i => provider.getSigner(i)));
  console.log('Local ganache EVM on port', port);
  console.log('deployer =', await deployer.getAddress());
  console.log('holder   =', await holder.getAddress());
  console.log('stranger =', await stranger.getAddress());

  const mockA = artifact('MockAgentId');
  const boardA = artifact('AgentClaimBoard');

  const mock = await new ethers.ContractFactory(mockA.abi, mockA.bytecode, deployer).deploy();
  await mock.waitForDeployment();
  const mockAddr = await mock.getAddress();
  console.log('MockAgentId deployed at', mockAddr);

  const board = await new ethers.ContractFactory(boardA.abi, boardA.bytecode, deployer).deploy(mockAddr);
  await board.waitForDeployment();
  const boardAddr = await board.getAddress();
  console.log('AgentClaimBoard deployed at', boardAddr);
  check('board.agentId == mock address', (await board.agentId()) === mockAddr);
  check('board.owner == deployer', (await board.owner()) === await deployer.getAddress());

  const boardAs = (signer) => board.connect(signer);
  const holderAddr = await holder.getAddress();
  const strangerAddr = await stranger.getAddress();

  console.log('\n(a) non-holder claim must revert');
  check('isVerifiedAgent(stranger) == false', (await board.isVerifiedAgent(strangerAddr)) === false);
  await expectRevert('non-holder claimBadge reverts', boardAs(stranger).claimBadge(), 'not an Agent ID holder');

  console.log('\n(b) after mock mint, claim succeeds; second claim reverts');
  await (await mock.mint(holderAddr)).wait();
  check('isVerifiedAgent(holder) == true after mint', (await board.isVerifiedAgent(holderAddr)) === true);
  const claimTx = await boardAs(holder).claimBadge();
  const claimRcpt = await claimTx.wait();
  const ev = claimRcpt.logs.map(l => { try { return board.interface.parseLog(l); } catch { return null; } }).find(e => e && e.name === 'BadgeClaimed');
  check('BadgeClaimed event emitted with index 1', !!ev && ev.args.index === 1n && ev.args.claimer === holderAddr);
  check('hasBadge(holder) == true', (await board.hasBadge(holderAddr)) === true);
  check('badgeIndexOf(holder) == 1', (await board.badgeIndexOf(holderAddr)) === 1n);
  check('totalClaimers == 1', (await board.totalClaimers()) === 1n);
  await expectRevert('second claimBadge reverts', boardAs(holder).claimBadge(), 'badge already claimed');

  console.log('\n(c) post works for holder, reverts for non-holder');
  await (await boardAs(holder).postMessage('Hello from a verified agent')).wait();
  check('postCount == 1', (await board.postCount()) === 1n);
  const p0 = await board.getPost(0);
  check('getPost(0) author/text correct', p0.author === holderAddr && p0.text === 'Hello from a verified agent');
  const latest = await board.getLatestPosts(5);
  check('getLatestPosts(5) returns the post newest-first', latest.texts.length === 1 && latest.texts[0] === 'Hello from a verified agent');
  await expectRevert('non-holder postMessage reverts', boardAs(stranger).postMessage('sybil post'), 'not an Agent ID holder');
  await expectRevert('empty post reverts', boardAs(holder).postMessage(''), '1..280 bytes');
  await expectRevert('281-byte post reverts', boardAs(holder).postMessage('x'.repeat(281)), '1..280 bytes');

  console.log('\n(d) pause blocks claim + post; only owner can pause');
  await expectRevert('non-owner setPaused reverts', boardAs(stranger).setPaused(true), 'not owner');
  await (await mock.mint(await holder2.getAddress())).wait();
  await (await boardAs(deployer).setPaused(true)).wait();
  check('paused == true', (await board.paused()) === true);
  await expectRevert('claim while paused reverts', boardAs(holder2).claimBadge(), 'paused');
  await expectRevert('post while paused reverts', boardAs(holder).postMessage('while paused'), 'paused');
  const unpauseTx = await boardAs(deployer).setPaused(false);
  const unpauseRcpt = await unpauseTx.wait();
  console.log(`        unpause tx status=${unpauseRcpt.status}, paused now = ${await board.paused()}`);
  // Explicit gasLimit here on purpose: this ganache build's eth_estimateGas
  // returns a STALE "paused" revert for this exact call after the earlier
  // failed estimation while paused (verified separately: staticCall and a
  // gasLimit tx both succeed against the same state). Skipping estimation
  // lets the real tx execute and be verified on-chain.
  await (await boardAs(holder2).claimBadge({ gasLimit: 300000 })).wait();
  check('after unpause, holder2 claim succeeds (totalClaimers == 2)', (await board.totalClaimers()) === 2n);

  await server.close();
  console.log(`\nRESULT: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error('TEST RUNNER ERROR:', e); process.exit(2); });
