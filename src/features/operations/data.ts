import type { Order } from "./types";

export interface OrderDataProvider {
  listOrders(): Promise<Order[]>;
  getOrder(orderId: string): Promise<Order | undefined>;
  getPublicOrder(token: string): Promise<Order | undefined>;
  getConversationOrder(conversationId: string): Promise<Order | undefined>;
}

const baseActivity = (orderNumber: string): Order["activity"] => [
  { id: `${orderNumber}-1`, label: "Proposal created", detail: "Exact terms and item snapshots were prepared.", occurredAt: "8 Dec 2026, 09:12" },
  { id: `${orderNumber}-2`, label: "Proposal submitted", detail: "The counterparty was invited to review terms version 1.", occurredAt: "8 Dec 2026, 09:18" },
];

const makeOrder = (order: Partial<Order> & Pick<Order, "id" | "orderNumber" | "subject">): Order => ({
  id: order.id,
  orderNumber: order.orderNumber,
  subject: order.subject,
  description: order.description ?? "Commercial trade arranged through Trustflow.",
  participants: order.participants ?? [
    { name: "Maya Okafor", role: "BUYER", verified: true },
    { name: "Jordan Lee", role: "SELLER", verified: true },
  ],
  role: order.role ?? "Buyer",
  counterparty: order.counterparty ?? "Jordan Lee",
  currency: "NGN",
  commercialState: order.commercialState ?? "COMMITTED",
  termsVersion: order.termsVersion ?? 1,
  aggregateVersion: order.aggregateVersion ?? 8,
  proposalExpiresAt: order.proposalExpiresAt ?? null,
  lines: order.lines ?? [{ itemId: "ITEM-001", title: order.subject, description: "Snapshot description", quantity: 1, unit: "EA", unitPriceMinor: 480000, catalogueVersion: 2, snapshot: "Exact snapshot retained at proposal" }],
  goodsTotalMinor: order.goodsTotalMinor ?? 480000,
  chargesMinor: order.chargesMinor ?? 0,
  taxesMinor: order.taxesMinor ?? 0,
  amountPayableMinor: order.amountPayableMinor ?? 480000,
  protectedAmountMinor: order.protectedAmountMinor ?? null,
  allocations: order.allocations ?? [],
  acceptance: order.acceptance ?? { accepted: 0, rejected: 0, unresolved: 1 },
  obligations: order.obligations ?? [],
  amendments: order.amendments ?? [],
  returnCases: order.returnCases ?? [],
  refundEntitlementMinor: order.refundEntitlementMinor ?? null,
  refundStatus: order.refundStatus ?? "NONE",
  cancellation: order.cancellation ?? { permitted: false, scope: "ORDER", eligibleQuantity: 0, handedOverQuantity: 0, status: "NONE" },
  risk: order.risk ?? { stage: "RECEIPT", bearer: "BUYER", trigger: "RECIPIENT_RECEIPT", status: "PENDING_CONFIRMATION", confirmedQuantity: 0 },
  inspection: order.inspection ?? { status: "NOT_STARTED", completedAt: null },
  handover: order.handover ?? { status: "NOT_RECORDED", stage: "RECIPIENT_RECEIPT", quantity: 0 },
  nextAction: order.nextAction ?? null,
  attention: order.attention ?? "NONE",
  updatedAt: order.updatedAt ?? "2026-12-08T12:10:00+01:00",
  updated: order.updated ?? "Today",
  activity: order.activity ?? baseActivity(order.orderNumber),
});

/** Development fixtures only. Replace this provider implementation when Order APIs exist. */
export const localOrderDataProvider: OrderDataProvider = {
  async listOrders() { return orders; },
  async getOrder(orderId) { return orders.find((order) => order.id === orderId); },
  async getPublicOrder(token) { const ids: Record<string, string> = { "camera-review": "TF-1021" }; return ids[token] ? orders.find((order) => order.id === ids[token]) : undefined; },
  async getConversationOrder(conversationId) { return orders.find((order) => order.id === conversationId.toUpperCase()); },
};

