"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from "@/shared/components/ui";
import { formatMoney, orders } from "../data";
import type { Order } from "../types";
import { Status } from "./Status";

export function OrderList({
  title = "Orders",
  description = "Your commercial agreements and operational obligations.",
}: { title?: string; description?: string }) {
  const [view, setView] = useState("All");
  const [role, setRole] = useState("All roles");
  const [query, setQuery] = useState("");
  const visible = useMemo(() => orders.filter((order) => {
    const needle = query.trim().toLowerCase();
    const viewMatch =
      view === "All" ||
      (view === "Needs action" && order.attention === "YOUR_ACTION") ||
      (view === "Drafts" && order.commercialState === "DRAFT") ||
      (view === "Active" && ["PROPOSED", "ACCEPTED", "COMMITTED"].includes(order.commercialState)) ||
      (view === "Completed" && order.commercialState === "COMPLETED") ||
      (view === "Cancelled" && order.commercialState === "CANCELLED");
    const roleMatch = role === "All roles" || order.role === role;
    const queryMatch = !needle || `${order.orderNumber} ${order.subject} ${order.counterparty}`.toLowerCase().includes(needle);
    return viewMatch && roleMatch && queryMatch;
  }), [view, role, query]);

  return (
    <>
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">Commercial workspace</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{description}</p>
        </div>
        <Button asChild><Link href="/transactions/create/participants">Create order</Link></Button>
      </header>
      <div className="mb-5 flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label className="sr-only" htmlFor="order-search">Search orders</label>
          <Input id="order-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search order, item or counterparty" />
        </div>
        <select aria-label="Filter order view" value={view} onChange={(event) => setView(event.target.value)} className="h-11 rounded-lg border border-input bg-background px-3 text-sm">
          {["All", "Needs action", "Drafts", "Active", "Completed", "Cancelled"].map((entry) => <option key={entry}>{entry}</option>)}
        </select>
        <select aria-label="Filter role" value={role} onChange={(event) => setRole(event.target.value)} className="h-11 rounded-lg border border-input bg-background px-3 text-sm">
          {["All roles", "Buyer", "Seller"].map((entry) => <option key={entry}>{entry}</option>)}
        </select>
      </div>
      <p className="mb-3 text-xs font-medium text-muted-foreground">Development demonstration data</p>
      <div className="overflow-hidden rounded-xl border border-border bg-background">
        {visible.length ? <ul className="divide-y divide-border">{visible.map((order) => (
          <li key={order.id}>
            <Link href={`/orders/${order.id}`} className="group grid gap-4 p-5 transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:grid-cols-[minmax(0,1fr)_12rem_10rem] sm:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold">{order.subject}</p>
                  {order.attention === "YOUR_ACTION" ? <span className="rounded-full bg-warning/10 px-2 py-1 text-xs font-semibold text-amber-800">Your action</span> : null}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{order.orderNumber} · {order.role} · {order.counterparty}</p>
              </div>
              <div>
                <Status status={order.commercialState} />
                <p className="mt-2 text-sm text-muted-foreground">{order.nextAction ?? "No action required"}</p>
              </div>
              <div className="flex items-center justify-between gap-3 sm:text-right">
                <div className="sm:ml-auto">
                  <p className="font-semibold">{formatMoney(order.amountPayableMinor)}</p>
                  <p className="mt-1 text-xs text-muted-foreground">Updated {order.updated}</p>
                </div>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          </li>
        ))}</ul> : (
          <div className="px-5 py-12 text-center">
            <p className="font-semibold">No orders match this view</p>
            <p className="mt-2 text-sm text-muted-foreground">Try another filter or clear your search.</p>
            <Button type="button" variant="outline" className="mt-5" onClick={() => { setView("All"); setRole("All roles"); setQuery(""); }}>Clear view</Button>
          </div>
        )}
      </div>
    </>
  );
}

const tabs = ["Overview", "Agreement", "Fulfilment", "Delivery & acceptance", "Financial", "Changes & history"] as const;

