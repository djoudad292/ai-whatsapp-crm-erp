/**
 * In-memory demo mode for hosts without a provisioned PostgreSQL
 * (e.g. the Netlify serverless demo). When the DataSource is not
 * initialized, the webhook ingest stores payloads here, the order
 * workflow stub generates a deterministic reply, and the conversation
 * endpoint reads replies back — so the public /try demo works end to
 * end with no database. Production (DB configured) never touches this.
 */

export interface DemoPayload {
  id: string;
  from: string;
  to: string;
  text: string;
}

export interface DemoMessage {
  direction: "inbound" | "outbound";
  body: string;
  createdAt: string;
}

export const demoPayloads = new Map<string, DemoPayload>();
export const demoMessages = new Map<string, DemoMessage[]>();

const DEMO_STOCK: Record<string, number> = {
  "product a": 42,
  "product b": 17,
  "product c": 3,
};

function productKey(raw: string): string {
  return raw.trim().toLowerCase();
}

export function demoConversationId(from: string, to: string): string {
  return `wa:${from}:${to}`;
}

export function demoReplyFor(text: string): string {
  const order = text.match(/(\d+)\s*x\s+(product\s*[a-z]+)/i);
  if (order) {
    const qty = Number(order[1]);
    const name = order[2].trim();
    if (qty < 1) {
      return `Quantity must be at least 1 — how many × ${name} would you like?`;
    }
    const stock = DEMO_STOCK[productKey(name)];
    if (stock === undefined) {
      return `I don't have ${name} in the catalogue. Ask about Product A, B or C.`;
    }
    if (qty > stock) {
      return `Sorry — only ${stock} × ${name} in stock right now. Want me to order what's available?`;
    }
    return `Done! I've placed your order for ${qty} × ${name}. Anything else?`;
  }

  const noQty = text.match(/want\s+(product\s*[a-z]+)/i);
  if (noQty) {
    const name = noQty[1].trim();
    if (DEMO_STOCK[productKey(name)] === undefined) {
      return `I don't have ${name} in the catalogue. Ask about Product A, B or C.`;
    }
    return `How many × ${name} would you like?`;
  }

  const stockQ = text.match(/stock (?:for|of)\s+(product\s*[a-z]+)/i);
  if (stockQ) {
    const name = stockQ[1].trim();
    const stock = DEMO_STOCK[productKey(name)];
    if (stock === undefined) {
      return `I don't have ${name} in the catalogue. Ask about Product A, B or C.`;
    }
    return `${name} — ${stock} units in stock.`;
  }

  if (/refund/i.test(text)) {
    return "I've logged a refund request for you. Could you confirm the purchase date and that the items are still unused? Once I have those details, I'll process the refund (typically 5-7 business days).";
  }

  return "Hi! I can check stock, place an order, or open a ticket — what would you like?";
}

export function demoPushMessage(conversationId: string, msg: DemoMessage): void {
  const list = demoMessages.get(conversationId) ?? [];
  list.push(msg);
  demoMessages.set(conversationId, list);
}
