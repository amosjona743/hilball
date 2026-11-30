/**
 * Shared configuration for HILBALL services.
 * Real-money remains disabled until external approvals are documented.
 */

export interface HilballConfig {
  nodeEnv: "development" | "test" | "production";
  databaseUrl: string;
  redisUrl: string;
  apiPort: number;
  /** Always false in Phase 1. */
  realMoneyEnabled: false;
  demoPlayEnabled: boolean;
}

function requireEnv(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): HilballConfig {
  const nodeEnv = (env.NODE_ENV ?? "development") as HilballConfig["nodeEnv"];
  return {
    nodeEnv,
    databaseUrl: requireEnv("DATABASE_URL", "postgresql://hilball:hilball@localhost:5432/hilball"),
    redisUrl: requireEnv("REDIS_URL", "redis://localhost:6379"),
    apiPort: Number(env.API_PORT ?? env.PORT ?? 3001),
    realMoneyEnabled: false,
    demoPlayEnabled: (env.DEMO_PLAY_ENABLED ?? "true") === "true",
  };
}
