// The illustrative signed AI-PBOM behind "Load sample signed AI-PBOM" on /stack/.
// Built and signed during `astro build` (src/pages/stack/sample-pbom.json.ts), so
// its vendor facts are always the current catalog's.
//
// The key is made for one build and the private half is thrown away. It is never
// PolicyPeek's key: the document names itself a sample in its key id, issuer and
// project, and the normal verifier answers "Key not found" for it.
import { generateEd25519KeyPair, signPbomPayload, type AiPbomDocument, type JwksDocument } from "../../../packages/core/src/index.ts";
import { exportPbom, type EvaluationData } from "./stackImport.ts";
import { SAMPLE_STACKS } from "./stackSamples.ts";

export const SAMPLE_KID = "illustrative-sample-key";
export const SAMPLE_ISSUER = "illustrative-sample.invalid";
export const SAMPLE_PROJECT = "Illustrative sample (not a real company)";
export const SAMPLE_PLAN = "business_team";

export interface SamplePbom {
  document: AiPbomDocument;
  keys: JwksDocument;
}

export async function buildSamplePbom(data: EvaluationData, now = new Date().toISOString()): Promise<SamplePbom> {
  const { payload } = exportPbom(SAMPLE_STACKS[0].domains, SAMPLE_PLAN, data, [], now);
  payload.project.name = SAMPLE_PROJECT;
  const pair = await generateEd25519KeyPair(SAMPLE_KID);
  const document = await signPbomPayload(payload, { privateJwk: pair.privateJwk, kid: SAMPLE_KID, issuer: SAMPLE_ISSUER, issuedAt: now });
  return { document, keys: { keys: [pair.publicJwk] } };
}
