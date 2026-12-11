export interface CfFetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

export interface CfD1PreparedStatement {
  bind(...values: unknown[]): CfD1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
  run(): Promise<{ success: boolean }>;
}

export interface CfD1Database {
  prepare(query: string): CfD1PreparedStatement;
}

export interface CfKVNamespace {
  get(key: string): Promise<string | null>;
  put(
    key: string,
    value: string,
    options?: { expirationTtl?: number }
  ): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface CfR2ObjectBody {
  body: ReadableStream<Uint8Array> | null;
  httpMetadata?: {
    contentType?: string;
    cacheControl?: string;
  };
  arrayBuffer(): Promise<ArrayBuffer>;
}

export interface CfR2Bucket {
  get(key: string): Promise<CfR2ObjectBody | null>;
  put(
    key: string,
    value: ReadableStream<Uint8Array> | ArrayBuffer | Uint8Array | string,
    options?: {
      httpMetadata?: {
        contentType?: string;
        cacheControl?: string;
      };
      customMetadata?: Record<string, string>;
    }
  ): Promise<unknown>;
  delete(key: string): Promise<void>;
}

export interface VzProfileCfEnv {
  /** Dedicated D1 database for public social data (posts, collections, +1, follows, covers). */
  VZPROFILE_DB?: CfD1Database;
  /** KV namespace for edge profile response caching and public REST API rate limiting. */
  VZPROFILE_CACHE?: CfKVNamespace;
  /** R2 bucket for public cover banners and post photo attachments (supports direct URL streaming). */
  VZPROFILE_MEDIA?: CfR2Bucket;
  /** Read-only shared R2 bucket (`vzaccounts-avatars`) for direct edge avatar delivery. */
  AVATARS_R2?: CfR2Bucket;
  /** Read-only Service Binding to myaccount.vz.gay (vzdashboard) for core identity & privacy flags. */
  VZDASHBOARD?: CfFetcher;
  /** Service Binding to accounts.vz.gay (vzaccounts) for zero-latency OIDC token verification. */
  VZACCOUNTS?: CfFetcher;
  /** Server-only shared secret for X-VZ-Internal-Secret RPC calls to VZDASHBOARD. */
  INTERNAL_RPC_SECRET?: string;
  /** Canonical public origin (https://profile.vz.gay). */
  APP_URL?: string;
  /** Optional OIDC userinfo endpoint on accounts.vz.gay for verifying Bearer tokens on writes. */
  VZ_ACCOUNTS_USERINFO_URL?: string;
  /** Public base URL of myaccount.vz.gay for browser-reachable avatar URLs. */
  NEXT_PUBLIC_VZ_MYACCOUNT_URL?: string;
}