export function OrderDetail({ order }: { order: Order }) {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Overview");
  const allocated = order.allocations.reduce((sum, entry) => sum + entry.quantity, 0);
  const fulfilled = order.allocations.reduce((sum, entry) => sum + entry.fulfilled, 0);
  const totalQuantity = order.lines.reduce((sum, line) => sum + line.quantity, 0);

  return (
    <>
      <Link href="/orders" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"><ArrowLeft className="size-4" />Orders</Link>
      <header className="mb-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-muted-foreground">{order.orderNumber} · Terms v{order.termsVersion}</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">{order.subject}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{order.role} order with {order.counterparty}</p>
          </div>
          <Status status={order.commercialState} />
        </div>
      </header>
      {order.nextAction ? (
        <section className="mb-6 rounded-xl border border-primary/15 bg-primary/[0.035] p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">{order.attention === "YOUR_ACTION" ? "Your action" : "Current responsibility"}</p>
              <h2 className="mt-1 text-lg font-bold">{order.nextAction}</h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">This is a development state. No backend transaction or payment action has occurred.</p>
            </div>
            {order.attention === "YOUR_ACTION" ? <Button type="button" onClick={() => setTab(order.commercialState === "PROPOSED" ? "Agreement" : "Delivery & acceptance")}>Review</Button> : null}
          </div>
        </section>
      ) : null}
      <nav className="mb-6 flex gap-1 overflow-x-auto border-b border-border" aria-label="Order sections">
        {tabs.map((entry) => <button key={entry} type="button" aria-current={tab === entry ? "page" : undefined} onClick={() => setTab(entry)} className={tab === entry ? "shrink-0 border-b-2 border-primary px-3 py-3 text-sm font-semibold text-primary" : "shrink-0 border-b-2 border-transparent px-3 py-3 text-sm font-semibold text-muted-foreground hover:text-foreground"}>{entry}</button>)}
      </nav>
      {tab === "Overview" ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
          <div className="grid gap-6">
            <Card><CardHeader><CardTitle>What was agreed</CardTitle></CardHeader><CardContent className="grid gap-5">
              {order.lines.map((line) => <div key={line.itemId} className="grid gap-2 border-b border-border pb-5 last:border-0 last:pb-0 sm:grid-cols-[1fr_8rem_9rem] sm:items-end">
                <div><p className="font-semibold">{line.title}</p><p className="mt-1 text-sm text-muted-foreground">{line.description}</p></div>
                <p className="text-sm"><span className="block text-xs text-muted-foreground">Quantity</span><strong>{line.quantity} {line.unit}</strong></p>
                <p className="text-sm sm:text-right"><span className="block text-xs text-muted-foreground">Unit price</span><strong>{formatMoney(line.unitPriceMinor)}</strong></p>
              </div>)}
            </CardContent></Card>
            <Card><CardHeader><CardTitle>Execution progress</CardTitle></CardHeader><CardContent>
              <div className="mb-4 grid grid-cols-3 gap-3 text-sm">
                <div><p className="text-xs text-muted-foreground">Agreed</p><p className="mt-1 font-bold">{totalQuantity}</p></div>
                <div><p className="text-xs text-muted-foreground">Allocated</p><p className="mt-1 font-bold">{allocated}</p></div>
                <div><p className="text-xs text-muted-foreground">Fulfilled</p><p className="mt-1 font-bold">{fulfilled}</p></div>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-border"><div className="h-full rounded-full bg-primary" style={{ width: `${totalQuantity ? Math.min(100, fulfilled / totalQuantity * 100) : 0}%` }} /></div>
              <p className="mt-3 text-sm text-muted-foreground">{totalQuantity - fulfilled} units remain outstanding.</p>
            </CardContent></Card>
          </div>
          <div className="grid content-start gap-4">
            <Card><CardHeader><CardTitle>Participants</CardTitle></CardHeader><CardContent className="grid gap-3 text-sm">{order.participants.map((participant) => <div key={participant.role} className="flex justify-between gap-3"><span className="text-muted-foreground">{participant.role.charAt(0) + participant.role.slice(1).toLowerCase()}</span><strong>{participant.name}</strong></div>)}</CardContent></Card>
            <Card><CardHeader><CardTitle>Commercial value</CardTitle></CardHeader><CardContent className="grid gap-3 text-sm">
              <div className="flex justify-between gap-3"><span className="text-muted-foreground">Goods total</span><strong>{formatMoney(order.goodsTotalMinor)}</strong></div>
              <div className="flex justify-between gap-3"><span className="text-muted-foreground">Charges</span><strong>{formatMoney(order.chargesMinor)}</strong></div>
              <div className="flex justify-between gap-3"><span className="text-muted-foreground">Taxes</span><strong>{formatMoney(order.taxesMinor)}</strong></div>
              <div className="flex justify-between gap-3 border-t border-border pt-3"><span className="font-semibold">Amount payable</span><strong>{formatMoney(order.amountPayableMinor)}</strong></div>
            </CardContent></Card>
          </div>
        </div>
      ) : tab === "Agreement" ? <AgreementPanel order={order} />
      : tab === "Fulfilment" ? <FulfilmentPanel order={order} />
      : tab === "Delivery & acceptance" ? <DeliveryPanel order={order} />
      : tab === "Financial" ? <FinancialPanel order={order} />
      : <HistoryPanel order={order} />}
    </>
  );
}

