"use client";

import {
  Archive,
  ArrowLeft,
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
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString();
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
            <Card>
              <CardHeader>
                <CardTitle>Version media</CardTitle>
                <CardDescription>
                  Existing media references belong to this version, not an
                  individual variant.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  {data?.media.length
                    ? `${data.media.length} media reference${data.media.length === 1 ? "" : "s"}`
                    : "No version-level media references."}
                </p>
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
                variant="outline"
                onClick={() => doLifecycle("archive")}
                disabled={archive.isPending}
              >
                <Archive />
                Archive item
              </Button>
            )}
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
  const [notice, setNotice] = useState<string>();
  const [canPublish, setCanPublish] = useState(false);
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
        <h1 className="text-3xl font-bold tracking-tight">Version history</h1>
        <Card className="mt-6">
          <CardContent className="pt-6">
            {history.isPending ? (
              <p className="text-sm text-muted-foreground">Loading versions…</p>
            ) : history.error ? (
              <RequestState message="Version history could not be loaded." />
            ) : (
              <ul className="space-y-4">
                {history.data?.versions.map((entry) => (
                  <li
                    key={entry.version_id}
                    className="flex items-center justify-between gap-4 border-b border-border pb-4 last:border-0"
                  >
                    <div>
                      <p className="font-semibold">
                        Version {entry.version_number}{" "}
                        {entry.title ? `· ${entry.title}` : ""}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {displayDate(entry.created_at)}
                      </p>
                    </div>
                    <Status>{label(entry.status)}</Status>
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
      await publish.mutateAsync(
        version.data?.aggregate_version ?? item.data?.aggregate_version ?? 0,
      );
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
          disabled={publish.isPending || version.isPending || !canPublish}
        >
          {publish.isPending ? <LoaderCircle className="animate-spin" /> : null}
          Publish draft
        </Button>
      </header>
      {!canPublish && !version.isPending && version.data ? (
        <p className="mb-4 text-sm text-muted-foreground">
          Complete the required specifications and variants below before
          publishing.
        </p>
      ) : null}
      {version.isPending ? (
        <p className="text-sm text-muted-foreground">Loading draft…</p>
      ) : version.error || !version.data ? (
        <RequestState message="The draft could not be loaded." />
      ) : (
        <DraftEditor
          draft={version.data}
          onPublishReadinessChange={setCanPublish}
        />
      )}
      {notice && (
        <p role="status" className="mt-4 text-sm text-muted-foreground">
          {notice}
        </p>
      )}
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
