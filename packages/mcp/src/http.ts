import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import type { PolicyPeekAdapter } from "./adapter.ts";
import { createPolicyPeekMcpServer } from "./server.ts";

/**
 * Answers one Streamable HTTP request. Stateless: a new server per request, no
 * session, no stream left open. The local repo scanner is never passed here.
 */
export async function handleMcpPost(request: Request, parsedBody: unknown, adapter: PolicyPeekAdapter): Promise<Response> {
  const server = createPolicyPeekMcpServer(adapter);
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  try {
    return await transport.handleRequest(request, { parsedBody });
  } finally {
    await server.close();
  }
}