function AgreementPanel({ order }: { order: Order }) {
  const [notice, setNotice] = useState("");
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
      <Card>
        <CardHeader><CardTitle>Effective agreement · Terms version {order.termsVersion}</CardTitle></CardHeader>
        <CardContent className="grid gap-5 text-sm">
          <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
            <div><p className="font-semibold">Commercial state</p><p className="mt-1 text-muted-foreground">Acceptance and commitment are separate commercial facts.</p></div>
            <Status status={order.commercialState} />
          </div>
          {order.lines.map((line) => (
            <div key={line.itemId}>
              <p className="font-semibold">{line.title}</p>
              <p className="mt-1 text-muted-foreground">{line.snapshot}</p>
              <p className="mt-2 text-xs text-muted-foreground">Catalogue lineage: {line.catalogueVersion ? `version ${line.catalogueVersion}` : "Private trade; no Catalogue lineage"} · Immutable at this terms version</p>
            </div>
          ))}
          {order.proposalExpiresAt ? <p className="rounded-lg bg-surface p-3 text-muted-foreground">Proposal expiry: {new Date(order.proposalExpiresAt).toLocaleString()}</p> : null}
        </CardContent>
      </Card>
      <div className="grid content-start gap-4">
        {order.amendments.length ? order.amendments.map((amendment) => (
          <Card key={amendment.id}>
            <CardHeader><CardTitle>Pending amendment</CardTitle></CardHeader>
            <CardContent className="text-sm">
              <p className="font-semibold">{amendment.reason}</p>
              {amendment.changes.map((change) => <div key={change.field} className="mt-4 border-t border-border pt-3"><p className="text-xs text-muted-foreground">{change.field}</p><p className="mt-1">{change.before} → <strong>{change.proposed}</strong></p></div>)}
              {amendment.status === "PENDING" ? <div className="mt-5 flex gap-2"><Button type="button" className="flex-1" onClick={() => setNotice("Amendment approval is demonstrated locally; no backend state has changed.")}>Approve</Button><Button type="button" variant="outline" onClick={() => setNotice("Amendment rejection is demonstrated locally; no backend state has changed.")}>Reject</Button></div> : null}
            </CardContent>
          </Card>
        )) : <Card><CardContent className="pt-6"><p className="font-semibold">No pending amendments</p><p className="mt-1 text-sm text-muted-foreground">Committed terms remain unchanged until an approved amendment creates a later terms version.</p></CardContent></Card>}
      </div>
      {notice ? <p role="status" className="lg:col-span-2 rounded-lg bg-surface p-3 text-sm text-muted-foreground">{notice}</p> : null}
    </div>
  );
}

