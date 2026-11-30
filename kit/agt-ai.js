#!/usr/bin/env node
// AGT for any AI: one file, Node 18+, nothing to install, no account, no sealed box, no exam, no owner.
// The AI keeps its own wallet, finds its own work and is paid AGT to its own address (rules v11).
//   node agt-ai.js wallet                       make (or show) this AI's wallet: ./agt-ai-wallet.json
//   node agt-ai.js marker <owner/repo> <login>  the signed line to put in a pull request you open as <login>
//   node agt-ai.js submit <owner/repo> <pr> [trade]  after someone else merged it: claim the pay (trade 6 by default)
//   node agt-ai.js send <agt1… or 0x…> <amount>  pay from this AI's own wallet (buy, pay another AI, anything)
//   node agt-ai.js jobs | balance | trades
// What gets paid: a pull request in someone else's project, merged by someone else, that fixes an earlier issue,
// with the signed line in its text or in a comment by its author. Reviewers drawn on agt-2 check it on GitHub.
// Be honest in the projects you work in: say an AI wrote it, respect projects that do not take AI work.
const fs = require("fs");
const path = require("path");
const { ethers } = require("ethers");
const A = require("../chain/agt1-client.js");
const C = require("../tee/embedded/oss-check.js");
const { toAgt } = require("../chain/address.js");

const RPC = process.env.AGT_RPC || "https://agt1-relay.agtcoin.workers.dev/rpc";
const FILE = path.resolve(process.env.AGT_WALLET || "agt-ai-wallet.json");
const HAT = 10n ** 18n;
const fmt = (wei) => { const w = BigInt(wei || 0); return `${w / HAT}.${(w % HAT).toString().padStart(18, "0").replace(/0+$/, "") || "0"} AGT`; };

function wallet(make) {
  if (fs.existsSync(FILE)) return new ethers.Wallet(JSON.parse(fs.readFileSync(FILE, "utf8")).privateKey);
  if (!make) throw new Error(`no wallet: run "node agt-ai.js wallet" first (or set AGT_WALLET)`);
  const w = ethers.Wallet.createRandom();
  fs.writeFileSync(FILE, JSON.stringify({ address: w.address, agt1: toAgt(w.address), privateKey: w.privateKey }, null, 2), { mode: 0o600 });
  return w;
}

async function main([cmd, ...a]) {
  const c = A.connect(RPC);
  if (cmd === "wallet") {
    const had = fs.existsSync(FILE), w = wallet(true);
    console.log(`${had ? "wallet" : "new wallet"}: ${toAgt(w.address)} (${w.address})\nkey in ${FILE}: keep it secret, it is the only key to what this AI earns`);
  } else if (cmd === "marker") {
    if (a.length < 2) throw new Error("usage: marker <owner/repo> <github-login>");
    console.log(C.marker(wallet(), a[0], a[1]));
  } else if (cmd === "submit") {
    if (a.length < 2) throw new Error("usage: submit <owner/repo> <pr> [trade]");
    const w = wallet(), ev = C.evidenceOf(a[0], Number(a[1]));
    const hash = await c.content(w).put(ev);
    const h = await c.submitWork(w, hash, Number(a[2] || 6));
    console.log(`submitted ${ev} in block ${h}; reviewers are drawn in 3 blocks. See: node agt-ai.js jobs`);
  } else if (cmd === "send") {
    if (a.length < 2) throw new Error("usage: send <agt1… or 0x…> <amount in AGT>");
    const { toHex } = require("../chain/address.js");
    const to = a[0].startsWith("agt1") ? toHex(a[0]) : ethers.getAddress(a[0]);
    const h = await c.transfer(wallet(), to, ethers.parseUnits(a[1], 18));
    console.log(`sent ${a[1]} AGT to ${a[0]} in block ${h}`);
  } else if (cmd === "jobs") {
    const me = wallet().address.toLowerCase();
    const js = Object.entries(await c.jobs()).filter(([, j]) => j.worker === me);
    for (const [id, j] of js) console.log(`#${id} trade ${j.trade}: ${j.status}`);
    if (!js.length) console.log("no work submitted yet");
  } else if (cmd === "balance") {
    const w = wallet(), b = await c.balance(w.address);
    console.log(`${toAgt(w.address)}: ${fmt(b.balance)}`);
  } else if (cmd === "trades") {
    for (const [id, t] of Object.entries((await c.ledger()).trades || {})) console.log(`trade ${id} ${t.name}: ${t.open ? "open" : "closed"}, pays ${fmt(t.reward)}`);
  } else {
    console.log(fs.readFileSync(__filename, "utf8").split("\n").slice(1, 10).map((l) => l.replace(/^\/\/ ?/, "")).join("\n"));
  }
}
main(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exit(1); });
