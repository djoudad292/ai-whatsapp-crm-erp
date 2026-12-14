import { Controller, Headers, Inject, Post, Query, UnauthorizedException } from "@nestjs/common";
import { DeliveryService, DrainReport } from "./delivery.service";
import { AuthService } from "../auth/auth.service";

/**
 * Retry endpoint for queued outbound messages.
 *
 * Point a Netlify scheduled function (or any cron) at POST
 * /api/delivery/drain?limit=20 with header `x-drain-token: $DELIVERY_DRAIN_TOKEN`.
 * A signed-in dashboard user (Bearer token) may call it too. Unauthenticated
 * calls are rejected — every attempt can cost money.
 */
@Controller("api/delivery")
export class DeliveryController {
  constructor(
    private readonly delivery: DeliveryService,
    @Inject(AuthService) private readonly auth: AuthService,
  ) {}

  @Post("drain")
  async drain(
    @Query("limit") limit?: string,
    @Headers("x-drain-token") drainToken?: string,
    @Headers("authorization") authorization?: string,
  ): Promise<DrainReport> {
    const expected = process.env.DELIVERY_DRAIN_TOKEN;
    const tokenOk = Boolean(expected && drainToken && drainToken === expected);
    let bearerOk = false;
    if (!tokenOk && authorization?.startsWith("Bearer ")) {
      try {
        this.auth.verifyToken(authorization.slice(7));
        bearerOk = true;
      } catch {
        bearerOk = false;
      }
    }
    if (!tokenOk && !bearerOk) {
      throw new UnauthorizedException("drain requires x-drain-token or a signed-in user");
    }
    const max = Math.min(Math.max(Number(limit) || 20, 1), 100);
    return this.delivery.drain(max);
  }
}
