import { AsyncLocalStorage } from "node:async_hooks";

export interface QueryResultLike<T = any> {
  rows: T[];
  rowCount: number | null;
}

export interface PoolClientLike {
  query: <T = any>(text: string, params?: unknown[]) => Promise<QueryResultLike<T>>;
  release: () => void;
}

export interface PoolLike {
  query: <T = any>(text: string, params?: unknown[]) => Promise<QueryResultLike<T>>;
  connect: () => Promise<PoolClientLike>;
}

interface RequestContextStore {
  pool: PoolLike;
  env: Record<string, string | undefined>;
}

const requestContextStorage = new AsyncLocalStorage<RequestContextStore>();
let defaultNodePool: PoolLike | null = null;

export function setDefaultPool(poolInstance: PoolLike) {
  defaultNodePool = poolInstance;
}

export function runWithEdgeContext<T>(
  edgePool: PoolLike,
  env: Record<string, string | undefined>,
  fn: () => Promise<T>
): Promise<T> {
  return requestContextStorage.run({ pool: edgePool, env }, fn);
}

export function getEnv(key: string): string | undefined {
  const store = requestContextStorage.getStore();
  if (store && key in store.env && store.env[key] !== undefined) {
    return store.env[key];
  }
  if (typeof process !== "undefined" && process.env) {
    return process.env[key];
  }
  return undefined;
}

function getActivePool(): PoolLike {
  const store = requestContextStorage.getStore();
  if (store?.pool) {
    return store.pool;
  }
  if (defaultNodePool) {
    return defaultNodePool;
  }
  throw new Error("Database pool is not initialized. Check DATABASE_URL.");
}

export const pool: PoolLike = {
  query<T = any>(text: string, params?: unknown[]): Promise<QueryResultLike<T>> {
    return getActivePool().query<T>(text, params);
  },
  connect(): Promise<PoolClientLike> {
    return getActivePool().connect();
  }
};
