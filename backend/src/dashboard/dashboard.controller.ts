import { Body, Controller, Get, HttpException, HttpStatus, Inject, Param, Patch, Post, Query, Req, UnauthorizedException, UseGuards } from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import { AuthService } from "../auth/auth.service";
import { DataSource } from "typeorm";
import { getDataSourceToken } from "@nestjs/typeorm";
import { Order } from "../database/entities/order.entity";
import { Conversation } from "../database/entities/conversation.entity";
import { Message } from "../database/entities/message.entity";
import { Customer } from "../database/entities/customer.entity";
import { Product } from "../database/entities/product.entity";
import { AuditLog } from "../database/entities/audit-log.entity";
import { ApprovalRequest } from "../database/entities/approval-request.entity";
import { demoMessages } from "../webhooks/demo-store";

/**
 * Dashboard API + approval/order actions. Authenticated with the HMAC
 * AuthGuard (frontend login issues the token; reads are capped newest-first).
 *
 * Every endpoint is guarded except `messages`, which additionally allows
 * anonymous read-back of demo threads only: the public /try demo chat has
 * no token, but its conversations are created with `to: "demo"` so their
 * externalId is `wa:<from>:demo` (see webhooks ingest).
 */
@Controller("api")
export class DashboardController {
  constructor(
    @Inject(getDataSourceToken()) private readonly ds: DataSource,
    private readonly auth: AuthService,
  ) {}

