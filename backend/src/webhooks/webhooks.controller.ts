import { Body, Controller, Get, Logger, Post, Query, HttpStatus, HttpException, Inject } from "@nestjs/common";
import { DataSource } from "typeorm";
import { getDataSourceToken } from "@nestjs/typeorm";
import { WebhookEvent } from "../database/entities/webhook-event.entity";
import { OrderWorkflowService } from "../orders/order-workflow.service";
import { Message } from "../database/entities/message.entity";
import { Conversation } from "../database/entities/conversation.entity";
import {
  WhatsAppWebhookPayload,
  WhatsAppMessageStatus,
  validateWhatsAppPayload,
} from "./webhooks.dto";
import { demoPayloads, demoPushMessage, demoConversationId, demoReplyFor, demoMessages } from "./demo-store";
import { WhatsAppClient, whatsappConfigFromEnv } from "../whatsapp/whatsapp.client";

/**
 * Inbound WhatsApp webhook endpoint consumed by the mock gateway UI.
 *
 * POST /webhooks/whatsapp
 *
 * Behaviour:
 *  - Validates the JSON payload (400 on invalid).
 *  - Persists a WebhookEvent row, idempotent by `payload.id` (unique on
 *    source + externalEventId). Duplicate deliveries are recorded as
 *    `duplicate` and never re-processed.
 *  - Persists a Message row (inbound) and upserts the Conversation thread,
 *    wiring the Message entity into the webhook pipeline.
 *  - Returns 200 with the persisted ids.
 */
/**
 * Normalize a real Meta WhatsApp Cloud API webhook payload
 * (entry[].changes[].value.messages[]) into the internal payload shape
 * the validator/workflow already understand. Returns null when the body
 * is already internal-shaped (the /try demo frontend), and the string
 * "STATUS" for delivery-status webhooks (ack-only, nothing to ingest).
 */
function normalizeMetaPayload(body: unknown): Record<string, unknown> | "STATUS" | null {
  if (!body || typeof body !== "object") return null;
  const entries = (body as any).entry;
  if (!Array.isArray(entries)) return null;
  for (const entry of entries) {
    const changes = entry?.changes;
    if (!Array.isArray(changes)) continue;
    for (const change of changes) {
      const value = change?.value;
      if (!value) continue;
      if (Array.isArray(value.statuses) && value.statuses.length) return "STATUS";
      const messages = value.messages;
      if (!Array.isArray(messages)) continue;
      for (const msg of messages) {
        if (msg?.type === "text" && typeof msg?.text?.body === "string") {
          const tsSec = Number(msg.timestamp);
          return {
            id: String(msg.id ?? `meta-${Date.now()}`),
            timestamp: Number.isFinite(tsSec) ? new Date(tsSec * 1000).toISOString() : new Date().toISOString(),
            from: String(msg.from ?? "whatsapp-user"),
            to: String(value.metadata?.phone_number_id ?? "whatsapp"),
            text: msg.text.body,
            status: "delivered",
          };
        }
      }
    }
  }
  return null;
}

@Controller("webhooks")
export class WebhooksController {
  private readonly logger = new Logger(WebhooksController.name);
  constructor(
    @Inject(getDataSourceToken()) private readonly ds: DataSource,
    @Inject(OrderWorkflowService) private readonly workflow?: OrderWorkflowService,
  ) {}

  // Meta webhook verification handshake (GET hub.challenge). The token
  // must match WHATSAPP_VERIFY_TOKEN configured in the Meta app; a dev
  // default keeps local testing possible — set the env var in production.
  @Get("whatsapp")
  verify(@Query() query: Record<string, string>) {
    const expected = process.env.WHATSAPP_VERIFY_TOKEN || "crm-whatsapp-verify";
    if (query["hub.mode"] === "subscribe" && query["hub.verify_token"] === expected) {
      return query["hub.challenge"] ?? "";
    }
    throw new HttpException({ error: "verification_failed" }, HttpStatus.FORBIDDEN);
  }

