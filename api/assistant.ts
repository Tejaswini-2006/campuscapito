import {
  handleAssistantRequest,
  type ProxyRequestLike,
  type ProxyResponseLike,
} from '../src/lib/assistantProxy';

/** Vercel serverless function endpoint (`POST /api/assistant`). */
export default async function handler(
  req: ProxyRequestLike,
  res: ProxyResponseLike
): Promise<void> {
  await handleAssistantRequest(req, res);
}
