export type CommercialState =
  | "DRAFT" | "PROPOSED" | "ACCEPTED" | "COMMITTED"
  | "COMPLETED" | "CANCELLED" | "EXPIRED";
export type ParticipantRole = "BUYER" | "SELLER" | "CONSIGNOR";
export type Participant = { name: string; role: ParticipantRole; verified: boolean };
export type OrderLine = {
  itemId: string;
  title: string;
  description: string;
  quantity: number;
  unit: "EA";
  unitPriceMinor: number;
  catalogueVersion: number | null;
  snapshot: string;
};
export type FulfilmentAllocation = {
  id: string;
  quantity: number;
  fulfilled: number;
  status: "PENDING" | "IN_PROGRESS" | "FULFILLED";
  unitNumbers: number[];
};
export type AcceptanceState = { accepted: number; rejected: number; unresolved: number };
export type Amendment = {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "WITHDRAWN" | "EFFECTIVE";
  baseTermsVersion: number;
  targetTermsVersion: number;
  requestedAt: string;
  reason: string;
  changes: { field: string; before: string; proposed: string }[];
};
export type Obligation = {
  id: string;
  description: string;
  responsible: string;
  amountMinor: number | null;
  due: string;
  status: "PENDING" | "SATISFIED" | "BREACHED" | "WAIVED" | "CANCELLED";
  kind: "CONTRACTUAL" | "PAYMENT";
};
export type ReturnCase = {
  id: string;
  quantity: number;
  reason: string;
  status: "REQUESTED" | "EVALUATING" | "APPROVED" | "AWAITING_RETURN" |
    "RETURN_IN_TRANSIT" | "GOODS_RECEIVED" | "INSPECTION_PENDING" |
    "RESOLUTION_PENDING" | "RESOLVED" | "CLOSED";
};
export type ActivityEvent = { id: string; label: string; detail: string; occurredAt: string };
export type Order = {
  id: string;
  orderNumber: string;
  subject: string;
  description: string;
  participants: Participant[];
  role: "Buyer" | "Seller";
  counterparty: string;
  currency: "NGN";
  commercialState: CommercialState;
  termsVersion: number;
  aggregateVersion: number;
  proposalExpiresAt: string | null;
  lines: OrderLine[];
  goodsTotalMinor: number;
  chargesMinor: number;
  taxesMinor: number;
  amountPayableMinor: number;
  protectedAmountMinor: number | null;
  allocations: FulfilmentAllocation[];
  acceptance: AcceptanceState;
  obligations: Obligation[];
  amendments: Amendment[];
  returnCases: ReturnCase[];
  refundEntitlementMinor: number | null;
  refundStatus: "NONE" | "ENTITLEMENT_RECORDED" | "OBLIGATION_CREATED" | "RECONCILING";
  cancellation: {
    permitted: boolean;
    scope: "ORDER" | "ITEM" | "FULFILLMENT_ALLOCATION";
    eligibleQuantity: number;
    handedOverQuantity: number;
    status: "NONE" | "REQUESTED" | "APPROVED" | "REJECTED";
  };
  risk: {
    stage: string;
    bearer: string;
    trigger: string;
    status: "NOT_CONFIGURED" | "PENDING_CONFIRMATION" | "CONFIRMED" | "DISPUTED";
    confirmedQuantity: number;
  };
  inspection: { status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "ABANDONED"; completedAt: string | null };
  handover: { status: "NOT_RECORDED" | "PENDING" | "ACKNOWLEDGED" | "DISPUTED"; stage: "RELEASE" | "CUSTODY_TRANSFER" | "RECIPIENT_RECEIPT"; quantity: number };
  nextAction: string | null;
  attention: "NONE" | "YOUR_ACTION" | "COUNTERPARTY_ACTION" | "BLOCKED";
  updatedAt: string;
  updated: string;
  activity: ActivityEvent[];
};
