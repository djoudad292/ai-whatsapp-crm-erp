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
  /** True when ingest already auto-replied (real WhatsApp path). */
  replied?: boolean;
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
  return raw.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Canonical display: known products as "Product B", others single-spaced. */
function displayName(raw: string): string {
  const key = productKey(raw);
  if (DEMO_STOCK[key] !== undefined) {
    return `Product ${key.slice(-1).toUpperCase()}`;
  }
  return raw.trim().replace(/\s+/g, " ");
}

export function demoConversationId(from: string, to: string): string {
  return `wa:${from}:${to}`;
}

export function demoReplyFor(text: string): string {
  // Decimal / negative quantities must not silently become positive ints
  // ("1.5x" ordered 5, "-1x" ordered 1 in live regression testing).
  const decimal = text.match(/(\d+\.\d+)\s*x\s+(product\s*[a-z]+)/i);
  if (decimal) {
    return `Quantity must be a whole number — how many × ${displayName(decimal[2])} would you like?`;
  }
  const negative = text.match(/-\s*\d+\s*x\s+(product\s*[a-z]+)/i);
  if (negative) {
    return `Quantity can't be negative — how many × ${displayName(negative[1])} would you like?`;
  }

  // Quantity must not be preceded by a digit, dot, or minus (guards the
  // decimal/negative cases above at the regex level too). matchAll so
  // multi-item orders ("2x Product A and 1x Product B") handle every item.
  const orders = [...text.matchAll(/(?:^|[^\d.\-])(\d+)\s*x\s+(product\s*[a-z]+)/gi)];
  if (orders.length) {
    const placed: string[] = [];
    const issues: string[] = [];
    for (const order of orders) {
      const qty = Number(order[1]);
      const name = displayName(order[2]);
      const stock = DEMO_STOCK[productKey(order[2])];
      if (qty < 1) {
        issues.push(`quantity for ${name} must be at least 1`);
      } else if (stock === undefined) {
        issues.push(`${name} is not in the catalogue (ask about Product A, B or C)`);
      } else if (qty > stock) {
        issues.push(`only ${stock} × ${name} in stock`);
      } else {
        placed.push(`${qty} × ${name}`);
      }
    }
    if (orders.length === 1) {
      if (placed.length) return `Done! I've placed your order for ${placed[0]}. Anything else?`;
      if (/must be at least 1/.test(issues[0])) return `Quantity must be at least 1 — how many would you like?`;
      if (/not in the catalogue/.test(issues[0])) return `I don't have that product in the catalogue. Ask about Product A, B or C.`;
      return `Sorry — ${issues[0]} right now. Want me to order what's available?`;
    }
    const parts: string[] = [];
    if (placed.length) parts.push(`Placed: ${placed.join(", ")}.`);
    if (issues.length) parts.push(`Note: ${issues.join("; ")}.`);
    parts.push("Anything else?");
    return parts.join(" ");
  }

  const noQty = text.match(/want\s+(product\s*[a-z]+)/i);
  if (noQty) {
    const name = displayName(noQty[1]);
    if (DEMO_STOCK[productKey(noQty[1])] === undefined) {
      return `I don't have ${name} in the catalogue. Ask about Product A, B or C.`;
    }
    return `How many × ${name} would you like?`;
  }

  const stockQ = text.match(/stock (?:for|of)\s+(product\s*[a-z]+)/i);
  if (stockQ) {
    const name = displayName(stockQ[1]);
    const stock = DEMO_STOCK[productKey(stockQ[1])];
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
