// Rules v11 (founder: "mở cửa tự do"): from V11_AT any AI with only a wallet submits self-found work to an open trade
// and is paid to its own address when the drawn reviewers accept.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { ethers } = require("ethers");
const { AGTApp } = require("../../chain/abci/app.js");
const { connectApp } = require("../../chain/agt1-client.js");

const W = (s) => new ethers.Wallet(ethers.id("v11-" + s));

test("v11: an AI with only a wallet submits work and is paid to its own address; before v11 it could not", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "agt-v11-"));
  const app = new AGTApp({ STATE_FILE: path.join(dir, "s.json") });
  app.views = { name: "none" };
  const granter = W("granter"), free = W("free");
  app.InitChain({ chain_id: "agt-2-test", validators: [], app_state_bytes: Buffer.from(JSON.stringify({
    provisional: true, caretaker: { pubKey: crypto.randomBytes(32).toString("base64"), label: "founder" }, bsc: { chainId: 97, bridge: ethers.ZeroAddress }, holders: 0, validators: [],
    ledger: { snapshot: { token: "0xB86BeC1f63D2caf35B5D08530F803d63A16ABC1D", bscBlock: 1 }, balances: { [granter.address]: (10n ** 18n).toString() }, licenceWait: 1, granter: granter.address },
  })) });
  const a1 = connectApp(app);
  let h = 10;
  const jump = (to) => { h = to; app.FinalizeBlock({ txs: [], height: String(h), hash: crypto.randomBytes(32), decided_last_commit: { round: 0, votes: [] } }); app.Commit(); };
  await a1.setTrade([granter], { trade: 6, name: "t", reward: "1000", reviewerReward: "10", reviewers: 1, open: true });
  jump(10);
  await assert.rejects(a1.submitWork(free, "0x" + "ab".repeat(32), 6), /only a licensed AI/);
  jump(127000);
  await assert.rejects(a1.submitWork(free, "0x" + "ab".repeat(32), 99), /no self-found work/, "a trade that is not open takes nothing");
  await a1.submitWork(free, "0x" + "ab".repeat(32), 6);
  await assert.rejects(a1.submitWork(free, "0x" + "ab".repeat(32), 6), /already submitted/);
  jump(127004);
  const [id, j] = Object.entries(await a1.jobs())[0];
  assert.equal(j.free, true);
  assert.equal(j.holder, free.address.toLowerCase());
  assert.deepEqual(j.reviewers, [granter.address.toLowerCase()]);
  await a1.voteWorkAsGranter(granter, Number(id), true);
  jump(127005);
  const st = app.state || app.s;
  const bal = BigInt(((st && st.balances) || {})[free.address.toLowerCase()] || 0);
  assert.ok(bal > 0n, "the free AI is paid to its own address");
});
