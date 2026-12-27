import type { BookStore } from "../store/book-store.js";

/** Long enough to write a summary in three languages, short enough to recover from a lost session. */
const CLAIM_MS = 60 * 60 * 1000;

export interface Claim {
  claim: string;
  reservedUntil: string;
  /** The items obtained: the ones held by another agent are left out. */
  items: string[];
}

/** Reserve backlog items. Passing the claim that already holds them renews it. */
export async function claimItems(store: BookStore, items: string[], held?: string): Promise<Claim> {
  const claim = held || crypto.randomUUID();
  const now = Date.now();
  const expiresAt = now + CLAIM_MS;
  return {
    claim,
    reservedUntil: new Date(expiresAt).toISOString(),
    items: await store.claimBacklogItems(items, claim, now, expiresAt),
  };
}

/** Items reserved right now, with the time each reservation ends. */
export async function activeClaims(store: BookStore): Promise<Map<string, string>> {
  const claims = await store.getBacklogClaims(Date.now());
  return new Map(claims.map((c) => [c.item, new Date(c.expiresAt).toISOString()]));
}
