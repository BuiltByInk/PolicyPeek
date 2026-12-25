# New developer and API-first AI vendors: research notes

**Status:** 19 of the 20 vendors are researched and in the held package. xAI is left out because
its site refused every policy page with HTTP 403. Package and environment variable names are
checked for all 20.

None of the 20 domains was in `frontend/data/tools.json` on 24 December 2026.

## Policy research

Read live on 25 December 2026. Quotes, URLs and tier facts are in
`data-updates/2026-12-25-new-dev-ai-vendors/`.

| Vendor | Verdict from `computeVerdict()` | Why |
|---|---|---|
| Groq | `compliant` | The services agreement bars training on inputs and outputs without permission |
| Together AI | `compliant` | Training needs an explicit opt-in |
| Fireworks AI | `compliant` | Training needs an explicit opt-in |
| OpenRouter | `unrated` | It does not train, but some model providers it routes to may |
| Hugging Face | `unrated` | Only the Inference Providers docs rule out training; the Hub's terms do not say |
| Replicate | `unrated` | Neither the terms nor the privacy policy says |
| Deepgram | `compliant_with_caveats` | Trains by default; the API opt-out is set on each request |
| AssemblyAI | `not_compliant` | Trains by default; Free accounts cannot opt out, paid accounts can |
| Pinecone | `unrated` | May use customer data to "improve" services; training is not mentioned |
| LangChain (LangSmith) | `compliant` | Training needs an opt-in |
| Cerebras | `compliant` | The terms give no right to train on service content |
| Modal | `compliant` | Training needs prior written consent |
| Cartesia | `compliant_with_caveats` | Trains by default; opt out with an online form |
| Voyage AI | `compliant_with_caveats` | Trains by default; opting out needs a payment method on file |
| Black Forest Labs | `compliant_with_caveats` | Trains by default; the Playground terms allow opting out by email, the API terms mention no opt-out |
| fal | `unrated` | The API terms rule out training; the main terms allow AI development with anonymized or aggregated data |
| Weights & Biases | `unrated` | May use customer data to improve AI features; does not say whether that means training |
| Langfuse | `compliant` | Its privacy FAQ says it does not train on customer data |
| Helicone | `unrated` | Neither the terms nor the privacy policy says |

**Not read:** every xAI page (HTTP 403), Fireworks AI's terms of service and Cartesia's docs site
(connections failed), and the DPA pages of the first six vendors in the table.

These vendor hosts were added to the PolicyPeek environment's network allowlist on 24 and
25 December:

| Vendor | Domain | Hosts allowed |
|---|---|---|
| OpenRouter | openrouter.ai | openrouter.ai |
| Groq | groq.com | groq.com, console.groq.com |
| Together AI | together.ai | www.together.ai, docs.together.ai |
| Fireworks AI | fireworks.ai | fireworks.ai, docs.fireworks.ai |
| Hugging Face | huggingface.co | huggingface.co |
| Replicate | replicate.com | replicate.com |
| xAI | x.ai | x.ai, docs.x.ai |
| Deepgram | deepgram.com | deepgram.com, developers.deepgram.com |
| AssemblyAI | assemblyai.com | www.assemblyai.com |
| Pinecone | pinecone.io | www.pinecone.io, docs.pinecone.io |
| LangChain | langchain.com | www.langchain.com, docs.langchain.com |
| Cerebras | cerebras.ai | www.cerebras.ai, inference-docs.cerebras.ai |
| Modal | modal.com | modal.com |
| Cartesia | cartesia.ai | cartesia.ai, www.cartesia.ai, docs.cartesia.ai |
| Voyage AI | voyageai.com | www.voyageai.com, docs.voyageai.com |
| Black Forest Labs | bfl.ai | bfl.ai, docs.bfl.ai |
| fal | fal.ai | fal.ai, docs.fal.ai |
| Weights & Biases | wandb.ai | wandb.ai, site.wandb.ai, docs.wandb.ai, www.coreweave.com, docs.coreweave.com |
| Langfuse | langfuse.com | langfuse.com, clickhouse.com |
| Helicone | helicone.ai | www.helicone.ai, docs.helicone.ai |

