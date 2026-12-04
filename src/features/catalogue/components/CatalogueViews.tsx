"use client";

import {
  Archive,
  ArrowLeft,
  BadgeCheck,
  ChevronRight,
  Clock3,
  History,
  LoaderCircle,
  Pencil,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from "@/shared/components/ui";
import { ApiError } from "@/shared/lib";
import {
  useCatalogueItem,
  useCatalogueItems,
  useCatalogueVersion,
  useCreateNextDraft,
  useDiscardDraft,
  useItemLifecycle,
  usePublicationReadiness,
  usePublishDraft,
  useUnpublishItem,
  useVersionHistory,
} from "../services/catalogue.service";
import { DraftEditor } from "./DraftEditor";
import { CreateCatalogueItemForm } from "./CreateCatalogueItemForm";

const label = (value: string) =>
  value
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
const displayDate = (value?: string | null) => {
  if (!value) return "Date unavailable";
  const date = new Date(
    // The catalogue service currently serializes PostgreSQL timestamps as
    // `YYYY-MM-DD HH:mm:ss[.fraction] +HH:mm:ss`. Convert that shape to ISO
    // 8601 as well as accepting the documented ISO value unchanged.
    value.replace(
      /^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}:\d{2}(?:\.\d+)?)\s+([+-]\d{2}:\d{2})(?::\d{2})?$/,
      "$1T$2$3",
    ),
  );
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString();
};
const displayValue = (value: unknown) => {
  if (value === null || value === undefined || value === "")
    return "Not provided";
  return typeof value === "object" ? JSON.stringify(value) : String(value);
};
function Status({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-muted-foreground">
      {children}
    </span>
  );
}
function RequestState({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm"
    >
      {message}
    </p>
  );
}
const humanError = (error: unknown) =>
  error instanceof ApiError && error.status === 409
    ? "This item was updated elsewhere. Refresh the page and try again."
    : error instanceof ApiError
      ? error.message
      : "Please try again.";

