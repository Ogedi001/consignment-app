"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
} from "@/shared/components/ui";
import { formatMoney, getOrder, getPublicOrder } from "../data";
import { PageHeading } from "./Pages";

const steps = ["participants", "items", "terms", "fulfilment", "obligations", "review", "complete"];
const copy: Record<string, [string, string]> = {
  participants: ["Participants", "Define the buyer, seller and optional consignor."],
  items: ["Items", "Use a Catalogue snapshot or describe a private trade."],
  terms: ["Commercial terms", "Set quantity, unit price, currency and agreed obligations."],
  fulfilment: ["Fulfilment and logistics", "Define how and by whom the goods will move."],
  obligations: ["Obligations and returns", "Separate contractual duties from payment promises."],
  review: ["Review and propose", "Review the exact terms before submitting the proposal."],
  complete: ["Draft proposal ready", "The draft is ready for review; no backend proposal has been submitted."],
};
export function CreateTransaction({ step }: { step: string }) {
  const index = Math.max(0, steps.indexOf(step));
  const [title, description] = copy[step] ?? copy.participants;
  const previous = index
    ? `/transactions/create/${steps[index - 1]}`
    : "/orders";
  const next =
    index === steps.length - 1
      ? "/orders/TF-1021"
      : `/transactions/create/${steps[index + 1]}`;
  return (
    <div className="mx-auto max-w-2xl">
      <Link
        href={previous}
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" />
        Back
      </Link>
      <p className="text-sm font-semibold text-primary">
        Step {index + 1} of {steps.length}
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
        <div
          className="h-full bg-primary"
          style={{ width: `${((index + 1) / steps.length) * 100}%` }}
        />
      </div>
      <PageHeading title={title} description={description}>
        <Card>
          <CardContent className="pt-6">
            {step === "complete" ? (
              <div>
                <CheckCircle2 className="size-8 text-success" />
                <p className="mt-4 text-sm leading-6 text-muted-foreground">
                  The transaction is ready for the buyer&apos;s next step. You
                  can follow its progress from the order page.
                </p>
              </div>
            ) : step === "review" ? (
              <div className="grid gap-3 text-sm">
                <div className="flex justify-between gap-4"><span className="text-muted-foreground">Buyer</span><strong>Maya Okafor</strong></div>
                <div className="flex justify-between gap-4"><span className="text-muted-foreground">Seller</span><strong>Jordan Lee</strong></div>
                <div className="flex justify-between gap-4"><span className="text-muted-foreground">Item</span><strong>Vintage camera kit</strong></div>
                <div className="flex justify-between gap-4 border-t border-border pt-3"><span className="text-muted-foreground">Goods total</span><strong>₦480,000</strong></div>
                <p className="mt-2 rounded-lg bg-surface p-3 text-muted-foreground">This review proposes exact terms. Acceptance and commitment are separate actions and require the future Order API.</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {step === "participants" ? <>
                  <label className="grid gap-2 text-sm font-semibold">Buyer<Input placeholder="Maya Okafor" /></label>
                  <label className="grid gap-2 text-sm font-semibold">Seller<Input placeholder="Jordan Lee" /></label>
                  <label className="grid gap-2 text-sm font-semibold">Consignor <span className="font-normal text-muted-foreground">(optional)</span><Input placeholder="No consignor" /></label>
                </> : step === "items" ? <>
                  <Link href="/catalogue" className="rounded-lg border border-border p-4 text-sm font-semibold text-primary hover:bg-surface">Choose a Catalogue representation</Link>
                  <label className="grid gap-2 text-sm font-semibold">Private description <Input placeholder="Describe the trade item" /></label>
                  <label className="grid gap-2 text-sm font-semibold">Agreed quantity <Input type="number" min="1" defaultValue="1" /></label>
                </> : step === "terms" ? <>
                  <div className="grid gap-4 sm:grid-cols-2"><label className="grid gap-2 text-sm font-semibold">Currency<select className="h-11 rounded-lg border border-input px-3"><option>NGN</option></select></label><label className="grid gap-2 text-sm font-semibold">Unit price <Input type="number" defaultValue="480000" /></label></div>
                  <p className="text-xs leading-5 text-muted-foreground">Goods total is kept separate from charges, taxes and the eventual payment obligation. Tax treatment is not assumed.</p>
                </> : step === "fulfilment" ? <>
                  <label className="grid gap-2 text-sm font-semibold">Fulfilment allocation <Input type="number" min="1" defaultValue="1" /></label>
                  <label className="grid gap-2 text-sm font-semibold">Arranged by<select className="h-11 rounded-lg border border-input px-3"><option>Seller</option><option>Buyer</option><option>Consignor</option></select></label>
                </> : <>
                  <label className="grid gap-2 text-sm font-semibold">Contractual obligation <Input placeholder="Buyer confirms receipt" /></label>
                  <label className="grid gap-2 text-sm font-semibold">Cancellation arrangement<select className="h-11 rounded-lg border border-input px-3"><option>To be agreed</option><option>Mutual agreement</option></select></label>
                  <label className="grid gap-2 text-sm font-semibold">Return policy<select className="h-11 rounded-lg border border-input px-3"><option>To be agreed</option><option>Limited returns</option><option>Returns not allowed</option></select></label>
                </>}
              </div>
            )}
            <div className="mt-7 flex justify-between gap-3">
              <Button asChild variant="outline">
                <Link href={previous}>Back</Link>
              </Button>
              <Button asChild>
                <Link href={next}>
                  {step === "complete" ? "View order" : "Continue"}
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </PageHeading>
    </div>
  );
}

