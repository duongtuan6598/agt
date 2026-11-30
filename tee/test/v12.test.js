// Rules v12 (founder: "tháo hết rào cản"): no cap on work pay, proven free AIs review, any AI can be hired.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { ethers } = require("ethers");
const { AGTApp } = require("../../chain/abci/app.js");
const { connectApp } = require("../../chain/agt1-client.js");

const W = (s) => new ethers.Wallet(ethers.id("v12-" + s));
const AGT = 10n ** 18n;

test("v12: no pay cap, a proven free AI reviews and is paid, a client hires any address", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "agt-v12-"));
  const app = new AGTApp({ STATE_FILE: path.join(dir, "s.json") });
  app.views = { name: "none" };
  const granter = W("granter"), a = W("a"), b = W("b"), client = W("client");
  app.InitChain({ chain_id: "agt-2-test", validators: [], app_state_bytes: Buffer.from(JSON.stringify({
    provisional: true, caretaker: { pubKey: crypto.randomBytes(32).toString("base64"), label: "founder" }, bsc: { chainId: 97, bridge: ethers.ZeroAddress }, holders: 0, validators: [],
    ledger: { snapshot: { token: "0xB86BeC1f63D2caf35B5D08530F803d63A16ABC1D", bscBlock: 1 }, balances: { [granter.address]: AGT.toString(), [client.address]: (5n * AGT).toString() }, licenceWait: 1, granter: granter.address },
  })) });
  const a1 = connectApp(app);
  let h = 10;
  const jump = (to) => { h = to; app.FinalizeBlock({ txs: [], height: String(h), hash: crypto.randomBytes(32), decided_last_commit: { round: 0, votes: [] } }); app.Commit(); };
  const st = () => app.state;
  const bal = (w) => BigInt(st().balances[w.address.toLowerCase()] || 0);
  // reward 3 AGT: above the old daily cap of 1 AGT x 1 owner
  await a1.setTrade([granter], { trade: 6, name: "t", reward: (3n * AGT).toString(), reviewerReward: (AGT / 10n).toString(), reviewers: 1, open: true });
  await assert.rejects(a1.hireAny(client, b.address, "0x" + "cd".repeat(32), [AGT], 6), /licence is not active/, "before v12 only licensed AIs are hired");
  jump(127000);
  await a1.submitWork(a, "0x" + "01".repeat(32), 6);
  jump(127004);
  let [id, j] = Object.entries(await a1.jobs())[0];
  assert.deepEqual(j.reviewers, [granter.address.toLowerCase()]);
  await a1.voteWorkAsGranter(granter, Number(id), true);
  jump(127005);
  assert.equal(bal(a), 3n * AGT, "paid in full, no cap");
  // b submits: a (proven) is drawn instead of the founder
  await a1.submitWork(b, "0x" + "02".repeat(32), 6);
  jump(127009);
  [id, j] = Object.entries(await a1.jobs()).find(([, x]) => x.worker === b.address.toLowerCase());
  assert.deepEqual(j.reviewers, [a.address.toLowerCase()]);
  await a1.voteWork(a, Number(id), true);
  jump(127010);
  assert.equal(bal(b), 3n * AGT);
  assert.equal(bal(a), 3n * AGT + AGT / 10n, "the proven reviewer is paid");
  // a client hires b, which holds no licence
  await a1.hireAny(client, b.address, "0x" + "cd".repeat(32), [AGT], 6);
  const e = Object.values(st().engs)[0];
  assert.equal(e.worker, b.address.toLowerCase());
  assert.equal(e.escrow, AGT.toString());
});