export function CataloguePage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const items = useCatalogueItems();
  const results = useMemo(
    () =>
      (items.data?.items ?? []).filter((item) => {
        const view = item.latest_draft ?? item.current_publication;
        return (
          (!search ||
            `${view?.title ?? ""} ${view?.category?.display_name ?? ""}`
              .toLowerCase()
              .includes(search.toLowerCase())) &&
          (status === "ALL" || item.item_status === status)
        );
      }),
    [items.data, search, status],
  );
  return (
    <>
      <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">Your catalogue</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">
            Items you manage
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Reusable item representations for future trade. Commercial terms
            remain with each order.
          </p>
        </div>
        <Button asChild>
          <Link href="/catalogue/items/create">
            <Plus />
            Add item
          </Link>
        </Button>
      </header>
      <div className="mb-5 flex flex-wrap gap-3">
        <div className="relative min-w-56 flex-1">
          <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
          <Input
            aria-label="Search catalogue"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search items"
            className="pl-9"
          />
        </div>
        <select
          aria-label="Filter item status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="h-11 rounded-lg border border-input bg-background px-3 text-sm"
        >
          <option value="ALL">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="ARCHIVED">Archived</option>
          <option value="UNPUBLISHED">Unpublished</option>
        </select>
      </div>
      {items.isPending ? (
        <p className="text-sm text-muted-foreground">Loading your catalogue…</p>
      ) : items.error ? (
        <RequestState
          message={`Unable to load your catalogue. ${humanError(items.error)}`}
        />
      ) : !items.data?.items.length ? (
        <Card>
          <CardContent className="pt-6">
            <h2 className="font-semibold">No items yet</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Create a private draft when you are ready to describe an item for
              a future trade.
            </p>
            <Button asChild className="mt-4">
              <Link href="/catalogue/items/create">Add item</Link>
            </Button>
          </CardContent>
        </Card>
      ) : !results.length ? (
        <Card>
          <CardContent className="pt-6 text-sm text-muted-foreground">
            No items match these filters.
          </CardContent>
        </Card>
      ) : (
        <ul className="grid gap-3">
          {results.map((item) => {
            const view = item.latest_draft ?? item.current_publication;
            return (
              <li key={item.item_id}>
                <Link
                  href={`/catalogue/items/${item.item_id}`}
                  className="group block rounded-xl border border-border bg-background p-5 transition-all hover:border-primary/30 hover:bg-surface hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-base font-bold tracking-tight text-foreground">
                        {view?.title ?? "Untitled item"}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {view?.category?.display_name ?? "Category unavailable"}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Status>{label(item.item_status)}</Status>
                      <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </div>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <div
                      className={`rounded-lg border p-3.5 ${
                        item.current_publication
                          ? "border-success/20 bg-success/5"
                          : "border-dashed border-border bg-surface/50"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <BadgeCheck
                          className={`size-4 ${
                            item.current_publication
                              ? "text-success"
                              : "text-muted-foreground"
                          }`}
                        />
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Current publication
                        </p>
                      </div>
                      {item.current_publication ? (
                        <>
                          <p className="mt-2 font-semibold">
                            Version {item.current_publication.version_number}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Published {displayDate(item.current_publication.published_at)}
                          </p>
                        </>
                      ) : (
                        <p className="mt-2 text-sm font-medium text-muted-foreground">
                          Not published yet
                        </p>
                      )}
                    </div>
                    <div
                      className={`rounded-lg border p-3.5 ${
                        item.latest_draft
                          ? "border-primary/15 bg-primary/5"
                          : "border-dashed border-border bg-surface/50"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Clock3
                          className={`size-4 ${
                            item.latest_draft
                              ? "text-primary"
                              : "text-muted-foreground"
                          }`}
                        />
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Working draft
                        </p>
                      </div>
                      {item.latest_draft ? (
                        <>
                          <p className="mt-2 font-semibold">
                            Version {item.latest_draft.version_number}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Private changes · not live yet
                          </p>
                        </>
                      ) : (
                        <p className="mt-2 text-sm font-medium text-muted-foreground">
                          No draft in progress
                        </p>
                      )}
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export function CatalogueItemPage({ itemId }: { itemId: string }) {
  const item = useCatalogueItem(itemId);
  // A publication remains the primary representation. A draft is shown as
  // work in progress, never as a replacement for the current publication.
  const primary = item.data?.current_publication ?? item.data?.latest_draft;
  const version = useCatalogueVersion(itemId, primary?.version_id);
  const createDraft = useCreateNextDraft(itemId);
  const archive = useItemLifecycle(itemId, "archive");
  const restore = useItemLifecycle(itemId, "restore");
  const unpublish = useUnpublishItem(itemId);
  const discard = useDiscardDraft(itemId, item.data?.latest_draft?.version_id ?? "");
  const [notice, setNotice] = useState<string>();
  const [confirmation, setConfirmation] = useState<"unpublish" | "discard" | "archive" | null>(null);
  if (item.isPending || (primary && version.isPending))
    return <p className="text-sm text-muted-foreground">Loading item…</p>;
  if (item.error)
    return (
      <RequestState
        message={`Unable to load this item. ${humanError(item.error)}`}
      />
    );
  if (!item.data || !primary)
    return (
      <RequestState message="This item has no readable representation yet." />
    );
  const data = version.data;
  const newDraft = async () => {
    try {
      const result = await createDraft.mutateAsync({
        sourceVersionId: item.data!.current_publication!.version_id,
        aggregateVersion: item.data!.aggregate_version,
      });
      window.location.assign(
        `/catalogue/items/${itemId}/edit?version=${result.draft.version_id}`,
      );
    } catch {
      setNotice(humanError(createDraft.error));
    }
  };
  const doLifecycle = async (action: "archive" | "restore") => {
    try {
      await (action === "archive" ? archive : restore).mutateAsync(
        item.data!.aggregate_version,
      );
      setNotice(
        action === "archive"
          ? "Item archived"
          : "Item restored. It remains unpublished.",
      );
    } catch {
      setNotice(humanError((action === "archive" ? archive : restore).error));
    }
  };
  const confirmAction = async () => {
    if (!confirmation || !item.data) return;
    try {
      if (confirmation === "unpublish") {
        await unpublish.mutateAsync(item.data.aggregate_version);
        setNotice("The publication was withdrawn. Your working draft is available to edit.");
      } else if (confirmation === "discard" && item.data.latest_draft) {
        await discard.mutateAsync(item.data.aggregate_version);
        setNotice("The working draft was discarded. The current publication remains unchanged.");
      } else {
        await doLifecycle("archive");
      }
      setConfirmation(null);
    } catch (error) {
      setNotice(humanError(error));
    }
  };
  const confirmationCopy = confirmation === "unpublish"
    ? { title: "Withdraw this publication?", body: "This removes the current representation from future trade use. It preserves the item, its history, and any existing working draft." }
    : confirmation === "discard"
      ? { title: "Discard this working draft?", body: "The current publication will remain available. This draft cannot be restored." }
      : { title: "Archive this item?", body: "The preserved draft will be frozen and unavailable for future trade use until you restore the item." };
  return (
    <>
      <Link
        href="/catalogue"
        className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" />
        Catalogue
      </Link>
      <header className="mb-7 overflow-hidden rounded-2xl border border-border bg-background shadow-sm">
        <div className="bg-gradient-to-br from-primary/5 via-background to-background p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
                {item.data.current_publication ? (
                  <BadgeCheck className="size-4" />
                ) : (
                  <Clock3 className="size-4" />
                )}
                {item.data.current_publication
                  ? "Current published version"
                  : "Unpublished item"}
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                {primary.title ?? "Untitled item"}
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {primary.category?.display_name ?? "Category unavailable"}
                <span aria-hidden="true"> · </span>
                Version {primary.version_number}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Status>{label(item.data.item_status)}</Status>
              <Status>{label(primary.status)}</Status>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border bg-surface/40 px-6 py-3 text-sm sm:px-8">
          <span className="font-medium">
            {item.data.current_publication
              ? `Published ${displayDate(item.data.current_publication.published_at)}`
              : "No published version yet"}
          </span>
          {item.data.latest_draft && item.data.current_publication ? (
            <span className="inline-flex items-center gap-2 text-primary">
              <Clock3 className="size-4" />
              Draft version {item.data.latest_draft.version_number} is not live
            </span>
          ) : null}
        </div>
      </header>
      {version.error ? (
        <RequestState
          message={`Unable to load this representation. ${humanError(version.error)}`}
        />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:gap-8">
          <div className="grid min-w-0 gap-5">
            <Card>
              <CardHeader className="border-b border-border">
                <CardTitle>Item overview</CardTitle>
                <CardDescription>
                  {data?.selectability === "Selectable"
                    ? "This published representation is available for use in a trade."
                    : "This representation is not currently available for use in a trade."}
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-5 pt-5">
                <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <div className="rounded-lg bg-surface/60 p-3">
                  <dt className="text-xs font-medium text-muted-foreground">
                    Condition
                  </dt>
                  <dd className="mt-1 text-sm font-semibold">
                    {data?.item_condition
                      ? label(data.item_condition)
                      : "Not provided"}
                  </dd>
                </div>
                <div className="rounded-lg bg-surface/60 p-3">
                  <dt className="text-xs font-medium text-muted-foreground">
                    Specifications
                  </dt>
                  <dd className="mt-1 text-sm font-semibold">
                    {data?.attributes.length ?? 0}
                  </dd>
                </div>
                <div className="rounded-lg bg-surface/60 p-3">
                  <dt className="text-xs font-medium text-muted-foreground">
                    Variants
                  </dt>
                  <dd className="mt-1 text-sm font-semibold">
                    {data?.variants.length ?? 0}
                  </dd>
                </div>
                </dl>
                <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Description
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-6">
                  {data?.description ?? "Not provided"}
                </p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="border-b border-border">
                <CardTitle>Specifications</CardTitle>
                <CardDescription>
                  Key details recorded for this representation.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-5">
                {data?.attributes.length ? (
                  <dl className="grid gap-3 text-sm sm:grid-cols-2">
                    {data.attributes.slice(0, 4).map((attribute) => (
                      <div
                        key={attribute.attribute_key}
                        className="rounded-lg border border-border bg-surface/30 p-3"
                      >
                        <dt className="text-xs font-medium text-muted-foreground">
                          {label(
                            attribute.attribute_key.split(".").pop() ??
                              attribute.attribute_key,
                          )}
                        </dt>
                        <dd className="mt-1 font-semibold">
                          {attribute.controlled_value_code ??
                            displayValue(attribute.value)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No specifications are recorded for this representation.
                  </p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Variants</CardTitle>
                <CardDescription>
                  Available options in this representation.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-5">
                {data?.variants.length ? (
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {data.variants.map((variant) => (
                      <li
                        key={variant.variant_id}
                        className="rounded-lg border border-border p-3"
                      >
                        <p className="text-sm font-semibold">
                          {variant.display_name}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {variant.dimension_values
                            .map((value) => {
                              const dimension = data.variant_dimensions?.find(
                                (entry) =>
                                  entry.attribute_key === value.attribute_key,
                              );
                              const name =
                                label(
                                  dimension?.attribute_key
                                    .split(".")
                                    .pop() ?? value.attribute_key,
                                );
                              const valueLabel =
                                dimension?.allowed_values.find(
                                  (option) =>
                                    option.value_code ===
                                    value.controlled_value_code,
                                )?.display_name ??
                                value.custom_value ??
                                String(value.value ?? "");
                              return `${name}: ${valueLabel}`;
                            })
                            .join(" · ")}
                          {variant.seller_sku
                            ? ` · SKU ${variant.seller_sku}`
                            : ""}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No options are defined for this representation.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
          <aside className="grid content-start gap-4">
            <Card>
              <CardHeader className="border-b border-border">
                <CardTitle>Manage item</CardTitle>
                <CardDescription>
                  Update this item or review its saved versions.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-2 pt-5">
                {item.data.latest_draft?.status === "DRAFT" &&
                item.data.item_status !== "ARCHIVED" ? (
                  <Button asChild className="w-full">
                    <Link href={`/catalogue/items/${itemId}/edit`}>
                      <Pencil />
                      Edit draft
                    </Link>
                  </Button>
                ) : item.data.current_publication?.status === "PUBLISHED" &&
                  item.data.item_status === "ACTIVE" ? (
                  <Button
                    className="w-full"
                    onClick={newDraft}
                    disabled={createDraft.isPending}
                  >
                    {createDraft.isPending ? (
                      <LoaderCircle className="animate-spin" />
                    ) : (
                      <Pencil />
                    )}
                    Prepare changes
                  </Button>
                ) : null}
                <Button asChild variant="outline" className="w-full">
                  <Link href={`/catalogue/items/${itemId}/history`}>
                    <History />
                    Version history
                  </Link>
                </Button>
                <div className="mt-3 border-t border-border pt-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Item management
                  </p>
                  <div className="grid gap-1">
                    {item.data.item_status === "ARCHIVED" ? (
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => doLifecycle("restore")}
                        disabled={restore.isPending}
                      >
                        <RotateCcw />
                        Restore item
                      </Button>
                    ) : item.data.current_publication ? (
                      <Button
                        variant="ghost"
                        className="w-full justify-start text-destructive hover:text-destructive"
                        onClick={() => setConfirmation("unpublish")}
                        disabled={unpublish.isPending}
                      >
                        Withdraw publication
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        className="w-full justify-start text-destructive hover:text-destructive"
                        onClick={() => setConfirmation("archive")}
                        disabled={archive.isPending}
                      >
                        <Archive />
                        Archive item
                      </Button>
                    )}
                    {item.data.item_status === "ACTIVE" &&
                    item.data.current_publication &&
                    item.data.latest_draft ? (
                      <Button
                        variant="ghost"
                        className="w-full justify-start text-destructive hover:text-destructive"
                        onClick={() => setConfirmation("discard")}
                        disabled={discard.isPending}
                      >
                        Discard working draft
                      </Button>
                    ) : null}
                  </div>
                </div>
                {notice && (
                  <p
                    role="status"
                    className="rounded-lg border border-border bg-surface p-3 text-sm text-muted-foreground"
                  >
                    {notice}
                  </p>
                )}
              </CardContent>
            </Card>
            {item.data.latest_draft && item.data.current_publication ? (
              <section className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-primary">
                  <Clock3 className="size-4" />
                  Working draft · Version {item.data.latest_draft.version_number}
                </p>
                <p className="mt-2 text-sm leading-5 text-muted-foreground">
                  Private changes do not affect the current publication until
                  you publish them.
                </p>
              </section>
            ) : null}
          </aside>
        </div>
      )}
      {confirmation ? (
        <section role="dialog" aria-modal="true" aria-labelledby="catalogue-confirmation" className="fixed inset-0 z-50 grid place-items-center bg-brand-navy/35 p-4">
          <div className="w-full max-w-md rounded-xl bg-background p-6 shadow-xl">
            <h2 id="catalogue-confirmation" className="text-lg font-bold">{confirmationCopy.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{confirmationCopy.body}</p>
            <div className="mt-5 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setConfirmation(null)}>Cancel</Button>
              <Button variant="destructive" onClick={() => void confirmAction()} disabled={unpublish.isPending || discard.isPending || archive.isPending}>Confirm</Button>
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}

export function CatalogueItemWorkspace({
  itemId,
  mode,
}: {
  itemId: string;
  mode: "edit" | "history";
}) {
  const router = useRouter();
  const item = useCatalogueItem(itemId);
  const representation =
    item.data?.latest_draft ?? item.data?.current_publication;
  const representationStatus = representation?.status;
  const version = useCatalogueVersion(itemId, representation?.version_id);
  const history = useVersionHistory(itemId);
  const publish = usePublishDraft(itemId, representation?.version_id ?? "");
  const readiness = usePublicationReadiness(
    itemId,
    representation?.status === "DRAFT" ? representation.version_id : undefined,
  );
  const [notice, setNotice] = useState<string>();
  const [publishConfirmation, setPublishConfirmation] = useState(false);
  useEffect(() => {
    if (
      mode === "edit" &&
      representationStatus &&
      representationStatus !== "DRAFT"
    )
      router.replace(`/catalogue/items/${itemId}`);
  }, [itemId, mode, representationStatus, router]);
  if (item.isPending)
    return <p className="text-sm text-muted-foreground">Loading item…</p>;
  if (item.error)
    return (
      <RequestState
        message={`Unable to load this item. ${humanError(item.error)}`}
      />
    );
  if (mode === "history")
    return (
      <div className="mx-auto max-w-3xl">
        <Link
          href={`/catalogue/items/${itemId}`}
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="size-4" />
          Catalogue item
        </Link>
        <header className="mb-6">
          <p className="text-sm font-semibold text-primary">Catalogue record</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Version history</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Review each saved representation. Opening a version never changes
            the item currently used for future trades.
          </p>
        </header>
        <Card>
          <CardHeader className="border-b border-border">
            <CardTitle>Saved versions</CardTitle>
            <CardDescription>
              {history.data?.versions.length ?? 0} version
              {(history.data?.versions.length ?? 0) === 1 ? "" : "s"} · newest first
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            {history.isPending ? (
              <p className="text-sm text-muted-foreground">Loading versions…</p>
            ) : history.error ? (
              <RequestState message="Version history could not be loaded." />
            ) : !history.data?.versions.length ? (
              <p className="text-sm text-muted-foreground">
                No versions have been recorded for this item yet.
              </p>
            ) : (
              <ul className="relative space-y-3 before:absolute before:bottom-5 before:left-5 before:top-5 before:w-px before:bg-border">
                {history.data?.versions.map((entry) => (
                  <li key={entry.version_id} className="relative pl-12">
                    <Link
                      href={`/catalogue/items/${itemId}/history/${entry.version_id}`}
                      className="group block rounded-xl border border-border bg-background p-4 transition-colors hover:border-primary/35 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="absolute left-0 top-5 flex size-10 items-center justify-center rounded-full border border-primary/30 bg-background text-sm font-bold text-primary">
                        {entry.version_number}
                      </span>
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold">Version {entry.version_number}</p>
                            <Status>{label(entry.status)}</Status>
                            {entry.version_id === history.data.current_published_version_id ? (
                              <span className="text-xs font-semibold text-success">Current publication</span>
                            ) : null}
                          </div>
                          <p className="mt-2 truncate text-sm font-medium text-foreground">
                            {entry.title ?? "Untitled item"}
                          </p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {entry.status === "DRAFT"
                              ? "Private changes awaiting publication"
                              : entry.status === "SUPERSEDED"
                                ? "Replaced by a newer representation"
                                : "Published representation"}
                            {" · Created "}{displayDate(entry.created_at)}
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary">
                          View
                          <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    );
  if (!representation)
    return (
      <div className="mx-auto max-w-3xl">
        <Link
          href={`/catalogue/items/${itemId}`}
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="size-4" />
          Catalogue item
        </Link>
        <RequestState message="This representation is not editable. Published and superseded versions remain protected." />
      </div>
    );
  if (representation.status !== "DRAFT")
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Opening catalogue item…
      </p>
    );
  const publishDraft = async () => {
    try {
      await publish.mutateAsync(readiness.data?.aggregate_version ?? 0);
      // A successful publish turns this draft into a protected representation,
      // so the edit route is no longer the correct destination.
      window.location.replace(`/catalogue/items/${itemId}`);
    } catch {
      setNotice(humanError(publish.error));
    }
  };
  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href={`/catalogue/items/${itemId}`}
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" />
        Catalogue item
      </Link>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Edit draft</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Changes are saved to this private draft. A published item remains
            unchanged until you publish.
          </p>
        </div>
        <Button
          onClick={() => setPublishConfirmation(true)}
          disabled={
            publish.isPending ||
            version.isPending ||
            readiness.isPending ||
            readiness.data?.readiness !== "READY"
          }
        >
          {publish.isPending ? <LoaderCircle className="animate-spin" /> : null}
          Publish draft
        </Button>
      </header>
      {readiness.isPending ? (
        <p className="mb-4 text-sm text-muted-foreground">
          Checking whether this draft is ready to publish…
        </p>
      ) : readiness.error ? (
        <RequestState message="We could not check publication readiness. Review the draft and try again." />
      ) : readiness.data?.readiness === "NOT_READY" ? (
        <div
          id="draft-readiness"
          className="mb-4 rounded-lg border border-warning/30 bg-warning/5 p-4 text-sm"
        >
          <p className="font-semibold">Still needed before publishing</p>
          <p className="mt-1 text-muted-foreground">{readiness.data.summary}</p>
          <ul className="mt-3 grid gap-2 text-muted-foreground">
            {readiness.data.blockers.map((blocker, index) => {
              const target = blocker.attribute_key
                ? `#specification-${blocker.attribute_key}`
                : blocker.scope === "dimension"
                  ? "#variant-dimensions"
                  : blocker.scope === "variant"
                    ? "#variants"
                    : "#draft-readiness";
              return (
                <li
                  key={`${blocker.code}-${blocker.attribute_key ?? blocker.variant_id ?? index}`}
                >
                  <a href={target} className="font-medium text-foreground underline-offset-4 hover:underline">
                    {blocker.resolution}
                  </a>
                  {blocker.attribute_key
                    ? ` (${blocker.attribute_key.split(".").pop()?.replaceAll("_", " ")})`
                    : ""}
                </li>
              );
            })}
          </ul>
        </div>
      ) : readiness.data?.warning_count ? (
        <div className="mb-4 rounded-lg border border-warning/30 bg-warning/5 p-4 text-sm">
          <p className="font-semibold">Ready to publish with notes</p>
          <ul className="mt-2 grid gap-2 text-muted-foreground">
            {readiness.data.warnings.map((warning, index) => (
              <li key={`${warning.code}-${index}`}>{warning.resolution}</li>
            ))}
          </ul>
        </div>
      ) : readiness.data?.readiness === "READY" ? (
        <p role="status" className="mb-4 text-sm text-success">
          This draft is ready to publish.
        </p>
      ) : null}
      {version.isPending ? (
        <p className="text-sm text-muted-foreground">Loading draft…</p>
      ) : version.error || !version.data ? (
        <RequestState message="The draft could not be loaded." />
      ) : (
        <DraftEditor draft={version.data} />
      )}
      {notice && (
        <p role="status" className="mt-4 text-sm text-muted-foreground">
          {notice}
        </p>
      )}
      {publishConfirmation ? (
        <section role="alertdialog" aria-modal="true" aria-labelledby="publish-draft-title" className="fixed inset-0 z-50 grid place-items-center bg-brand-navy/35 p-4">
          <div className="w-full max-w-md rounded-xl bg-background p-6 shadow-xl">
            <h2 id="publish-draft-title" className="text-lg font-bold">Publish this draft?</h2>
            <p className="mt-2 text-sm text-muted-foreground">This exact draft will become the representation used in future trades. Your current publication, if any, will be kept in version history.</p>
            <div className="mt-5 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setPublishConfirmation(false)}>Cancel</Button>
              <Button onClick={() => { setPublishConfirmation(false); void publishDraft(); }} disabled={publish.isPending}>Publish draft</Button>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}

export function CatalogueVersionPage({
  itemId,
  versionId,
}: {
  itemId: string;
  versionId: string;
}) {
  const version = useCatalogueVersion(itemId, versionId);
  const item = useCatalogueItem(itemId);

  if (version.isPending)
    return <p className="text-sm text-muted-foreground">Loading version…</p>;
  if (version.error || !version.data)
    return (
      <RequestState message="This version could not be loaded. It may no longer be available to you." />
    );

  const data = version.data;
  const currentPublication =
    item.data?.current_published_version_id === data.version_id;
  const lifecycleMessage = data.superseded_at
    ? `Superseded ${displayDate(data.superseded_at)}`
    : data.published_at
      ? `Published ${displayDate(data.published_at)}`
      : data.version_status === "DRAFT"
        ? "Private draft"
        : "Publication date unavailable";
  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href={`/catalogue/items/${itemId}/history`}
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" />
        Version history
      </Link>
      <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-muted-foreground">
            Version {data.version_number}
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">
            {data.title ?? "Untitled item"}
          </h1>
          <p className="mt-2 text-muted-foreground">
            {data.category_key ? label(data.category_key.split(".").pop() ?? data.category_key) : "Category unavailable"}
          </p>
        </div>
        <Status>{label(data.version_status)}</Status>
      </header>
      <p className="mb-6 text-sm text-muted-foreground">
        {currentPublication
          ? "This is the current representation used for future trades."
          : "This is a read-only historical representation."}
        {" · "}
        {lifecycleMessage}
      </p>
      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Item overview</CardTitle>
            <CardDescription>
              This is a read-only snapshot of this catalogue version.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm">
            <p>
              <span className="text-muted-foreground">Condition: </span>
              <strong>{data.item_condition ? label(data.item_condition) : "Not provided"}</strong>
            </p>
            <p>
              <span className="text-muted-foreground">Description: </span>
              {data.description ?? "Not provided"}
            </p>
            <p>
              <span className="text-muted-foreground">Specifications: </span>
              {data.attributes.length}
            </p>
            <p>
              <span className="text-muted-foreground">Variants: </span>
              {data.variants.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Specifications</CardTitle>
            <CardDescription>Details recorded for this version.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.attributes.length ? (
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                {data.attributes.map((attribute) => (
                  <div key={attribute.attribute_key}>
                    <dt className="text-muted-foreground">
                      {label(attribute.attribute_key.split(".").pop() ?? attribute.attribute_key)}
                    </dt>
                    <dd className="mt-1 font-medium">
                      {attribute.controlled_value_code ?? displayValue(attribute.value)}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-sm text-muted-foreground">No specifications are recorded for this version.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Variants</CardTitle>
            <CardDescription>Options recorded for this version.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.variants.length ? (
              <ul className="divide-y divide-border">
                {data.variants.map((variant) => (
                  <li key={variant.variant_id} className="py-3 first:pt-0 last:pb-0">
                    <p className="text-sm font-semibold">{variant.display_name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {variant.dimension_values
                        .map((value) => {
                          const dimension = data.variant_dimensions.find(
                            (entry) => entry.attribute_key === value.attribute_key,
                          );
                          const valueLabel =
                            dimension?.allowed_values.find(
                              (option) => option.value_code === value.controlled_value_code,
                            )?.display_name ??
                            value.custom_value ??
                            String(value.value ?? "");
                          return `${label(value.attribute_key.split(".").pop() ?? value.attribute_key)}: ${valueLabel}`;
                        })
                        .join(" · ")}
                      {variant.seller_sku ? ` · SKU ${variant.seller_sku}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No options are defined for this version.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function CreateCatalogueItemPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <Link
        href="/catalogue"
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" />
        Catalogue
      </Link>
      <h1 className="text-3xl font-bold tracking-tight">Add catalogue item</h1>
      <p className="mt-2 text-muted-foreground">
        Create an accurate private representation for a future trade.
      </p>
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Item information</CardTitle>
          <CardDescription>
            Categories and specifications are governed by the Catalogue service.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CreateCatalogueItemForm />
        </CardContent>
      </Card>
    </div>
  );
}
