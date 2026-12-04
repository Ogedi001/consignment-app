"use client";

import {
  Archive,
  ArrowLeft,
  ChevronRight,
  History,
  LoaderCircle,
  Pencil,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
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
  useItemLifecycle,
  usePublicationReadiness,
  usePublishDraft,
  useVersionHistory,
} from "../services/catalogue.service";
import { DraftEditor } from "./DraftEditor";
import { CreateCatalogueItemForm } from "./CreateCatalogueItemForm";

const label = (value: string) =>
  value
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
const displayDate = (value?: string) => {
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
        <div className="overflow-hidden rounded-xl border border-border bg-background">
          <ul className="divide-y divide-border">
            {results.map((item) => {
              const view = item.latest_draft ?? item.current_publication;
              const nextStep =
                item.latest_draft?.status === "DRAFT"
                  ? "Draft needs completion before publication"
                  : item.item_status === "ARCHIVED"
                    ? "Archived and unavailable for future trades"
                    : item.current_publication
                      ? "Published and ready for future trades"
                      : "No published representation yet";
              return (
                <li key={item.item_id}>
                  <Link
                    href={`/catalogue/items/${item.item_id}`}
                    className="flex flex-wrap items-center justify-between gap-4 p-5 transition-colors hover:bg-surface"
                  >
                    <div>
                      <p className="font-bold">
                        {view?.title ?? "Untitled item"}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {view?.category?.display_name ?? "Category unavailable"}
                        {view?.version_number
                          ? ` · Version ${view.version_number}`
                          : ""}
                      </p>
                      <p className="mt-2 text-sm text-muted-foreground">
                        {nextStep}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Status>{label(item.item_status)}</Status>
                      {view && <Status>{label(view.status)}</Status>}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </>
  );
}

export function CatalogueItemPage({ itemId }: { itemId: string }) {
  const item = useCatalogueItem(itemId);
  const selected = item.data?.latest_draft ?? item.data?.current_publication;
  const version = useCatalogueVersion(itemId, selected?.version_id);
  const createDraft = useCreateNextDraft(itemId);
  const archive = useItemLifecycle(itemId, "archive");
  const restore = useItemLifecycle(itemId, "restore");
  const [notice, setNotice] = useState<string>();
  if (item.isPending || (selected && version.isPending))
    return <p className="text-sm text-muted-foreground">Loading item…</p>;
  if (item.error)
    return (
      <RequestState
        message={`Unable to load this item. ${humanError(item.error)}`}
      />
    );
  if (!item.data || !selected)
    return (
      <RequestState message="This item has no readable representation yet." />
    );
  const data = version.data;
  const newDraft = async () => {
    try {
      const result = await createDraft.mutateAsync({
        sourceVersionId: selected.version_id,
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
    if (
      action === "archive" &&
      !window.confirm(
        "Archive this item? It will no longer be available for future use.",
      )
    )
      return;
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
  return (
    <>
      <Link
        href="/catalogue"
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" />
        Catalogue
      </Link>
      <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-muted-foreground">
            Version {selected.version_number}
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">
            {selected.title ?? "Untitled item"}
          </h1>
          <p className="mt-2 text-muted-foreground">
            {selected.category?.display_name ?? "Category unavailable"}
          </p>
        </div>
        <div className="flex gap-2">
          <Status>{label(item.data.item_status)}</Status>
          <Status>{label(selected.status)}</Status>
        </div>
      </header>
      {version.error ? (
        <RequestState
          message={`Unable to load this representation. ${humanError(version.error)}`}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Item overview</CardTitle>
                <CardDescription>
                  {data?.selectability === "SELECTABLE"
                    ? "This published representation is available for use in a trade."
                    : "This representation is not currently available for use in a trade."}
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 text-sm">
                <p>
                  <span className="text-muted-foreground">Condition: </span>
                  <strong>
                    {data?.item_condition
                      ? label(data.item_condition)
                      : "Not provided"}
                  </strong>
                </p>
                <p>
                  <span className="text-muted-foreground">Description: </span>
                  {data?.description ?? "Not provided"}
                </p>
                <p>
                  <span className="text-muted-foreground">
                    Specifications:{" "}
                  </span>
                  {data?.attributes.length ?? 0}
                </p>
                <p>
                  <span className="text-muted-foreground">Variants: </span>
                  {data?.variants.length ?? 0}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Specifications</CardTitle>
                <CardDescription>
                  Key details recorded for this representation.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data?.attributes.length ? (
                  <dl className="grid gap-3 text-sm sm:grid-cols-2">
                    {data.attributes.slice(0, 4).map((attribute) => (
                      <div key={attribute.attribute_key}>
                        <dt className="text-muted-foreground">
                          {label(
                            attribute.attribute_key.split(".").pop() ??
                              attribute.attribute_key,
                          )}
                        </dt>
                        <dd className="mt-1 font-medium">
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
              <CardContent>
                {data?.variants.length ? (
                  <ul className="divide-y divide-border">
                    {data.variants.map((variant) => (
                      <li key={variant.variant_id} className="py-3 first:pt-0 last:pb-0">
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
          <aside className="grid content-start gap-3">
            {selected.status === "DRAFT" &&
            item.data.item_status !== "ARCHIVED" ? (
              <Button asChild>
                <Link href={`/catalogue/items/${itemId}/edit`}>
                  <Pencil />
                  Edit draft
                </Link>
              </Button>
            ) : selected.status === "PUBLISHED" &&
              item.data.item_status === "ACTIVE" ? (
              <Button onClick={newDraft} disabled={createDraft.isPending}>
                {createDraft.isPending ? (
                  <LoaderCircle className="animate-spin" />
                ) : (
                  <Pencil />
                )}
                Prepare changes
              </Button>
            ) : null}
            <Button asChild variant="outline">
              <Link href={`/catalogue/items/${itemId}/history`}>
                <History />
                Version history
              </Link>
            </Button>
            <div className="mt-3 border-t border-border pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Item management
              </p>
              {item.data.item_status === "ARCHIVED" ? (
                <Button
                  variant="outline"
                  onClick={() => doLifecycle("restore")}
                  disabled={restore.isPending}
                >
                  <RotateCcw />
                  Restore item
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  onClick={() => doLifecycle("archive")}
                  disabled={archive.isPending}
                >
                  <Archive />
                  Archive item
                </Button>
              )}
            </div>
            {notice && (
              <p role="status" className="text-sm text-muted-foreground">
                {notice}
              </p>
            )}
          </aside>
        </div>
      )}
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
  const item = useCatalogueItem(itemId);
  const representation =
    item.data?.latest_draft ?? item.data?.current_publication;
  const version = useCatalogueVersion(itemId, representation?.version_id);
  const history = useVersionHistory(itemId);
  const publish = usePublishDraft(itemId, representation?.version_id ?? "");
  const readiness = usePublicationReadiness(
    itemId,
    representation?.status === "DRAFT" ? representation.version_id : undefined,
  );
  const [notice, setNotice] = useState<string>();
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
  if (!representation || representation.status !== "DRAFT")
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
  const publishDraft = async () => {
    if (
      !window.confirm(
        "Publish this draft? It will become the item representation used in future trades.",
      )
    )
      return;
    try {
      await publish.mutateAsync(readiness.data?.aggregate_version ?? 0);
      setNotice("Published successfully.");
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
          onClick={publishDraft}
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
