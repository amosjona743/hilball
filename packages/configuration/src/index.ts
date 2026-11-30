/**
 * Shared configuration for HILBALL services.
 * Real-money remains disabled until external approvals are documented.
 */

export interface HilballConfig {
  nodeEnv: "development" | "test" | "production";
  databaseUrl: string;
  redisUrl: string;
  apiPort: number;
  /** Always false until licences / certification / providers. */
  realMoneyEnabled: false;
  demoPlayEnabled: boolean;
  /** HS256 secret for short-lived JWT access tokens. */
  jwtAccessSecret: string;
  /** Refresh session lifetime in days. */
  sessionTtlDays: number;
  /** Public player-web origin for CORS / cookie context. */
  playerWebOrigin: string;
  /** When true, auth cookies use Secure flag. */
  cookieSecure: boolean;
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
    jwtAccessSecret: requireEnv(
      "JWT_ACCESS_SECRET",
      nodeEnv === "production" ? undefined : "dev-only-jwt-access-secret-change-me",
    ),
    sessionTtlDays: Number(env.SESSION_TTL_DAYS ?? 14),
    playerWebOrigin: requireEnv("PLAYER_WEB_ORIGIN", "http://localhost:3000"),
    cookieSecure: (env.COOKIE_SECURE ?? (nodeEnv === "production" ? "true" : "false")) === "true",
  };
}
