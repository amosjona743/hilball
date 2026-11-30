import { Logger } from "@nestjs/common";
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import { loadConfig } from "@hilball/configuration";
import { MATH_CONFIG_V1, multiplierAtElapsedMs } from "@hilball/game-math";
import { verifyAccessToken } from "@hilball/security";
import {
  BetStatus,
  RoundStatus,
  type RoundSnapshotMessage,
  type WsClientMessage,
  type WsServerMessage,
} from "@hilball/shared-types";
import type { Server } from "ws";
import type WebSocket from "ws";
import { BetsService } from "../bets/bets.service";
import { RoundsService } from "../rounds/rounds.service";
import { WalletService } from "../wallet/wallet.service";
import { RoundEventBus, type RoundBusMessage } from "./round-event-bus";

type AuthedSocket = WebSocket & {
  hilballUserId?: string;
  hilballIsDemo?: boolean;
};

/**
 * Authenticated WebSocket round sync (Phase 8).
 * Connect: `ws://host/rounds/sync?access_token=<JWT>`
 * On connect and on `{type:"restore"}`: sends `round_snapshot` (reconnect restore).
 * Forwards Redis-backed ticks + lifecycle from RoundEventBus.
 */
@WebSocketGateway({ path: "/rounds/sync" })
export class RoundSyncGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(RoundSyncGateway.name);
  private unsubscribe: (() => void) | null = null;

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly bus: RoundEventBus,
    private readonly rounds: RoundsService,
    private readonly bets: BetsService,
    private readonly wallets: WalletService,
  ) {}

  afterInit(): void {
    this.unsubscribe = this.bus.subscribe((message) => {
      this.broadcast(message);
    });
    this.logger.log("Round sync gateway ready on /rounds/sync");
  }

  async handleConnection(client: AuthedSocket, ...args: unknown[]): Promise<void> {
    const req = args[0] as { url?: string; headers?: { cookie?: string } } | undefined;
    const token = extractToken(req?.url, req?.headers?.cookie);
    if (!token) {
      this.send(client, {
        type: "error",
        error: "unauthorized",
        message: "Missing access token — connect with ?access_token=<JWT>",
      });
      client.close();
      return;
    }

    const { jwtAccessSecret } = loadConfig();
    const payload = verifyAccessToken(token, jwtAccessSecret);
    if (!payload) {
      this.send(client, {
        type: "error",
        error: "unauthorized",
        message: "Invalid or expired access token",
      });
      client.close();
      return;
    }

    client.hilballUserId = payload.sub;
    client.hilballIsDemo = payload.isDemoAccount;

    client.on("message", (data) => {
      void this.handleClientMessage(client, data);
    });

    this.send(client, {
      type: "hello",
      userId: payload.sub,
      isDemoAccount: payload.isDemoAccount,
      serverTime: new Date().toISOString(),
    });

    try {
      const snapshot = await this.buildSnapshot(payload.sub);
      this.send(client, snapshot);
    } catch (err) {
      this.logger.warn(`Snapshot failed: ${err instanceof Error ? err.message : err}`);
      this.send(client, {
        type: "error",
        error: "snapshot_failed",
        message: "Could not restore round snapshot",
      });
    }
  }

  handleDisconnect(_client: AuthedSocket): void {
    // per-socket state lives on the socket object
  }

  async buildSnapshot(userId: string): Promise<RoundSnapshotMessage> {
    const round = await this.rounds.getCurrent();
    let multiplierBp: number | null = null;
    let elapsedMs: number | null = null;
    if (round?.status === RoundStatus.RUNNING && round.startedAt) {
      elapsedMs = Math.max(0, Date.now() - new Date(round.startedAt).getTime());
      multiplierBp = multiplierAtElapsedMs(elapsedMs, MATH_CONFIG_V1);
    }
    const openBets = (await this.bets.listMine(userId, round?.id)).filter(
      (b) => b.status === BetStatus.OPEN,
    );
    let wallet = null;
    try {
      wallet = await this.wallets.getDemoWalletPublic(userId);
    } catch {
      wallet = null;
    }
    return {
      type: "round_snapshot",
      round,
      multiplierBp,
      elapsedMs,
      openBets,
      wallet,
      serverTime: new Date().toISOString(),
      realMoneyEnabled: false,
    };
  }

  private async handleClientMessage(client: AuthedSocket, data: WebSocket.RawData): Promise<void> {
    if (!client.hilballUserId) return;
    const message = parseClientMessage(data);
    if (!message) {
      this.send(client, {
        type: "error",
        error: "bad_message",
        message: "Unrecognized client message",
      });
      return;
    }
    if (message.type === "ping") {
      this.send(client, { type: "pong", serverTime: new Date().toISOString() });
      return;
    }
    if (message.type === "restore") {
      try {
        const snapshot = await this.buildSnapshot(client.hilballUserId);
        this.send(client, snapshot);
      } catch (err) {
        this.send(client, {
          type: "error",
          error: "snapshot_failed",
          message: err instanceof Error ? err.message : "restore failed",
        });
      }
    }
  }

  private broadcast(message: RoundBusMessage): void {
    if (!this.server?.clients) return;
    const payload = JSON.stringify(message as WsServerMessage);
    for (const client of this.server.clients) {
      const authed = client as AuthedSocket;
      if (authed.readyState === authed.OPEN && authed.hilballUserId) {
        authed.send(payload);
      }
    }
  }

  private send(client: AuthedSocket, message: WsServerMessage): void {
    if (client.readyState === client.OPEN) {
      client.send(JSON.stringify(message));
    }
  }
}

function extractToken(url: string | undefined, cookieHeader: string | undefined): string | null {
  if (url) {
    try {
      const parsed = new URL(url, "http://localhost");
      const fromQuery =
        parsed.searchParams.get("access_token") ?? parsed.searchParams.get("token");
      if (fromQuery) return fromQuery;
    } catch {
      // ignore
    }
  }
  if (cookieHeader) {
    const match = cookieHeader.match(/(?:^|;\s*)hilball_access=([^;]+)/);
    if (match?.[1]) return decodeURIComponent(match[1]);
  }
  return null;
}

function parseClientMessage(raw: WebSocket.RawData): WsClientMessage | null {
  const text = typeof raw === "string" ? raw : Buffer.isBuffer(raw) ? raw.toString("utf8") : null;
  if (!text) return null;
  try {
    const value = JSON.parse(text) as unknown;
    if (!value || typeof value !== "object") return null;
    const type = (value as { type?: string }).type;
    if (type === "ping" || type === "restore") return value as WsClientMessage;
    return null;
  } catch {
    return null;
  }
}