  @Post("whatsapp")
  async ingest(@Body() body: unknown) {
    const normalized = normalizeMetaPayload(body);
    if (normalized === "STATUS") {
      return { status: "ignored", reason: "delivery_status_webhook" };
    }
    const validation = validateWhatsAppPayload(normalized ?? body);
    if (!validation.valid) {
      throw new HttpException(
        { error: "invalid_payload", errors: validation.errors },
        HttpStatus.BAD_REQUEST,
      );
    }

    const payload = validation.payload;

    // If the database is not reachable (serverless host without provisioned
    // PostgreSQL), acknowledge the webhook with 202 instead of failing with 500.
    // The message is accepted but not persisted until a database is configured.
    if (!this.ds.isInitialized) {
      // No-DB demo mode: keep the payload in memory so the process +
      // messages endpoints can complete the /try flow end to end.
      const conversationId = demoConversationId(payload.from, payload.to);
      demoPayloads.set(payload.id, {
        id: payload.id,
        from: payload.from,
        to: payload.to,
        text: payload.text,
      });
      demoPushMessage(conversationId, {
        direction: "inbound",
        body: payload.text,
        createdAt: new Date().toISOString(),
      });
      // Real WhatsApp path: nobody polls /process for Meta-originated
      // messages, so answer here and send the reply back via the Cloud
      // API when configured. Internal /try demo traffic (to="demo")
      // keeps the explicit frontend-driven process flow untouched.
      if (payload.to !== "demo") {
        const reply = demoReplyFor(payload.text);
        demoPushMessage(conversationId, {
          direction: "outbound",
          body: reply,
          createdAt: new Date().toISOString(),
        });
        const stored = demoPayloads.get(payload.id);
        if (stored) stored.replied = true;
        const cfg = whatsappConfigFromEnv();
        if (cfg) {
          try {
            const sent = await new WhatsAppClient(cfg).sendText(payload.from, reply);
            if (!sent.ok) {
              this.logger.warn(`WhatsApp reply to ${payload.from} failed: ${sent.error ?? "unknown"}`);
            }
          } catch (err) {
            this.logger.warn(`WhatsApp reply send threw: ${(err as Error).message}`);
          }
        }
      }
      return {
        status: "accepted",
        webhookEventId: payload.id,
        conversationId,
        note: "database not configured; webhook acknowledged but not persisted",
      };
    }

    let result;
    try {
      result = await this.ds.transaction(async (manager) => {
      const webhookRepo = manager.getRepository(WebhookEvent);
      const conversationRepo = manager.getRepository(Conversation);
      const messageRepo = manager.getRepository(Message);

      // --- Idempotency: dedup by payload.id (source = whatsapp) ---
      const existing = await webhookRepo.findOne({
        where: { source: "whatsapp", externalEventId: payload.id },
      });
      if (existing) {
        if (existing.status !== "duplicate") {
          existing.status = "duplicate";
          await webhookRepo.save(existing);
        }
        return { deduplicated: true, webhookEventId: existing.id };
      }

      const event = webhookRepo.create({
        source: "whatsapp",
        externalEventId: payload.id,
        eventType: "message",
        payload: payload as unknown as Record<string, unknown>,
        status: "received",
      });

      try {
        await webhookRepo.save(event);
      } catch (err) {
        // Race: a concurrent request inserted the same id first.
        const raced = await webhookRepo.findOne({
          where: { source: "whatsapp", externalEventId: payload.id },
        });
        if (raced) {
          return { deduplicated: true, webhookEventId: raced.id };
        }
        throw err;
      }

      // --- Wire Message entity persistence ---
      const conversationExternalId = `wa:${payload.from}:${payload.to}`;
      let conversation = await conversationRepo.findOne({
        where: { externalId: conversationExternalId },
      });
      if (!conversation) {
        conversation = conversationRepo.create({
          externalId: conversationExternalId,
          channel: "whatsapp",
          status: "open",
          customerId: null,
        });
        await conversationRepo.save(conversation);
      }

      const messageStatus = mapToMessageStatus(payload.status);
      const message = messageRepo.create({
        conversationId: conversation.id,
        direction: "inbound",
        externalId: payload.id,
        status: messageStatus,
        body: payload.text,
        metadata: {
          from: payload.from,
          to: payload.to,
          rawStatus: payload.status,
          timestamp: payload.timestamp,
        },
      });
      await messageRepo.save(message);

      return {
        deduplicated: false,
        webhookEventId: event.id,
        messageId: message.id,
        conversationId: conversation.id,
      };
    });

    // DB mode must answer real Meta traffic itself: nobody polls /process
    // for Meta-originated messages (the /try demo does, hence to!=="demo").
    // Process + reply inline like the Telegram branch; failures are logged,
    // never fail the webhook (Meta retries would only duplicate-check).
    if (!result.deduplicated && payload.to !== "demo" && this.workflow && result.webhookEventId) {
      try {
        await this.workflow.processPendingWebhook(result.webhookEventId);
      } catch (err: any) {
        this.logger.warn(`WhatsApp auto-process failed for ${result.webhookEventId}: ${err.message}`);
      }
    }

    return { status: "ok", ...result };
    } catch (err: any) {
      // Non-fatal: acknowledge the webhook even if persistence fails.
      console.error("Webhook persistence failed:", err.message);
      return {
        status: "accepted",
        note: "database error; webhook acknowledged but not persisted",
      };
    }
  }

