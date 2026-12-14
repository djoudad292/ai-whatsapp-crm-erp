import { Body, Controller, Get, Param, Post, HttpException, HttpStatus, UseGuards } from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import { Inject } from "@nestjs/common";
import { getDataSourceToken } from "@nestjs/typeorm";
import { DataSource } from "typeorm";

import { OrderWorkflowService } from "./order-workflow.service";
import { WebhookEvent } from "../database/entities/webhook-event.entity";
import { Product } from "../database/entities/product.entity";
import { demoPayloads, demoPushMessage, demoReplyFor, demoConversationId, demoMessages } from "../webhooks/demo-store";

@Controller("api/orders")
export class OrdersController {
  constructor(
    @Inject(OrderWorkflowService) private readonly workflow: OrderWorkflowService,
    @Inject(getDataSourceToken()) private readonly ds: DataSource,
  ) {}

  @Post("demo/run-scenarios")
  async runDemoScenario() {
    const productRepo = this.ds.getRepository(Product);

    const productC = await productRepo.findOne({ where: { sku: "C-001" } });
    if (!productC) {
      throw new HttpException(
        { error: "Product C (C-001) not found in database. Run seed first." },
        HttpStatus.NOT_FOUND,
      );
    }

    const demoPhone = "+213555000001";
    const externalEventId = `demo-${Date.now()}`;

    const webhookRepo = this.ds.getRepository(WebhookEvent);
    const webhookEvent = webhookRepo.create({
      source: "whatsapp",
      externalEventId,
      eventType: "message",
      payload: {
        id: externalEventId,
        timestamp: new Date().toISOString(),
        from: demoPhone,
        to: "business",
        text: `I want 5x Product C`,
        status: "queued",
      },
      status: "received",
    });

    await webhookRepo.save(webhookEvent);

    const result = await this.workflow.processPendingWebhook(webhookEvent.id);

    return {
      scenario: "create order for Product C with quantity 5 -> insufficient inventory path",
      product: {
        name: productC.name,
        sku: productC.sku,
        stockQuantity: productC.stockQuantity,
      },
      request: { phone: demoPhone, text: "I want 5x Product C" },
      result,
    };
  }

  @Post("webhooks/:id/process")
  async processWebhook(@Param("id") id: string) {
    if (!this.ds.isInitialized) {
      // No-DB demo mode: deterministic reply from the in-memory payload.
      const payload = demoPayloads.get(id);
      if (!payload) {
        throw new HttpException(
          { error: "demo_payload_not_found", id },
          HttpStatus.NOT_FOUND,
        );
      }
      // Ingest already auto-replied for Meta-originated messages.
      if (payload.replied) {
        const thread = demoMessages.get(demoConversationId(payload.from, payload.to)) ?? [];
        const lastOutbound = [...thread].reverse().find((m) => m.direction === "outbound");
        return { ok: true, demo: true, reply: lastOutbound?.body ?? demoReplyFor(payload.text) };
      }
      const reply = demoReplyFor(payload.text);
      demoPushMessage(demoConversationId(payload.from, payload.to), {
        direction: "outbound",
        body: reply,
        createdAt: new Date().toISOString(),
      });
      return { ok: true, demo: true, reply };
    }
    const result = await this.workflow.processPendingWebhook(id);
    return result;
  }

  @Get("webhooks/pending")
  @UseGuards(AuthGuard)
  async listPendingWebhooks() {
    const repo = this.ds.getRepository(WebhookEvent);
    const events = await repo.find({
      where: { status: "received" },
      order: { receivedAt: "ASC" },
      take: 50,
    });
    return { pending: events.length, events };
  }
}