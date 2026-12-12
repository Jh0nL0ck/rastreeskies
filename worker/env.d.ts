// Cloudflare Worker runtime secrets configured via `wrangler secret put`
// Secret values are NEVER stored in the repository.
interface Env {
  INVITE_CODE?: string;
}

