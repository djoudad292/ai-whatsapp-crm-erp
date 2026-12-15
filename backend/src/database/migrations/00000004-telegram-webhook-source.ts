import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Adds 'telegram' to webhook_events_source_enum.
 *
 * The Telegram ingest path stores source="telegram" rows, but databases
 * created from the initial schema only know 'odoo' | 'whatsapp' — every
 * Telegram webhook then failed with invalid enum input (HTTP 500).
 */
export class TelegramWebhookSource1700000000004 implements MigrationInterface {
  name = "TelegramWebhookSource1700000000004";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TYPE "webhook_events_source_enum" ADD VALUE IF NOT EXISTS 'telegram'`);
    await queryRunner.query(`ALTER TYPE "conversations_channel_enum" ADD VALUE IF NOT EXISTS 'telegram'`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Postgres cannot remove enum values; left as a no-op (value stays unused).
  }
}
