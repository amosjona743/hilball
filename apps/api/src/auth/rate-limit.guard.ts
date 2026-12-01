import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from "@nestjs/common";
import type { Request } from "express";

interface Bucket {
  count: number;
  resetAt: number;
}

/**
 * Simple in-memory fixed-window rate limiter for auth endpoints.
 * Sufficient for single-process Phase 2; swap for Redis later if needed.
 */
@Injectable()
export class AuthRateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, Bucket>();
  /** Defaults for Nest DI (no constructor params — primitives break inject metadata). */
  private limit = 20;
  private windowMs = 60_000;

  /** Test helper to tighten windows without Nest mistaking numbers for providers. */
  withLimits(limit: number, windowMs: number): this {
    this.limit = limit;
    this.windowMs = windowMs;
    return this;
  }

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const ip = req.ip ?? req.socket.remoteAddress ?? "unknown";
    const route = req.route?.path ?? req.path;
    const key = `${ip}:${req.method}:${route}`;
    const now = Date.now();
    const existing = this.buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      this.buckets.set(key, { count: 1, resetAt: now + this.windowMs });
      return true;
    }

    existing.count += 1;
    if (existing.count > this.limit) {
      throw new HttpException(
        { statusCode: HttpStatus.TOO_MANY_REQUESTS, message: "Too many auth attempts. Try again later." },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return true;
  }
}