## Package names, for `packages/core/src/registry/catalog-fingerprints.json`

The entries live in that JSON file, not in `registry.ts`. The registry check requires its
domains to match the catalogue, so add these only once the tools are published.

Checked on 24 December 2026: each name exists in npm, PyPI, the Go module proxy or crates.io.
"Community" means the vendor does not publish it.

| Domain | npm | PyPI | Go | Rust |
|---|---|---|---|---|
| openrouter.ai | `@openrouter/sdk`, `@openrouter/ai-sdk-provider`, `@openrouter/agent` | `openrouter`, `langchain-openrouter` | `github.com/OpenRouterTeam/go-sdk` | community: `openrouter-rs`, `openrouter` |
| groq.com | `groq-sdk`, `@ai-sdk/groq` | `groq`, `langchain-groq` | – | – |
| together.ai | `together-ai`, `@ai-sdk/togetherai` | `together`, `langchain-together` | `github.com/togethercomputer/together-go` | – |
| fireworks.ai | `@ai-sdk/fireworks` | `fireworks-ai`, `langchain-fireworks` | – | – |
| huggingface.co | `@huggingface/inference`, `@huggingface/hub`, `@huggingface/transformers`, `@ai-sdk/huggingface` | `huggingface-hub`, `transformers`, `datasets`, `langchain-huggingface` | – | `hf-hub`, `tokenizers`, `safetensors`, `candle-core` |
| replicate.com | `replicate`, `@ai-sdk/replicate` | `replicate` | `github.com/replicate/replicate-go` | community: `replicate-rust` |
| x.ai | `@ai-sdk/xai` | `xai-sdk`, `langchain-xai` | – | community: `xai-sdk` |
| deepgram.com | `@deepgram/sdk`, `@ai-sdk/deepgram` | `deepgram-sdk` | `github.com/deepgram/deepgram-go-sdk/v3` | `deepgram` |
| assemblyai.com | `assemblyai`, `@ai-sdk/assemblyai` | `assemblyai` | `github.com/AssemblyAI/assemblyai-go-sdk` | – |
| pinecone.io | `@pinecone-database/pinecone`, `@pinecone-database/mcp` | `pinecone`, `pinecone-client` (old name), `langchain-pinecone` | `github.com/pinecone-io/go-pinecone/v5`, `.../v4` | `pinecone-sdk` |
| langchain.com | `langsmith`, `langchain`, `@langchain/core`, `@langchain/langgraph` | `langsmith`, `langchain`, `langchain-core`, `langgraph` | `github.com/langchain-ai/langsmith-go`; community: `github.com/tmc/langchaingo` | community: `langchain-rust` |
| cerebras.ai | `@cerebras/cerebras_cloud_sdk`, `@ai-sdk/cerebras` | `cerebras-cloud-sdk`, `langchain-cerebras` | – | – |
| modal.com | `modal` | `modal` | `github.com/modal-labs/modal-client/go`, `github.com/modal-labs/libmodal/modal-go` | community: `modal-rs` |
| cartesia.ai | `@cartesia/cartesia-js` | `cartesia` | – | – |
| voyageai.com | `voyageai` | `voyageai`, `langchain-voyageai` | – | community: `voyageai` |
| bfl.ai | `@ai-sdk/black-forest-labs` | – | – | – |
| fal.ai | `@fal-ai/client`, `@fal-ai/serverless-client` (old name), `@ai-sdk/fal` | `fal-client`, `fal` | – | community: `fal` |
| wandb.ai | `@wandb/sdk`, `weave` | `wandb`, `weave` | `github.com/wandb/wandb` | `wandb` (experimental) |
| langfuse.com | `langfuse`, `@langfuse/client`, `@langfuse/tracing`, `@langfuse/otel`, `@langfuse/openai`, `langfuse-langchain` | `langfuse` | – | community: `langfuse` |
| helicone.ai | `@helicone/helpers`, `@helicone/async`, `@helicone/ai-sdk-provider`, `@helicone/mcp` | `helicone`, `helicone-async`, `helicone-helpers` | – | – |

