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
  /** Payment rails stay off with real money. */
  paymentsEnabled: false;
  demoPlayEnabled: boolean;
  /** HS256 secret for short-lived JWT access tokens. */
  jwtAccessSecret: string;
  /** Refresh session lifetime in days. */
  sessionTtlDays: number;
  /** Public player-web origin for CORS / cookie context. */
  playerWebOrigin: string;
  /** Admin-web origin for CORS / cookie context. */
  adminWebOrigin: string;
  /** When true, auth cookies use Secure flag. */
  cookieSecure: boolean;
  /** Optional bootstrap SUPER_ADMIN email (dev/staging only). */
  adminBootstrapEmail: string | null;
  /** Optional bootstrap SUPER_ADMIN password (dev/staging only). */
  adminBootstrapPassword: string | null;
}

function requireEnv(env: NodeJS.ProcessEnv, name: string, fallback?: string): string {
  const value = env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): HilballConfig {
  const nodeEnv = (env.NODE_ENV ?? "development") as HilballConfig["nodeEnv"];
  return {
    nodeEnv,
    databaseUrl: requireEnv(
      env,
      "DATABASE_URL",
      "postgresql://hilball:hilball@localhost:5432/hilball",
    ),
    redisUrl: requireEnv(env, "REDIS_URL", "redis://localhost:6379"),
    apiPort: Number(env.API_PORT ?? env.PORT ?? 3001),
    realMoneyEnabled: false,
    paymentsEnabled: false,
    demoPlayEnabled: (env.DEMO_PLAY_ENABLED ?? "true") === "true",
    jwtAccessSecret: requireEnv(
      env,
      "JWT_ACCESS_SECRET",
      nodeEnv === "production" ? undefined : "dev-only-jwt-access-secret-change-me",
    ),
    sessionTtlDays: Number(env.SESSION_TTL_DAYS ?? 14),
    playerWebOrigin: requireEnv(env, "PLAYER_WEB_ORIGIN", "http://localhost:3000"),
    adminWebOrigin: requireEnv(env, "ADMIN_WEB_ORIGIN", "http://localhost:3002"),
    cookieSecure: (env.COOKIE_SECURE ?? (nodeEnv === "production" ? "true" : "false")) === "true",
    adminBootstrapEmail: env.ADMIN_BOOTSTRAP_EMAIL?.trim() || null,
    adminBootstrapPassword: env.ADMIN_BOOTSTRAP_PASSWORD || null,
  };
}