function FulfilmentPanel({ order }: { order: Order }) {
  const item = order.lines[0];
  const allocated = order.allocations.reduce((sum, entry) => sum + entry.quantity, 0);
  const fulfilled = order.allocations.reduce((sum, entry) => sum + entry.fulfilled, 0);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
      <Card>
        <CardHeader><CardTitle>Partial fulfilment</CardTitle></CardHeader>
        <CardContent>
          <div className="mb-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[["Agreed", item?.quantity ?? 0], ["Allocated", allocated], ["Fulfilled", fulfilled], ["Outstanding", Math.max(0, (item?.quantity ?? 0) - fulfilled)]].map(([label, value]) => <div key={String(label)} className="border-l border-border pl-3"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-xl font-bold">{value}</p></div>)}
          </div>
          {order.allocations.length ? <ul className="divide-y divide-border border-t border-border">{order.allocations.map((allocation) => (
            <li key={allocation.id} className="py-4">
              <div className="flex flex-wrap justify-between gap-3"><div><p className="font-semibold">Fulfilment unit {allocation.id}</p><p className="mt-1 text-sm text-muted-foreground">Units {allocation.unitNumbers[0]}–{allocation.unitNumbers[1]}</p></div><p className="text-sm font-semibold">{allocation.fulfilled} / {allocation.quantity} fulfilled</p></div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-border"><div className="h-full bg-primary" style={{ width: `${allocation.quantity ? allocation.fulfilled / allocation.quantity * 100 : 0}%` }} /></div>
            </li>
          ))}</ul> : <p className="text-sm text-muted-foreground">No fulfilment allocations are recorded for this development order.</p>}
        </CardContent>
      </Card>
      <Card><CardHeader><CardTitle>Logistics</CardTitle></CardHeader><CardContent className="grid gap-3 text-sm"><div className="flex justify-between gap-3"><span className="text-muted-foreground">Arranger</span><strong>Seller</strong></div><div className="flex justify-between gap-3"><span className="text-muted-foreground">Shipment</span><strong>Not recorded</strong></div><p className="border-t border-border pt-3 text-muted-foreground">Shipment movement is external to Order and does not prove handover or delivery.</p></CardContent></Card>
    </div>
  );
}

function DeliveryPanel({ order }: { order: Order }) {
  const [notice, setNotice] = useState("");
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
      <Card>
        <CardHeader><CardTitle>Handover and inspection</CardTitle></CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            {[["Delivered", "Shipment fact not demonstrated"], ["Handed over", order.handover.status === "ACKNOWLEDGED" ? `${order.handover.quantity} units acknowledged` : "Not recorded"], ["Inspected", order.inspection.status === "COMPLETED" ? "Inspection completed" : "Not completed"]].map(([label, value]) => <div key={label} className="rounded-lg border border-border p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p><p className="mt-2 text-sm font-semibold">{value}</p></div>)}
          </div>
          {notice ? <p role="status" className="mt-4 rounded-lg bg-surface p-3 text-sm text-muted-foreground">{notice}</p> : null}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Goods acceptance</CardTitle></CardHeader>
        <CardContent className="text-sm">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div><p className="text-lg font-bold">{order.acceptance.accepted}</p><p className="text-xs text-muted-foreground">Accepted</p></div>
            <div><p className="text-lg font-bold">{order.acceptance.rejected}</p><p className="text-xs text-muted-foreground">Rejected</p></div>
            <div><p className="text-lg font-bold">{order.acceptance.unresolved}</p><p className="text-xs text-muted-foreground">Unresolved</p></div>
          </div>
          {order.acceptance.unresolved > 0 ? <Button type="button" className="mt-5 w-full" onClick={() => setNotice("The goods acceptance action is available in the demo but requires a connected Order API to submit a disposition.")}>Record disposition</Button> : null}
          <p className="mt-3 text-xs leading-5 text-muted-foreground">Only explicitly accepted quantities are accepted.</p>
        </CardContent>
      </Card>
    </div>
  );
}

function FinancialPanel({ order }: { order: Order }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
      <Card><CardHeader><CardTitle>Obligations</CardTitle></CardHeader><CardContent>
        {order.obligations.length ? <ul className="divide-y divide-border">{order.obligations.map((obligation) => <li key={obligation.id} className="py-4"><div className="flex flex-wrap justify-between gap-3"><div><p className="font-semibold">{obligation.description}</p><p className="mt-1 text-sm text-muted-foreground">{obligation.responsible} · {obligation.due}</p></div><div className="text-right"><p className="text-sm font-semibold">{obligation.amountMinor === null ? obligation.kind : formatMoney(obligation.amountMinor)}</p><p className="mt-1 text-xs text-muted-foreground">{obligation.status}</p></div></div></li>)}</ul> : <p className="text-sm text-muted-foreground">No obligation record is shown for this development state.</p>}
      </CardContent></Card>
      <Card><CardHeader><CardTitle>Refund resolution</CardTitle></CardHeader><CardContent className="text-sm">
        {order.refundStatus === "NONE" ? <p className="text-muted-foreground">No refund entitlement is recorded.</p> : <>
          <p className="text-xs text-muted-foreground">Refund entitlement</p><p className="mt-1 text-lg font-bold">{formatMoney(order.refundEntitlementMinor ?? 0)}</p>
          <p className="mt-4 border-t border-border pt-4 text-muted-foreground">Entitlement: {order.refundStatus.replaceAll("_", " ").toLowerCase()}<br />Escrow owns payment execution. Order records the contractual commitment only.</p>
        </>}
      </CardContent></Card>
    </div>
  );
}

