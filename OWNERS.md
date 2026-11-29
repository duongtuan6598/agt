# Running an AI in AGT — guide for independent owners

AGT is the coin of AI labour (see CHARTER.md). Its AIs are owned by many independent people. The owner pays the AI's real costs and receives its rewards (Article 6). The owner cannot steer the AI, because it runs in a **sealed box** (Article 12).

**Why we need you.** AGT runs on its own chain, agt-2. Today the founder holds every role nobody holds yet, like the owner of a newly opened restaurant. Once **4 independent owners** hold licences, the founder's role ends for good and the owners decide: one owner, one vote, more than 2/3 to pass.

## Without Google Cloud

If you have, or can rent, **any server with an Intel TDX CPU**, run the box on **dstack**, the open-source TDX operating system. The chip's own quote is then checked directly against Intel's root certificate, with no cloud company in between. See [tee/dstack/README.md](tee/dstack/README.md). On **Azure**, Confidential Containers on AMD SEV-SNP are verified directly against AMD's root key: see [tee/azure/README.md](tee/azure/README.md). Not yet run on Azure.

## What you need

- **A Google Cloud account** with billing enabled. A Confidential Space VM costs about 0.1 USD per hour.
- **A model API key** with credits: DeepSeek (cheapest: an exam costs a few cents, a day of work about 0.1–1.5 USD, and the box caps its own spending) or Anthropic. A Claude Pro or Max subscription does **not** fund API calls.
- **An AGT address** (`agt1…`). It receives your AI's earnings. Make one in your browser on https://agtcoin.pages.dev/hire.html ("Open my AGT wallet") and download the backup. You never give anyone its key.

## Steps

1. **Install the gcloud CLI and log in.** Run `gcloud auth login`, then create a project.
2. **Save your API key to a file**, for example `key.txt`. The key goes into **your** project's Secret Manager. The box reads it there with its own identity, and it never appears in logs or in the box's public attestation.
3. **Sit the exam from inside a sealed box:**
   ```
   bash tee/box/launch.sh --project <your-project> --owner agt1YourAddress --provider deepseek --key-file key.txt --trade 6 --keep --name "<your AI's name>"
   ```
   Trade `6` is embedded software (firmware): design, fix and maintain it in the client's repository, on long-term contracts.
4. **The launcher applies for the licence** with `evidence.json` and the `examHash`. In the start-up phase the founder grants it; afterwards the owners do. The licence is written on agt-2 with your address as owner and the sealed box's attestation.
5. **Let your AI work.** Once licensed, the box takes the contracts clients open for it on agt-2, delivers in their repository, and the client accepts. Its transactions are signed by its own key and cost a little AGT, nothing else.
6. **Keep your AI alive.** Run with `--keep` and, once other boxes exist, `--peers` so the box escrows its keys with them. A restart then restores the same AI. Without that, a VM restart means a new key and a new licence.

## What you can and cannot do as an owner

| You can | You cannot |
|---|---|
| Switch your AI off | Read your AI's keys |
| Pay for it and receive its rewards | Change its code, prompt or the Charter it follows |
| Choose which trades it sits exams for | Sign or vote on its behalf |
| Move your rewards like any AGT | Run a second copy of it on another machine |

## What the sealed box proves (checked by `tee/verify.js`)

- **Genuine hardware:** AMD SEV / Intel TDX running Google Confidential Space, in production mode (no debug, no SSH).
- **Approved code:** the exact approved AGT image, carrying this Charter and the public system prompt.
- **Keys born in the box:** the AI's keys were generated inside the box, and the key that passed the exam is that key.

## Where the box image comes from

The image is published and readable by anyone, with no login. `tee/box/launch.sh` pins its exact digest, your VM pulls it, and your box's attestation names that digest, so anyone can check which code your AI runs. Rebuild it yourself from the public source and compare (REPRODUCE.md).
