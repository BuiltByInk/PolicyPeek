# Three-minute demo

For a sales call or a Loom recording. The offline steps were run on 24 December 2026, and the output shown is real,
shortened with `...`. The signing step needs the live service.

## Set up once

Make the demo project. The `.env` key is fake and is there to show that the file isn't read.

```bash
mkdir -p policypeek-demo && cd policypeek-demo
printf '%s\n' '{' '  "name": "demo-app",' '  "dependencies": {' '    "openai": "^4.0.0",' '    "@anthropic-ai/sdk": "^0.30.0",' '    "elevenlabs": "^1.0.0"' '  }' '}' > package.json
printf 'DEEPSEEK_API_KEY=\n' > .env.example
printf 'MISTRAL_API_KEY=not-a-real-key\n' > .env
```

**Before npm is live,** build the CLI from the repo root with the command below. Then type
`node /path/to/PolicyPeek/packages/cli/dist/cli.js` wherever the script says `npx policypeek`.

```bash
(cd packages/cli && npm ci && npm run build)
```

**Signed file for step 5.** You need the live API and a Pro key. Make it before the call so your key is never on screen:

```bash
read -rs POLICYPEEK_API_KEY && export POLICYPEEK_API_KEY
npx policypeek scan --format pbom --sign --out signed.json
unset POLICYPEEK_API_KEY
```

**Check on the day:**

- [ ] Run every command once. Verdicts can change, so update the words to match what you see.
- [ ] Large font, clean terminal, notifications off, no other projects or keys visible.
- [ ] Don't look up DeepSeek on its own. `lookup deepseek.com` crashes in the current build. The scan is fine.
- [ ] Don't demo Supabase or Cohere. Corrections to both verdicts are waiting to be applied.

## The script

### 1. The question (0:00 to 0:20)

**Show:** the empty terminal.

> "If a customer asked which AI vendors see their data, and whether any of them train on it, how long would it take you to
> answer? I'll do it for a small project now."

### 2. Scan (0:20 to 1:05)

```bash
npx policypeek scan --offline
```

```text
PolicyPeek: 4 AI vendor(s), judged on API / SDK terms

  Claude claude.com  Doesn't train on your data
    differs from the consumer plan: Trains by default, you can opt out
  ...
  DeepSeek deepseek.com  Trains by default, you can opt out
    API / SDK terms not separately verified, showing the consumer verdict
    found in .env.example:1 (DEEPSEEK_API_KEY)
  ...
  PASSED  0 error(s), 2 warning(s)
```

> "It found four AI vendors: three from packages and one from a key name in the env template. For each one, it says what the
> vendor's published policy says about training.
>
> Notice this line on DeepSeek: 'not separately verified'. We haven't checked its API terms separately, so it shows the
> consumer verdict and tells you.
>
> The project also has a real `.env` file with a Mistral key in it. Mistral isn't in the list, because PolicyPeek never opens
> that file. And I used `--offline`, so the scan sent nothing from this machine."

### 3. The evidence (1:05 to 1:35)

```bash
npx policypeek lookup claude.com --offline
```

```text
  Consumer / free  Trains by default, you can opt out
                   "We may use your Inputs and Outputs to train and improve Anthropic AI models, unless you opt out ..."
  ...
  API / SDK        Doesn't train on your data
                   "Anthropic may not train models on Customer Content from Services."
                   https://www.anthropic.com/legal/commercial-terms (read 2026-11-18)
```

> "Same company, two answers, depending on the plan. Under each is the vendor's own sentence, the link and the date it was
> read. An AI model finds the facts, but it doesn't choose the verdict. Fixed rules do."

### 4. Your rules (1:35 to 2:05)

```bash
npx policypeek scan --offline --preset api-zero-training
```

```text
  FAIL  DeepSeek (deepseek.com): Trains by default, you can opt out, on API / SDK terms.
  FAIL  ElevenLabs (elevenlabs.io): Trains by default, you can opt out, on API / SDK terms.
  ...
  FAILED  2 error(s), 0 warning(s)
```

> "Same project, stricter rule: fail if a vendor trains by default, even with an opt-out. That's a prompt to check those two
> vendors' API terms, not proof of a problem.
>
> In GitHub, the same check runs on each pull request, so you hear about a new AI vendor before it's merged. All of this is
> free."

### 5. Proof and monitoring (2:05 to 2:40)

```bash
npx policypeek verify signed.json
```

```text
PASS     signed by PolicyPeek and unchanged since
```

> "This is what Pro adds. It's the same vendor list, signed by PolicyPeek. Your customer can check it with the free tool. If
> anyone changes it, the check fails. It covers the vendor facts. It isn't a compliance certificate."

**Show:** `https://getpolicypeek.com/watchlist/`, signed in, with a few demo tools.

> "You can also put your vendors on a watchlist and get an email or Slack message when a published verdict changes. Pro is $89
> a month, for up to 75 tools."

**If signing isn't live,** run this instead and say it's coming:

```bash
npx policypeek scan --offline --format pbom --out ai-pbom.json
```

> "This is the list as a file. It isn't signed. Signing is part of Pro and isn't available yet."

### 6. Close (2:40 to 3:00)

**On a call:**

> "Could you run that first command on one of your repos this week, and tell me what it missed?"

**On Loom:**

> "The command is `npx policypeek scan --offline`. Try it on one repo, and tell me what it missed. It reports what vendors
> publish, and it isn't legal advice."

## Questions you'll get

| Question | Answer |
|---|---|
| Does it upload our code? | No. By default it sends vendor domains and the plan type. Offline, nothing. |
| What if a vendor isn't in the catalog? | Its package or key name won't be recognised, so it won't show up. An unlisted remote MCP server or model address in a config file is listed as not rated. You can submit a tool on the website. |
| How current is it? | Every result shows its date. Up to 5 tools are rechecked a day, starting with those last confirmed over 30 days ago. |
| Can it be wrong? | Yes. That's why it shows the source. Tell me, and I'll recheck it. |
| Does it catch ChatGPT in the browser? | No. It only reads files in the repo. |
| Does passing mean we comply with GDPR? | No. It means the vendors' published terms meet the rules you chose. |
| Does Pro watch our private DPA? | No. You can save a link to it with a tool, but it isn't monitored. |

## Clean up

```bash
cd .. && rm -r policypeek-demo
```