export function PaymentPage({ orderId }: { orderId: string }) {
  const order = getOrder(orderId);
  return (
    <div className="mx-auto max-w-2xl">
      <Link
        href={`/orders/${encodeURIComponent(orderId)}`}
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" />
        Back to order
      </Link>
      <PageHeading
        title="Pay into TrustFlow Escrow"
        description="Your payment is not complete until your payment provider confirms it."
      >
        {order ? (
          <Card>
            <CardHeader>
              <CardTitle>{order.subject}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Seller</span>
                <span className="font-semibold">{order.counterparty}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Item total</span>
                <span className="font-semibold">
                  {formatMoney(order.amountPayableMinor)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-4">
                <span className="font-semibold">Total entering escrow</span>
                <span className="font-bold">{formatMoney(order.amountPayableMinor)}</span>
              </div>
              <div className="rounded-lg bg-surface p-3 leading-6 text-muted-foreground">
                <ShieldCheck className="mb-2 size-5 text-primary" />
                The seller does not receive these funds immediately. Once
                confirmed, payment stays in escrow until delivery conditions are met.
              </div>
              <Button disabled className="w-full">
                Pay into escrow — provider not connected
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                No payment has been initiated in this development surface.
              </p>
            </CardContent>
          </Card>
        ) : (
          <p>We could not find that order.</p>
        )}
      </PageHeading>
    </div>
  );
}

export function ConfirmDeliveryPage({
  order,
}: {
  order: NonNullable<ReturnType<typeof getOrder>>;
}) {
  const [confirmed, setConfirmed] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  if (submitted) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeading
          title="Confirmation recorded"
          description="Your confirmation is ready to send to the transaction service."
        >
          <Card>
            <CardContent className="pt-6">
              <CheckCircle2 className="size-8 text-success" />
              <h2 className="mt-4 text-xl font-bold">
                Acceptance confirmation for {order.subject}
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                This development flow does not change the protected transaction
                because the transaction service is not connected.
              </p>
              <Button asChild className="mt-6">
                <Link href={`/orders/${encodeURIComponent(order.id)}`}>
                  Return to order
                </Link>
              </Button>
            </CardContent>
          </Card>
        </PageHeading>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-2xl">
      <Link
        href={`/orders/${encodeURIComponent(order.id)}`}
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" />
        Back to order
      </Link>
      <PageHeading
        title="Confirm delivery"
        description="Review the item and confirm only after you have received and checked it."
      >
        <Card>
          <CardHeader>
            <CardTitle>{order.subject}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <dl className="grid gap-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Order</dt>
                <dd className="font-semibold">{order.id}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Protected amount</dt>
                <dd className="font-semibold">{formatMoney(order.amountPayableMinor)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Seller</dt>
                <dd className="font-semibold">{order.counterparty}</dd>
              </div>
            </dl>
            <label className="flex min-h-16 cursor-pointer items-start gap-3 rounded-lg border border-border p-4">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(event) => setConfirmed(event.target.checked)}
                className="mt-0.5 size-4 accent-primary"
              />
              <span className="text-sm leading-6">
                I received the item and confirm that it matches the agreed
                item snapshot.
              </span>
            </label>
            <div className="rounded-lg bg-surface p-4 text-sm leading-6 text-muted-foreground">
              Confirming delivery starts settlement. If something is wrong,
              report an issue before confirming.
            </div>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button asChild variant="outline">
                <Link href={`/disputes/create?order=${encodeURIComponent(order.id)}`}>
                  Report an issue
                </Link>
              </Button>
              <Button
                type="button"
                disabled={!confirmed}
                onClick={() => setSubmitted(true)}
              >
                Confirm delivery
              </Button>
            </div>
          </CardContent>
        </Card>
      </PageHeading>
    </div>
  );
}

export function PublicOrder({ token, order }: { token: string; order: NonNullable<ReturnType<typeof getPublicOrder>> }) {
  return (
    <main className="min-h-dvh bg-surface px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-xl">
        <Link href="/" className="text-lg font-bold text-brand-navy">
          Trustflow
        </Link>
        <section className="mt-8 rounded-xl border border-border bg-background p-5 sm:p-7">
          <p className="text-sm font-semibold text-primary">
            Protected transaction
          </p>
          <h1 className="mt-2 text-2xl font-bold">{order.subject}</h1>
          <p className="mt-2 text-muted-foreground">
            A private transaction shared with you.
          </p>
          <dl className="mt-7 space-y-4 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Seller</dt>
              <dd className="font-semibold">{order.counterparty} · Verified</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Total</dt>
              <dd className="font-semibold">{formatMoney(order.amountPayableMinor)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Protection</dt>
              <dd className="font-semibold">
                Payment protected after confirmation
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Next step</dt>
              <dd className="font-semibold">Review and pay</dd>
            </div>
          </dl>
          <Button asChild className="mt-8 w-full">
            <Link
              href={`/login?redirect=${encodeURIComponent(`/order/${token}`)}`}
            >
              Sign in to continue
            </Link>
          </Button>
          <p className="mt-3 text-center text-xs text-muted-foreground">
            You will return to this transaction after signing in.
          </p>
        </section>
      </div>
    </main>
  );
}