  @Get("orders")
  @UseGuards(AuthGuard)
  async orders(@Query("take") take = "25") {
    const rows = await this.ds.getRepository(Order).find({
      order: { createdAt: "DESC" },
      take: Math.min(Number(take) || 25, 100),
      relations: { customer: true },
    });
    return rows.map((o: any) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      total: o.total,
      customer: o.customer ? { id: o.customer.id, name: o.customer.name, phone: o.customer.phone } : null,
      odooId: o.odooId ?? null,
      createdAt: o.createdAt,
    }));
  }

  @Get("conversations")
  @UseGuards(AuthGuard)
  async conversations(@Query("take") take = "25") {
    const convs = await this.ds.getRepository(Conversation).find({
      order: { createdAt: "DESC" },
      take: Math.min(Number(take) || 25, 100),
    });
    const msgRepo = this.ds.getRepository(Message);
    return Promise.all(
      convs.map(async (c: any) => ({
        id: c.id,
        externalId: c.externalId,
        channel: c.channel,
        status: c.status,
        messageCount: await msgRepo.count({ where: { conversationId: c.id } }),
        lastMessage: (
          await msgRepo.find({ where: { conversationId: c.id }, order: { createdAt: "DESC" }, take: 1 })
        )[0] ?? null,
        createdAt: c.createdAt,
      })),
    );
  }

  @Get("conversations/:id/messages")
  async messages(@Param("id") id: string, @Req() req: any) {
    if (!this.ds.isInitialized) {
      // No-DB demo mode: serve the in-memory thread (webhook + reply).
      return demoMessages.get(id) ?? [];
    }
    // A valid Bearer token (dashboard users) may read any thread.
    const header = req?.headers?.["authorization"] as string | undefined;
    let authError: unknown = null;
    let allowed = false;
    if (header?.startsWith("Bearer ")) {
      try {
        this.auth.verifyToken(header.slice(7));
        allowed = true;
      } catch (err) {
        authError = err;
      }
    } else if (header) {
      authError = new UnauthorizedException("Missing bearer token");
    }
    if (!allowed) {
      // Anonymous read-back is demo-only: the conversation must exist and
      // its externalId (`wa:<from>:demo`, from the webhook ingest with
      // `to: "demo"`) must end with ":demo". Missing and non-demo threads
      // both get 401 so existence is not leaked to unauthenticated callers.
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
      const conversation = isUuid
        ? await this.ds.getRepository(Conversation).findOne({ where: { id } })
        : null;
      if (!conversation?.externalId?.endsWith(":demo")) {
        throw authError instanceof UnauthorizedException
          ? authError
          : new UnauthorizedException("Missing bearer token");
      }
    }
    return this.ds.getRepository(Message).find({
      where: { conversationId: id },
      order: { createdAt: "ASC" },
      take: 200,
    });
  }

  @Get("customers")
  @UseGuards(AuthGuard)
  async customers(@Query("take") take = "50") {
    return this.ds.getRepository(Customer).find({
      order: { createdAt: "DESC" },
      take: Math.min(Number(take) || 50, 200),
    });
  }

  @Get("products")
  @UseGuards(AuthGuard)
  async products() {
    return this.ds.getRepository(Product).find({ order: { name: "ASC" } });
  }

  @Get("audit")
  @UseGuards(AuthGuard)
  async audit(@Query("take") take = "50") {
    const rows = await this.ds.getRepository(AuditLog).find({
      order: { createdAt: "DESC" },
      take: Math.min(Number(take) || 50, 200),
    });
    return rows;
  }

  @Get("approvals")
  @UseGuards(AuthGuard)
  async approvals(@Query("status") status?: string) {
    const where: any = {};
    if (status) where.status = status;
    return this.ds.getRepository(ApprovalRequest).find({
      where,
      order: { createdAt: "DESC" },
      take: 100,
    });
  }

  @Post("approvals/:id/approve")
  @UseGuards(AuthGuard)
  async approve(@Param("id") id: string, @Body() body: any = {}) {
    return this.decide(id, "approved", body?.decidedBy ?? "dashboard");
  }

  @Post("approvals/:id/reject")
  @UseGuards(AuthGuard)
  async reject(@Param("id") id: string, @Body() body: any = {}) {
    return this.decide(id, "rejected", body?.decidedBy ?? "dashboard");
  }

  private static ORDER_TRANSITIONS: Record<string, string[]> = {
    pending: ["confirmed", "cancelled"],
    confirmed: ["synced_to_odoo", "cancelled"],
    synced_to_odoo: ["fulfilled"],
    fulfilled: [],
    cancelled: [],
  };

  /** Advance an order through its lifecycle; cancelling restocks items. */
  @Patch("orders/:id/status")
  @UseGuards(AuthGuard)
  async updateOrderStatus(@Param("id") id: string, @Body() body: any = {}) {
    this.assertUuid(id);
    const target = String(body?.status || "").toLowerCase();
    const orderRepo = this.ds.getRepository(Order);
    const order: any = await orderRepo.findOne({ where: { id } });
    if (!order) throw new HttpException({ error: "not_found" }, HttpStatus.NOT_FOUND);
    const allowed = DashboardController.ORDER_TRANSITIONS[order.status] ?? [];
    if (!allowed.includes(target)) {
      throw new HttpException(
        { error: "invalid_transition", from: order.status, to: target, allowed },
        HttpStatus.BAD_REQUEST,
      );
    }
    const previous = order.status;
    await this.ds.transaction(async (manager) => {
      if (target === "cancelled" && (previous === "pending" || previous === "confirmed")) {
        const productRepo = manager.getRepository(Product);
        for (const item of order.items ?? []) {
          const product: any = await productRepo.findOne({ where: { id: item.productId } });
          if (product) {
            product.stockQuantity = Number(product.stockQuantity) + Number(item.quantity);
            await productRepo.save(product);
          }
        }
      }
      order.status = target;
      await manager.getRepository(Order).save(order);
    });
    await this.ds.getRepository(AuditLog).save(
      this.ds.getRepository(AuditLog).create({
        action: "update",
        entity: "order",
        entityId: id,
        actor: body?.decidedBy ?? "dashboard",
        before: { status: previous } as any,
        after: { status: target } as any,
        correlationId: null,
        note: target === "cancelled" ? "cancelled via dashboard (stock restored)" : null,
      } as any),
    );
    return { ...order, status: target };
  }

  private assertUuid(id: string) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      throw new HttpException({ error: "not_found" }, HttpStatus.NOT_FOUND);
    }
  }

  private async decide(id: string, status: "approved" | "rejected", decidedBy: string) {
    this.assertUuid(id);
    const repo = this.ds.getRepository(ApprovalRequest);
    const row: any = await repo.findOne({ where: { id } });
    if (!row) throw new HttpException({ error: "not_found" }, HttpStatus.NOT_FOUND);
    if (row.status !== "pending") {
      throw new HttpException({ error: "already_decided", status: row.status }, HttpStatus.CONFLICT);
    }
    row.status = status;
    row.approvedBy = decidedBy;
    row.approvedAt = new Date();
    await repo.save(row);
    await this.ds.getRepository(AuditLog).save(
      this.ds.getRepository(AuditLog).create({
        action: status === "approved" ? "approve" : "reject",
        entity: "approval_request",
        entityId: id,
        actor: decidedBy,
        before: null,
        after: { status } as any,
        correlationId: null,
        note: null,
      } as any),
    );
    return row;
  }
}