  /**
   * Inbound Telegram webhook (Bot API update object).
   *
   * POST /webhooks/telegram
   *
   * Normalizes the Telegram update into the same internal payload shape as
   * WhatsApp ({id, timestamp, from, to, text, status}) so the order workflow
   * consumes it unchanged. Idempotent by `tg:<chatId>:<messageId>`.
   */
  @Post("telegram")
  async ingestTelegram(@Body() body: any) {
    const msg = body?.message ?? body?.edited_message;
    const text: string | undefined =
      typeof msg?.text === "string" ? msg.text : undefined;
    if (!msg || !text || msg?.chat?.id === undefined || msg?.message_id === undefined) {
      throw new HttpException(
        { error: "invalid_payload", message: "expected Telegram message update with text" },
        HttpStatus.BAD_REQUEST,
      );
    }
    const chatId = String(msg.chat.id);
    const sender = msg.from ?? {};
    const senderName = [sender.first_name, sender.last_name].filter(Boolean).join(" ") || `tg-user-${sender.id ?? chatId}`;
    const externalId = `tg:${chatId}:${msg.message_id}`;
    const payload = {
      id: externalId,
      timestamp: new Date((msg.date ?? Date.now() / 1000) * 1000).toISOString(),
      from: `tg:${sender.id ?? chatId}`,
      to: "telegram-bot",
      text,
      status: "delivered",
      senderName,
    };

    const result = await this.ds.transaction(async (manager) => {
      const webhookRepo = manager.getRepository(WebhookEvent);
      const conversationRepo = manager.getRepository(Conversation);
      const messageRepo = manager.getRepository(Message);

      const existing = await webhookRepo.findOne({
        where: { source: "telegram", externalEventId: externalId },
      });
      if (existing) {
        if (existing.status !== "duplicate") {
          existing.status = "duplicate";
          await webhookRepo.save(existing);
        }
        return { deduplicated: true, webhookEventId: existing.id };
      }

      const event = webhookRepo.create({
        source: "telegram",
        externalEventId: externalId,
        eventType: "message",
        payload: payload as unknown as Record<string, unknown>,
        status: "received",
      });
      try {
        await webhookRepo.save(event);
      } catch (err) {
        const raced = await webhookRepo.findOne({
          where: { source: "telegram", externalEventId: externalId },
        });
        if (raced) return { deduplicated: true, webhookEventId: raced.id };
        throw err;
      }

      const conversationExternalId = `tg:${chatId}`;
      let conversation = await conversationRepo.findOne({
        where: { externalId: conversationExternalId },
      });
      if (!conversation) {
        conversation = conversationRepo.create({
          externalId: conversationExternalId,
          channel: "telegram",
          status: "open",
          customerId: null,
        });
        await conversationRepo.save(conversation);
      }

      const message = messageRepo.create({
        conversationId: conversation.id,
        direction: "inbound",
        externalId,
        status: "delivered",
        body: text,
        metadata: { chatId, senderName, timestamp: payload.timestamp },
      });
      await messageRepo.save(message);

      return {
        deduplicated: false,
        webhookEventId: event.id,
        messageId: message.id,
        conversationId: conversation.id,
      };
    });

    // Live channel: process immediately so the customer gets a reply.
    // Never fail the webhook acknowledgement because of workflow errors.
    if (!result.deduplicated && this.workflow) {
      try {
        await this.workflow.processPendingWebhook(result.webhookEventId);
      } catch (e: any) {
        console.warn(`[webhooks] telegram auto-process failed: ${e.message}`);
      }
    }

    return { status: "ok", ...result };
  }
}

function mapToMessageStatus(status: WhatsAppMessageStatus): Message["status"] {
  switch (status) {
    case "delivered":
      return "delivered";
    case "failed":
      return "failed";
    case "queued":
    default:
      return "received";
  }
}