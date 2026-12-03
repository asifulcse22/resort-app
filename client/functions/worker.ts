import { onRequest } from "./api/[[path]]";

interface WorkerEnv {
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
  DATABASE_URL?: string;
  JWT_SECRET?: string;
  GEMINI_API_KEY?: string;
  CLIENT_URL?: string;
}

interface WorkerExecutionContext {
  waitUntil: (promise: Promise<unknown>) => void;
  passThroughOnException?: () => void;
}

export default {
  async fetch(
    request: Request,
    env: WorkerEnv,
    ctx: WorkerExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/")) {
      return onRequest({
        request,
        env,
        waitUntil: (promise: Promise<unknown>) => ctx.waitUntil(promise),
      });
    }

    return env.ASSETS.fetch(request);
  },
};