export const orders: Order[] = [
  makeOrder({
    id: "TF-1021", orderNumber: "TF-2026-1021", subject: "Vintage camera kit",
    description: "35mm body, 50mm lens and leather case.",
    counterparty: "Maya Okafor", role: "Seller",
    commercialState: "COMMITTED", termsVersion: 2, aggregateVersion: 12,
    goodsTotalMinor: 480000, amountPayableMinor: 480000, protectedAmountMinor: 480000,
    allocations: [{ id: "FU-60", quantity: 60, fulfilled: 60, status: "FULFILLED", unitNumbers: [1, 60] }],
    acceptance: { accepted: 0, rejected: 0, unresolved: 60 },
    obligations: [
      { id: "OB-1", description: "Buyer must confirm goods after receipt", responsible: "Maya Okafor", amountMinor: null, due: "Before settlement", status: "PENDING", kind: "CONTRACTUAL" },
      { id: "PAY-1", description: "Goods payment", responsible: "Maya Okafor", amountMinor: 480000, due: "Protected until acceptance", status: "PENDING", kind: "PAYMENT" },
    ],
    handover: { status: "ACKNOWLEDGED", stage: "RECIPIENT_RECEIPT", quantity: 60 },
    inspection: { status: "COMPLETED", completedAt: "7 Dec 2026, 16:25" },
    risk: { stage: "RECEIPT", bearer: "BUYER", trigger: "RECIPIENT_RECEIPT", status: "CONFIRMED", confirmedQuantity: 60 },
    nextAction: "Record goods acceptance", attention: "YOUR_ACTION", updated: "Today",
  }),
  makeOrder({
    id: "TF-1018", orderNumber: "TF-2026-1018", subject: "Industrial water pumps",
    description: "100 units, first allocation of 60 and second allocation of 40.",
    lines: [{ itemId: "ITEM-104", title: "Industrial water pump", description: "New 10-litre-per-minute pump", quantity: 100, unit: "EA", unitPriceMinor: 125000, catalogueVersion: 3, snapshot: "AquaWorks AW-10, exact catalogue version 3" }],
    commercialState: "COMMITTED", goodsTotalMinor: 12500000, amountPayableMinor: 12500000, protectedAmountMinor: 12500000,
    allocations: [
      { id: "FU-60", quantity: 60, fulfilled: 60, status: "FULFILLED", unitNumbers: [1, 60] },
      { id: "FU-40", quantity: 40, fulfilled: 15, status: "IN_PROGRESS", unitNumbers: [61, 100] },
    ],
    acceptance: { accepted: 60, rejected: 0, unresolved: 40 },
    handover: { status: "ACKNOWLEDGED", stage: "RECIPIENT_RECEIPT", quantity: 60 },
    inspection: { status: "COMPLETED", completedAt: "6 Dec 2026, 11:40" },
    cancellation: { permitted: true, scope: "FULFILLMENT_ALLOCATION", eligibleQuantity: 40, handedOverQuantity: 60, status: "NONE" },
    nextAction: "Prepare remaining allocation", attention: "COUNTERPARTY_ACTION", updated: "Yesterday",
  }),
  makeOrder({
    id: "TF-1013", orderNumber: "TF-2026-1013", subject: "Mechanical keyboard",
    description: "Wireless US layout with tactile switches.",
    commercialState: "COMPLETED", goodsTotalMinor: 98000, amountPayableMinor: 98000, protectedAmountMinor: 98000,
    acceptance: { accepted: 1, rejected: 0, unresolved: 0 },
    handover: { status: "ACKNOWLEDGED", stage: "RECIPIENT_RECEIPT", quantity: 1 },
    inspection: { status: "COMPLETED", completedAt: "28 Sep 2026, 14:10" },
    risk: { stage: "RECEIPT", bearer: "BUYER", trigger: "RECIPIENT_RECEIPT", status: "CONFIRMED", confirmedQuantity: 1 },
    nextAction: "Settled", attention: "NONE", updated: "28 Sep",
  }),
  makeOrder({
    id: "TF-1025", orderNumber: "TF-2026-1025", subject: "Draft office furniture package",
    commercialState: "DRAFT", termsVersion: 1, aggregateVersion: 1,
    protectedAmountMinor: null, nextAction: "Complete and propose terms", attention: "YOUR_ACTION",
    proposalExpiresAt: "2026-12-15T12:00:00Z", updated: "Today",
  }),
  makeOrder({
    id: "TF-1024", orderNumber: "TF-2026-1024", subject: "Commercial espresso machine",
    counterparty: "Amina Bello", commercialState: "PROPOSED", termsVersion: 1, aggregateVersion: 3,
    role: "Buyer", proposalExpiresAt: "2026-12-15T12:00:00Z",
    nextAction: "Review proposal", attention: "YOUR_ACTION", updated: "Today",
  }),
  makeOrder({
    id: "TF-1023", orderNumber: "TF-2026-1023", subject: "Second-hand printing press",
    commercialState: "COMMITTED", termsVersion: 2, goodsTotalMinor: 6200000, amountPayableMinor: 6200000,
    amendments: [{ id: "AM-31", status: "PENDING", baseTermsVersion: 1, targetTermsVersion: 2, requestedAt: "7 Dec 2026", reason: "Increase delivery window", changes: [{ field: "Delivery window", before: "10 December", proposed: "18 December" }] }],
    nextAction: "Approve or reject amendment", attention: "YOUR_ACTION", updated: "Yesterday",
  }),
  makeOrder({
    id: "TF-1022", orderNumber: "TF-2026-1022", subject: "Damaged ceramics order",
    commercialState: "COMMITTED", goodsTotalMinor: 375000, amountPayableMinor: 375000,
    acceptance: { accepted: 57, rejected: 3, unresolved: 40 },
    returnCases: [{ id: "RC-12", quantity: 3, reason: "DAMAGED_GOODS", status: "RESOLUTION_PENDING" }],
    refundEntitlementMinor: 375000, refundStatus: "ENTITLEMENT_RECORDED",
    nextAction: "Return resolution pending", attention: "COUNTERPARTY_ACTION", updated: "Today",
  }),
  makeOrder({
    id: "TF-1019", orderNumber: "TF-2026-1019", subject: "Exhibition lighting rig",
    commercialState: "CANCELLED", goodsTotalMinor: 2100000, amountPayableMinor: 2100000,
    cancellation: { permitted: true, scope: "ORDER", eligibleQuantity: 0, handedOverQuantity: 0, status: "APPROVED" },
    nextAction: "Review cancellation consequences", attention: "NONE", updated: "2 Dec",
  }),
];

export function getOrder(id: string) { return orders.find((order) => order.id === id); }
export function getPublicOrder(token: string) { return token === "camera-review" ? getOrder("TF-1021") : undefined; }
export function getConversationOrder(conversationId: string) { return getOrder(conversationId.toUpperCase()); }
export function formatMoney(amountMinor: number) {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(amountMinor);
}