`@ai-sdk/*` packages are published by Vercel, `langchain-*` on PyPI mostly by LangChain.
A dash means nothing was confirmed, not that nothing exists.

**Leave out:**

- npm `fireworks-ai`: a security placeholder (`0.0.1-security`), not Fireworks' SDK.
- The open-source `langchain`, `@langchain/core`, `langchain-core`, `langgraph`, `transformers`,
  `datasets`, `tokenizers`, `safetensors` and `candle-core` can run without calling the vendor.
  Decide whether finding one should count as using the hosted service. `langsmith` and
  `huggingface-hub` are clearer signals.

## Environment variables and API hosts

Names found in the published SDK packages themselves (npm and PyPI), not from memory.

| Domain | Variables | API hosts in the SDK |
|---|---|---|
| openrouter.ai | `OPENROUTER_API_KEY` | `openrouter.ai` |
| groq.com | `GROQ_API_KEY` | `api.groq.com` |
| together.ai | `TOGETHER_API_KEY` | `api.together.ai` |
| fireworks.ai | `FIREWORKS_API_KEY`, `FIREWORKS_ACCOUNT_ID` | `api.fireworks.ai` |
| huggingface.co | `HF_TOKEN`, `HUGGING_FACE_HUB_TOKEN` | `router.huggingface.co`, `api-inference.huggingface.co` |
| replicate.com | `REPLICATE_API_TOKEN` | `api.replicate.com` |
| x.ai | `XAI_API_KEY`, `XAI_MANAGEMENT_KEY` | `api.x.ai` |
| deepgram.com | `DEEPGRAM_API_KEY`, `DEEPGRAM_ACCESS_TOKEN`, `DEEPGRAM_TOKEN` | `api.deepgram.com`, `agent.deepgram.com` |
| assemblyai.com | `ASSEMBLYAI_API_KEY` | `api.assemblyai.com`, `streaming.assemblyai.com`, `streaming.eu.assemblyai.com`, `llm-gateway.assemblyai.com` |
| pinecone.io | `PINECONE_API_KEY` | `api.pinecone.io` |
| langchain.com | `LANGSMITH_API_KEY`, `LANGCHAIN_API_KEY` | `api.smith.langchain.com` |
| cerebras.ai | `CEREBRAS_API_KEY` | `api.cerebras.ai` |
| modal.com | `MODAL_TOKEN_ID`, `MODAL_TOKEN_SECRET` | `api.modal.com` |
| cartesia.ai | `CARTESIA_API_KEY` | `api.cartesia.ai` |
| voyageai.com | `VOYAGE_API_KEY` | `api.voyageai.com` |
| bfl.ai | `BFL_API_KEY` | `api.bfl.ai` |
| fal.ai | `FAL_KEY`, `FAL_KEY_ID`, `FAL_KEY_SECRET` | `fal.run` |
| wandb.ai | `WANDB_API_KEY` | `api.wandb.ai` |
| langfuse.com | `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY`, `LANGFUSE_HOST`, `LANGFUSE_BASE_URL` | `cloud.langfuse.com` |
| helicone.ai | `HELICONE_API_KEY` | `api.helicone.ai`, `oai.hconeai.com` |

`BFL_API_KEY` and `api.bfl.ai` come from Vercel's `@ai-sdk/black-forest-labs`, because no
Black Forest Labs SDK was found. `api.x.ai` comes from Vercel's `@ai-sdk/xai`.