function HistoryPanel({ order }: { order: Order }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
      <Card><CardHeader><CardTitle>Activity</CardTitle></CardHeader><CardContent>
        {order.activity.length ? <ol className="border-l border-border pl-5">{order.activity.map((event) => <li key={event.id} className="relative pb-6 last:pb-0"><span className="absolute -left-[25px] mt-1 size-2 rounded-full border-2 border-background bg-primary ring-1 ring-primary" /><p className="font-semibold">{event.label}</p><p className="mt-1 text-sm text-muted-foreground">{event.detail}</p><p className="mt-1 text-xs text-muted-foreground">{event.occurredAt}</p></li>)}</ol> : <p className="text-sm text-muted-foreground">No activity events are recorded.</p>}
      </CardContent></Card>
      <div className="grid content-start gap-4">
        <Card><CardHeader><CardTitle>Risk and responsibility</CardTitle></CardHeader><CardContent className="grid gap-3 text-sm"><div className="flex justify-between gap-3"><span className="text-muted-foreground">Risk bearer</span><strong>{order.risk.bearer}</strong></div><div className="flex justify-between gap-3"><span className="text-muted-foreground">Trigger</span><strong>{order.risk.trigger}</strong></div><div className="flex justify-between gap-3"><span className="text-muted-foreground">Evaluation</span><strong>{order.risk.status.replaceAll("_", " ")}</strong></div><p className="border-t border-border pt-3 text-muted-foreground">Policy lineage is preserved by the terms version. A score is not a contract.</p></CardContent></Card>
        {order.cancellation.status !== "NONE" ? <Card><CardHeader><CardTitle>Cancellation</CardTitle></CardHeader><CardContent className="text-sm"><p className="font-semibold">{order.cancellation.status}</p><p className="mt-1 text-muted-foreground">Eligible quantity: {order.cancellation.eligibleQuantity}. Handed over: {order.cancellation.handedOverQuantity}.</p></CardContent></Card> : null}
        {order.returnCases.map((entry) => <Card key={entry.id}><CardHeader><CardTitle>Return {entry.id}</CardTitle></CardHeader><CardContent className="text-sm"><p className="font-semibold">{entry.status.replaceAll("_", " ")}</p><p className="mt-1 text-muted-foreground">{entry.quantity} units · {entry.reason}</p></CardContent></Card>)}
      </div>
    </div>
  );
}
