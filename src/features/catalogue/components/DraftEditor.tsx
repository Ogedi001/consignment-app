"use client";

import {
  LoaderCircle,
  Pencil,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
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
  useCategoryAttributes,
  useCreateVariant,
  useDeleteVariant,
  useSaveAttributes,
  useSaveVariantDimensions,
  useUpdateDraft,
} from "../services/catalogue.service";
import type {
  AttributeDefinition,
  AttributeInput,
  AttributeValue,
  ExactItemVersion,
  VariantCharacteristic,
  VariantDimension,
} from "../types";

type AttributeDraftValue = { value: string; custom: boolean };
type VariantDraftValue = { value: string; custom: boolean };

const friendlyError = (error: unknown) =>
  error instanceof ApiError && error.status === 409
    ? "This item changed elsewhere. Refresh the page before trying again."
    : error instanceof ApiError
      ? [
          error.message,
          ...error.details.map(
            ({ field, message }) => `${field}: ${message}`,
          ),
        ].join(" — ")
      : "We could not save your change. Your input is still here.";

const valueText = (value: AttributeValue) =>
  String(value.value ?? value.controlled_value_code ?? "");

const hasAttributeValue = (value?: AttributeValue) =>
  Boolean(
    value &&
      (value.controlled_value_code ||
        (value.value !== null &&
          value.value !== undefined &&
          value.value !== "")),
  );

function EditorInput({
  definition,
  value,
  onChange,
}: {
  definition: AttributeDefinition;
  value: AttributeDraftValue;
  onChange: (value: AttributeDraftValue) => void;
}) {
  const canChoose = definition.value_policy !== "FREEFORM";

  if (canChoose) {
    return (
      <div className="grid gap-2">
        <select
          aria-label={definition.display_name}
          value={value.custom ? "__custom__" : value.value}
          onChange={(event) => {
            onChange({ value: event.target.value === "__custom__" ? "" : event.target.value, custom: event.target.value === "__custom__" });
          }}
          className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
        >
          {definition.allowed_values.length || definition.value_policy === "CONTROLLED_WITH_CUSTOM" ? (
            <>
              <option value="">Select an option</option>
              {definition.allowed_values.map((option) => (
                <option key={option.value_code} value={option.value_code}>
                  {option.display_name}
                </option>
              ))}
              {definition.value_policy === "CONTROLLED_WITH_CUSTOM" ? (
                <option value="__custom__">Enter a custom value</option>
              ) : null}
            </>
          ) : (
            <option value="" disabled>
              No allowed values available
            </option>
          )}
        </select>
        {value.custom ? (
          <Input
            aria-label={`${definition.display_name} custom value`}
            value={value.value}
            onChange={(event) => onChange({ value: event.target.value, custom: true })}
            placeholder="Enter a custom value"
          />
        ) : null}
      </div>
    );
  }

  if (definition.data_type === "BOOLEAN") {
    return (
      <label className="flex min-h-10 items-center gap-2 text-sm">
        <input
          type="checkbox"
          aria-label={definition.display_name}
          checked={value.value === "true"}
          onChange={(event) => onChange({ value: String(event.target.checked), custom: false })}
          className="size-4 accent-primary"
        />
        Yes
      </label>
    );
  }

  return (
    <Input
      type={
        definition.data_type === "DECIMAL"
          ? "number"
          : definition.data_type === "DATE"
            ? "date"
            : "text"
      }
      step={definition.data_type === "DECIMAL" ? "any" : undefined}
      aria-label={definition.display_name}
      value={value.value}
      onChange={(event) => onChange({ value: event.target.value, custom: false })}
    />
  );
}

function displayAttributeValue(
  definition: AttributeDefinition,
  value: AttributeValue,
) {
  return (
    definition.allowed_values.find(
      (option) => option.value_code === value.controlled_value_code,
    )?.display_name ?? value.custom_value ?? valueText(value)
  );
}

function displayVariantValue(
  dimension: VariantDimension | undefined,
  code: string | null,
  customValue: string | null,
  value: unknown,
) {
  if (customValue) return customValue;
  return (
    dimension?.allowed_values.find((option) => option.value_code === code)
      ?.display_name ??
    String(value ?? code ?? "Not provided")
  );
}

export function DraftEditor({
  draft,
}: {
  draft: ExactItemVersion;
}) {
  const definitions = useCategoryAttributes(draft.category_id);
  const saveAttributes = useSaveAttributes(draft.item_id, draft.version_id);
  const updateDraft = useUpdateDraft(draft.item_id, draft.version_id);
  const saveDimensions = useSaveVariantDimensions(
    draft.item_id,
    draft.version_id,
  );
  const createVariant = useCreateVariant(draft.item_id, draft.version_id);
  const deleteVariant = useDeleteVariant(draft.item_id, draft.version_id);
  const [editing, setEditing] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [chosen, setChosen] = useState("");
  const [attributeValues, setAttributeValues] = useState<
    Record<string, AttributeDraftValue>
  >({});
  const [dimensionSelection, setDimensionSelection] = useState<string[] | null>(
    null,
  );
  const [variantValues, setVariantValues] = useState<
    Record<string, VariantDraftValue>
  >({});
  const [variantName, setVariantName] = useState("");
  const [variantSku, setVariantSku] = useState("");
  const [pendingVariantRemoval, setPendingVariantRemoval] = useState<string | null>(null);
  const [notice, setNotice] = useState<string>();

  const attributeMap = useMemo(
    () =>
      new Map(
        draft.attributes.map((attribute) => [
          attribute.attribute_key,
          attribute,
        ]),
      ),
    [draft.attributes],
  );
  const definitionMap = useMemo(
    () =>
      new Map(
        (definitions.data ?? []).map((definition) => [
          definition.attribute_key,
          definition,
        ]),
      ),
    [definitions.data],
  );
  const orderedDimensions = useMemo(
    () =>
      [...(definitions.data ?? [])]
        .filter((definition) => definition.variant_dimension)
        .sort(
          (a, b) =>
            a.variant_dimension!.display_order -
            b.variant_dimension!.display_order,
        ),
    [definitions.data],
  );
  const currentDimensionKeys = (draft.variant_dimensions ?? []).map(
    (dimension) => dimension.attribute_key,
  );
  const requiredDimensionKeys = orderedDimensions
    .filter((definition) => definition.variant_dimension?.is_required)
    .map((definition) => definition.attribute_key);
  const selectedDimensionKeys =
    dimensionSelection ??
    [...new Set([...currentDimensionKeys, ...requiredDimensionKeys])];
  const selectedDimensionSet = new Set(selectedDimensionKeys);
  const selectedDimensions = (draft.variant_dimensions ?? []).filter(
    (dimension) => selectedDimensionSet.has(dimension.attribute_key),
  );
  const requiredAttributes = (definitions.data ?? []).filter(
    (definition) => definition.is_required,
  );
  const savedOptionalAttributes = (draft.attributes ?? []).filter(
    (attribute) => {
      const definition = definitionMap.get(attribute.attribute_key);
      return definition && !definition.is_required && !definition.variant_dimension;
    },
  );
  const availableAttributes = (definitions.data ?? []).filter(
    (definition) =>
      !definition.variant_dimension &&
      !definition.is_required &&
      !attributeMap.has(definition.attribute_key),
  );
  const requiredComplete = requiredAttributes.filter((definition) =>
    hasAttributeValue(attributeMap.get(definition.attribute_key)),
  ).length;
  const dimensionSelectionSaved =
    selectedDimensionKeys.length === currentDimensionKeys.length &&
    selectedDimensionKeys.every((key) => currentDimensionKeys.includes(key));

  const setAttributeValue = (
    key: string,
    update: Partial<AttributeDraftValue>,
  ) =>
    setAttributeValues((current) => ({
      ...current,
      [key]: {
        value:
          update.value ??
          current[key]?.value ??
          valueText(attributeMap.get(key) ?? {
            attribute_key: key,
            controlled_value_code: null,
            value: "",
          }),
        custom: update.custom ?? current[key]?.custom ?? false,
      },
    }));

  const getAttributeDraft = (key: string): AttributeDraftValue => {
    const stored = attributeMap.get(key);
    const local = attributeValues[key];
    if (local) return local;
    if (!stored) return { value: "", custom: false };
    return {
      value: stored.custom_value ?? stored.controlled_value_code ?? valueText(stored),
      custom: Boolean(stored.custom_value),
    };
  };

  const toAttributeInput = (
    definition: AttributeDefinition,
    value: AttributeDraftValue,
  ): AttributeInput | null => {
    const raw = value.value.trim();
    if (!raw) return null;
    if (definition.value_policy !== "FREEFORM") {
      if (value.custom && definition.value_policy === "CONTROLLED_WITH_CUSTOM") {
        return { attribute_key: definition.attribute_key, custom_value: raw };
      }
      if (
        !definition.allowed_values.some((option) => option.value_code === raw)
      ) {
        return null;
      }
      return {
        attribute_key: definition.attribute_key,
        controlled_value_code: raw,
      };
    }
    if (definition.data_type === "DECIMAL") {
      const number = Number(raw);
      if (!Number.isFinite(number)) return null;
      return { attribute_key: definition.attribute_key, value: number };
    }
    if (definition.data_type === "BOOLEAN") {
      return { attribute_key: definition.attribute_key, value: raw === "true" };
    }
    return { attribute_key: definition.attribute_key, value: raw };
  };

  const saveAttribute = async (
    key: string,
    remove = false,
  ) => {
    const definition = definitionMap.get(key);
    if (!definition) return;
    const candidate = remove
      ? null
      : toAttributeInput(definition, getAttributeDraft(key));
    if (!remove && !candidate) {
      setNotice(`Enter a valid value for ${definition.display_name}.`);
      return;
    }
    const retained = draft.attributes
      .filter((attribute) => attribute.attribute_key !== key)
      .map((attribute) => ({
        attribute_key: attribute.attribute_key,
        ...(attribute.controlled_value_code
          ? { controlled_value_code: attribute.controlled_value_code }
          : attribute.custom_value
            ? { custom_value: attribute.custom_value }
          : { value: attribute.value }),
      }));
    try {
      await saveAttributes.mutateAsync({
        attributes: candidate ? [...retained, candidate] : retained,
        aggregateVersion: draft.aggregate_version,
      });
      setEditing(null);
      setAddOpen(false);
      setChosen("");
      setNotice(remove ? "Specification removed." : "Specification saved.");
    } catch (error) {
      setNotice(friendlyError(error));
    }
  };

  const saveDetails = async (form: FormData) => {
    const condition = form.get("condition");
    if (
      condition !== "NEW" &&
      condition !== "USED" &&
      condition !== "REFURBISHED" &&
      condition !== "OTHER"
    ) {
      setNotice("Choose a valid item condition.");
      return;
    }
    try {
      await updateDraft.mutateAsync({
        aggregateVersion: draft.aggregate_version,
        input: {
          title: String(form.get("title") ?? ""),
          description: String(form.get("description") ?? ""),
          item_condition: condition,
          seller_sku: String(form.get("sku") ?? "") || null,
        },
      });
      setNotice("Item information saved.");
    } catch (error) {
      setNotice(friendlyError(error));
    }
  };

  const saveDimensionSelection = async () => {
    try {
      await saveDimensions.mutateAsync({
        dimensionKeys: selectedDimensionKeys,
        aggregateVersion: draft.aggregate_version,
      });
      setDimensionSelection(null);
      setVariantValues({});
      setVariantName("");
      setVariantSku("");
      setNotice("Variant dimensions saved.");
    } catch (error) {
      setNotice(friendlyError(error));
    }
  };

  const getDimensionValueLabel = (
    dimension: VariantDimension,
    selection: VariantDraftValue | undefined,
  ) => {
    if (!selection?.value) return "";
    if (selection.custom) return selection.value;
    return (
      dimension.allowed_values.find(
        (option) => option.value_code === selection.value,
      )?.display_name ?? selection.value
    );
  };
  const getDimensionDataType = (dimension: VariantDimension) =>
    definitionMap.get(dimension.attribute_key)?.data_type ??
    dimension.data_type;

  const submitVariant = async () => {
    if (!dimensionSelectionSaved) {
      setNotice("Save variant dimensions before adding a variant.");
      return;
    }
    if (
      !selectedDimensions.length ||
      selectedDimensions.some((dimension) => {
        const selected = variantValues[dimension.attribute_key] ?? {
          value: "",
          custom: false,
        };
        return dimension.value_policy === "FREEFORM" || selected.custom
          ? !selected.value.trim()
          : !selected.value;
      })
    ) {
      setNotice("Choose a value for every variant dimension.");
      return;
    }
    const characteristics: VariantCharacteristic[] = selectedDimensions.map(
      (dimension) => {
        const selected = variantValues[dimension.attribute_key] ?? {
          value: "",
          custom: false,
        };
        const value = selected.value.trim();
        return {
          attribute_key: dimension.attribute_key,
          ...(dimension.value_policy === "FREEFORM"
            ? {
                value:
                  getDimensionDataType(dimension) === "DECIMAL"
                    ? Number(value)
                    : value,
              }
            : selected.custom
              ? { custom_value: value }
              : { controlled_value_code: selected.value }),
        };
      },
    );
    if (
      characteristics.some(
        (characteristic) =>
          typeof characteristic.value === "number" &&
          !Number.isFinite(characteristic.value),
      )
    ) {
      setNotice("Enter a valid number for each numeric variant dimension.");
      return;
    }
    const displayName =
      variantName.trim() ||
      selectedDimensions
        .map((dimension) =>
          getDimensionValueLabel(
            dimension,
            variantValues[dimension.attribute_key],
          ),
        )
        .join(" / ");
    const fingerprint = JSON.stringify(
      characteristics
        .map((characteristic) => [
          characteristic.attribute_key,
          characteristic.controlled_value_code ??
            characteristic.custom_value ??
            String(characteristic.value ?? ""),
        ])
        .sort(([a], [b]) => a.localeCompare(b)),
    );
    const duplicate = draft.variants.some((variant) => {
      const current = variant.dimension_values
        .map((value) => [
          value.attribute_key,
          value.controlled_value_code ?? value.custom_value ?? String(value.value),
        ])
        .sort(([a], [b]) => a.localeCompare(b));
      return JSON.stringify(current) === fingerprint;
    });
    if (duplicate) {
      setNotice("That combination already exists. Choose different values.");
      return;
    }
    try {
      await createVariant.mutateAsync({
        displayName,
        sellerSku: variantSku.trim() || null,
        characteristics,
        aggregateVersion: draft.aggregate_version,
      });
      setVariantValues({});
      setVariantName("");
      setVariantSku("");
      setNotice("Variant added.");
    } catch (error) {
      setNotice(friendlyError(error));
    }
  };

  const removeVariant = async (variantId: string) => {
    try {
      await deleteVariant.mutateAsync({
        variantId,
        aggregateVersion: draft.aggregate_version,
      });
      setNotice("Variant removed.");
      setPendingVariantRemoval(null);
    } catch (error) {
      setNotice(friendlyError(error));
    }
  };

  return (
    <div className="grid gap-5">
      <Card>
        <CardHeader>
          <CardTitle>Product information</CardTitle>
          <CardDescription>
            Describe the item once. Optional SKU helps you identify it in your
            own records.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={saveDetails} className="grid gap-4">
            <div>
              <label className="text-sm font-semibold" htmlFor="draft-title">
                Title <span className="text-destructive">*</span>
              </label>
              <Input
                id="draft-title"
                name="title"
                required
                defaultValue={draft.title ?? ""}
                className="mt-1"
              />
            </div>
            <div>
              <label
                className="text-sm font-semibold"
                htmlFor="draft-description"
              >
                Description <span className="text-destructive">*</span>
              </label>
              <textarea
                id="draft-description"
                required
                name="description"
                defaultValue={draft.description ?? ""}
                rows={4}
                className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  className="text-sm font-semibold"
                  htmlFor="draft-condition"
                >
                  Condition
                </label>
                <select
                  id="draft-condition"
                  name="condition"
                  defaultValue={draft.item_condition ?? "USED"}
                  className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="NEW">New</option>
                  <option value="USED">Used</option>
                  <option value="REFURBISHED">Refurbished</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold" htmlFor="draft-sku">
                  Seller SKU{" "}
                  <span className="font-normal text-muted-foreground">
                    (optional)
                  </span>
                </label>
                <Input
                  id="draft-sku"
                  name="sku"
                  defaultValue={draft.seller_sku ?? ""}
                  className="mt-1"
                />
              </div>
            </div>
            <Button
              type="submit"
              className="w-fit"
              disabled={updateDraft.isPending}
            >
              {updateDraft.isPending ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <Save />
              )}
              Save information
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Specifications</CardTitle>
          <CardDescription>
            Category requirements are marked and shown here, even before you
            enter a value.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {definitions.isPending ? (
            <p className="text-sm text-muted-foreground">
              Loading category requirements…
            </p>
          ) : definitions.error ? (
            <p role="alert" className="text-sm text-destructive">
              Specifications are unavailable. Try refreshing this page.
            </p>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3 rounded-lg bg-surface px-4 py-3 text-sm">
                <span className="font-semibold">Required to publish</span>
                <span className="text-muted-foreground">
                  {requiredComplete} of {requiredAttributes.length} complete
                </span>
              </div>
              {requiredAttributes.length ? (
                <section aria-labelledby="required-specifications">
                  <h3
                    id="required-specifications"
                    className="mb-2 text-sm font-semibold"
                  >
                    Required specifications
                  </h3>
                  <div className="divide-y divide-border">
                    {requiredAttributes.map((definition) => {
                      const saved = attributeMap.get(definition.attribute_key);
                      const filled = hasAttributeValue(saved);
                      const open =
                        editing === definition.attribute_key || !filled;
                      const value = getAttributeDraft(definition.attribute_key);
                      return (
                        <div
                          key={definition.attribute_key}
                          id={`specification-${definition.attribute_key}`}
                          className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                        >
                          <div>
                            <p className="text-sm font-semibold">
                              {definition.display_name}
                              <span className="ml-2 text-xs font-medium text-destructive">
                                Required
                              </span>
                            </p>
                            {open ? (
                              <div className="mt-2 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                                <EditorInput
                                  definition={definition}
                                  value={value}
                                  onChange={(next) => setAttributeValue(definition.attribute_key, next)}
                                />
                                <Button
                                  type="button"
                                  size="sm"
                                  onClick={() =>
                                    void saveAttribute(definition.attribute_key)
                                  }
                                  disabled={saveAttributes.isPending}
                                >
                                  Save
                                </Button>
                              </div>
                            ) : (
                              <p className="mt-1 text-sm text-muted-foreground">
                                {displayAttributeValue(definition, saved!)}
                              </p>
                            )}
                          </div>
                          {filled && !open ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setEditing(definition.attribute_key)}
                            >
                              <Pencil />
                              Edit
                            </Button>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </section>
              ) : (
                <p className="text-sm text-muted-foreground">
                  This category has no required specifications.
                </p>
              )}

              {savedOptionalAttributes.length ? (
                <section aria-labelledby="optional-specifications">
                  <h3
                    id="optional-specifications"
                    className="mb-2 text-sm font-semibold"
                  >
                    Added specifications
                  </h3>
                  <div className="divide-y divide-border">
                    {savedOptionalAttributes.map((attribute) => {
                      const definition = definitionMap.get(
                        attribute.attribute_key,
                      );
                      if (!definition) return null;
                      const open = editing === definition.attribute_key;
                      const value = getAttributeDraft(definition.attribute_key);
                      return (
                        <div
                          key={attribute.attribute_key}
                          id={`specification-${definition.attribute_key}`}
                          className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                        >
                          <div>
                            <p className="text-sm font-semibold">
                              {definition.display_name}
                            </p>
                            {open ? (
                              <div className="mt-2 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                                <EditorInput
                                  definition={definition}
                                  value={value}
                                  onChange={(next) => setAttributeValue(definition.attribute_key, next)}
                                />
                                <div className="flex gap-2">
                                  <Button
                                    type="button"
                                    size="sm"
                                    onClick={() =>
                                      void saveAttribute(definition.attribute_key)
                                    }
                                    disabled={saveAttributes.isPending}
                                  >
                                    Save
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    onClick={() =>
                                      void saveAttribute(
                                        definition.attribute_key,
                                        true,
                                      )
                                    }
                                    disabled={saveAttributes.isPending}
                                  >
                                    Remove
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <p className="mt-1 text-sm text-muted-foreground">
                                {displayAttributeValue(definition, attribute)}
                              </p>
                            )}
                          </div>
                          {!open ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setEditing(definition.attribute_key)}
                            >
                              <Pencil />
                              Edit
                            </Button>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </section>
              ) : null}

              {addOpen ? (
                <div className="rounded-lg border border-border p-4">
                  <label
                    className="text-sm font-semibold"
                    htmlFor="add-specification"
                  >
                    Add optional specification
                  </label>
                  <select
                    id="add-specification"
                    value={chosen}
                    onChange={(event) => {
                      setChosen(event.target.value);
                      setAttributeValue(event.target.value, {
                        value: "",
                      });
                    }}
                    className="mt-2 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    <option value="">Choose a specification</option>
                    {availableAttributes.map((definition) => (
                      <option
                        key={definition.attribute_key}
                        value={definition.attribute_key}
                      >
                        {definition.display_name}
                      </option>
                    ))}
                  </select>
                  {!chosen ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="mt-2"
                      onClick={() => setAddOpen(false)}
                    >
                      Cancel
                    </Button>
                  ) : null}
                  {definitionMap.get(chosen) ? (
                    <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                      <EditorInput
                        definition={definitionMap.get(chosen)!}
                        value={getAttributeDraft(chosen)}
                        onChange={(next) => setAttributeValue(chosen, next)}
                      />
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => void saveAttribute(chosen)}
                          disabled={saveAttributes.isPending}
                        >
                          Save
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setChosen("");
                            setAddOpen(false);
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : availableAttributes.length ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAddOpen(true)}
                >
                  <Plus />
                  Add optional specification
                </Button>
              ) : null}
            </>
          )}
        </CardContent>
      </Card>

      {orderedDimensions.length ? (
        <Card id="variant-dimensions">
          <CardHeader>
            <CardTitle>Variant dimensions</CardTitle>
            <CardDescription>
              Required dimensions are preselected. Add optional dimensions
              only when the item is sold in distinct options.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {definitions.error ? (
              <p className="text-sm text-muted-foreground">
                Variant dimensions are unavailable until category requirements
                load.
              </p>
            ) : (
              <>
                <fieldset
                  disabled={definitions.isPending || saveDimensions.isPending}
                  className="grid gap-2 sm:grid-cols-2"
                >
                  <legend className="sr-only">Choose variant dimensions</legend>
                  {orderedDimensions.map((definition) => {
                    const required =
                      Boolean(definition.variant_dimension?.is_required);
                    const checked = selectedDimensionSet.has(
                      definition.attribute_key,
                    );
                    const lockedByVariants =
                      draft.variants.length > 0 &&
                      checked !==
                        currentDimensionKeys.includes(definition.attribute_key);
                    return (
                      <label
                        key={definition.attribute_key}
                        className={`flex min-h-12 items-center gap-3 rounded-lg border border-border px-3 py-2 text-sm ${lockedByVariants ? "opacity-60" : "hover:bg-surface"}`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={required || lockedByVariants}
                          onChange={(event) => {
                            const next = new Set(selectedDimensionKeys);
                            if (event.target.checked)
                              next.add(definition.attribute_key);
                            else next.delete(definition.attribute_key);
                            setDimensionSelection([...next]);
                          }}
                          className="size-4 accent-primary"
                        />
                        <span className="font-medium">
                          {definition.display_name}
                        </span>
                        {required ? (
                          <span className="ml-auto text-xs font-semibold text-primary">
                            Required
                          </span>
                        ) : checked ? (
                          <span className="ml-auto text-xs font-semibold text-primary">
                            Used by every variant
                          </span>
                        ) : (
                          <span className="ml-auto text-xs text-muted-foreground">
                            Optional
                          </span>
                        )}
                      </label>
                    );
                  })}
                </fieldset>
                <p className="text-xs leading-5 text-muted-foreground">
                  Every variant needs a value for each selected dimension.
                </p>
                {draft.variants.length ? (
                  <p className="text-xs leading-5 text-muted-foreground">
                    Remove existing variants before changing which dimensions
                    they use.
                  </p>
                ) : null}
                {draft.variant_dimensions?.some(
                  (dimension) =>
                    dimension.allowed_values_state &&
                    dimension.allowed_values_state !== "READY",
                ) ? (
                  <p role="alert" className="text-sm text-destructive">
                    Some dimension values are not ready. Check required item
                    specifications, then save dimensions again.
                  </p>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void saveDimensionSelection()}
                  disabled={
                    saveDimensions.isPending ||
                    definitions.isPending ||
                    (draft.variants.length > 0 &&
                      selectedDimensionKeys.some(
                        (key) => !currentDimensionKeys.includes(key),
                      )) ||
                    (draft.variants.length > 0 &&
                      currentDimensionKeys.some(
                        (key) => !selectedDimensionSet.has(key),
                      )) ||
                    (selectedDimensionKeys.length === currentDimensionKeys.length &&
                      selectedDimensionKeys.every((key) =>
                        currentDimensionKeys.includes(key),
                      ))
                  }
                >
                  {saveDimensions.isPending ? (
                    <LoaderCircle className="animate-spin" />
                  ) : (
                    <Save />
                  )}
                  Save dimensions
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      ) : null}

      {selectedDimensions.length || draft.variants.length ? (
        <Card id="variants">
          <CardHeader>
            <CardTitle>Variants</CardTitle>
            <CardDescription>
              Each variant needs a value for every selected dimension. SKU is
              optional.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {draft.variants.length ? (
              <ul className="divide-y divide-border">
                {draft.variants.map((variant) => {
                  const displayValues = variant.dimension_values.map((value) => {
                    const dimension = selectedDimensions.find(
                      (entry) => entry.attribute_key === value.attribute_key,
                    );
                    const definition = definitionMap.get(value.attribute_key);
                    return [
                      definition?.display_name ?? value.attribute_key,
                      displayVariantValue(
                        dimension,
                        value.controlled_value_code,
                        value.custom_value,
                        value.value,
                      ),
                    ] as const;
                  });
                  return (
                    <li
                      key={variant.variant_id}
                      className="flex items-start justify-between gap-3 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">
                          {variant.display_name}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {displayValues
                            .map(([name, value]) => `${name}: ${value}`)
                            .join(" · ")}
                          {variant.seller_sku
                            ? ` · SKU ${variant.seller_sku}`
                            : ""}
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-label={`Remove ${variant.display_name}`}
                        onClick={() => setPendingVariantRemoval(variant.variant_id)}
                        disabled={deleteVariant.isPending}
                      >
                        {deleteVariant.isPending ? (
                          <LoaderCircle className="animate-spin" />
                        ) : (
                          <Trash2 />
                        )}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                Add at least one variant to complete the selected dimensions.
              </p>
            )}

            <div className="grid gap-4 border-t border-border pt-4">
              {selectedDimensions.map((dimension) => {
                const definition = definitionMap.get(dimension.attribute_key);
                const selected = variantValues[dimension.attribute_key] ?? {
                  value: "",
                  custom: false,
                };
                const customAllowed =
                  dimension.value_policy === "CONTROLLED_WITH_CUSTOM";
                return (
                  <div key={dimension.attribute_key}>
                    <label
                      className="text-sm font-semibold"
                      htmlFor={`variant-${dimension.attribute_key}`}
                    >
                      {definition?.display_name ?? dimension.attribute_key}
                      <span className="ml-2 text-xs text-destructive">
                          Required for each variant
                      </span>
                    </label>
                    {dimension.value_policy === "FREEFORM" ? (
                      <Input
                        id={`variant-${dimension.attribute_key}`}
                        className="mt-1"
                        type={
                          getDimensionDataType(dimension) === "DECIMAL"
                            ? "number"
                            : getDimensionDataType(dimension) === "DATE"
                              ? "date"
                              : "text"
                        }
                        step={
                          getDimensionDataType(dimension) === "DECIMAL"
                            ? "any"
                            : undefined
                        }
                        aria-label={definition?.display_name ?? dimension.attribute_key}
                        value={selected.value}
                        onChange={(event) =>
                          setVariantValues((current) => ({
                            ...current,
                            [dimension.attribute_key]: {
                              value: event.target.value,
                              custom: false,
                            },
                          }))
                        }
                        disabled={createVariant.isPending}
                      />
                    ) : (
                      <select
                        id={`variant-${dimension.attribute_key}`}
                        value={selected.custom ? "__custom__" : selected.value}
                        onChange={(event) => {
                          const next = event.target.value;
                          setVariantValues((current) => ({
                            ...current,
                            [dimension.attribute_key]: {
                              value: next === "__custom__" ? "" : next,
                              custom: next === "__custom__",
                            },
                          }));
                        }}
                        className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                        disabled={createVariant.isPending}
                      >
                        <option value="">Choose a value</option>
                        {dimension.allowed_values.map((option) => (
                          <option key={option.value_code} value={option.value_code}>
                            {option.display_name}
                          </option>
                        ))}
                        {customAllowed ? (
                          <option value="__custom__">Other value</option>
                        ) : null}
                      </select>
                    )}
                    {selected.custom && customAllowed ? (
                      <Input
                        className="mt-2"
                        aria-label={`Custom ${definition?.display_name ?? "dimension"} value`}
                        placeholder="Enter a custom value"
                        value={selected.value}
                        onChange={(event) =>
                          setVariantValues((current) => ({
                            ...current,
                            [dimension.attribute_key]: {
                              ...selected,
                              value: event.target.value,
                            },
                          }))
                        }
                        disabled={createVariant.isPending}
                      />
                    ) : null}
                    {!dimension.allowed_values.length &&
                    dimension.value_policy === "CONTROLLED_ONLY" ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {dimension.required_contexts?.some(
                          (context) => !context.is_satisfied,
                        )
                          ? `Add ${dimension.required_contexts
                              .filter((context) => !context.is_satisfied)
                              .map(
                                (context) =>
                                  definitionMap.get(context.attribute_key)
                                    ?.display_name ?? context.attribute_key,
                              )
                              .join(" and ")} under Specifications, then save dimensions again.`
                          : "No allowed values are available for this dimension."}
                      </p>
                    ) : null}
                  </div>
                );
              })}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    className="text-sm font-semibold"
                    htmlFor="variant-display-name"
                  >
                    Display name{" "}
                    <span className="font-normal text-muted-foreground">
                      (optional)
                    </span>
                  </label>
                  <Input
                    id="variant-display-name"
                    className="mt-1"
                    placeholder={
                      selectedDimensions
                        .map((dimension) =>
                          getDimensionValueLabel(
                            dimension,
                            variantValues[dimension.attribute_key],
                          ),
                        )
                        .filter(Boolean)
                        .join(" / ") || "Generated from selected values"
                    }
                    value={variantName}
                    onChange={(event) => setVariantName(event.target.value)}
                    disabled={createVariant.isPending}
                  />
                </div>
                <div>
                  <label
                    className="text-sm font-semibold"
                    htmlFor="variant-sku"
                  >
                    Variant SKU{" "}
                    <span className="font-normal text-muted-foreground">
                      (optional)
                    </span>
                  </label>
                  <Input
                    id="variant-sku"
                    className="mt-1"
                    value={variantSku}
                    onChange={(event) => setVariantSku(event.target.value)}
                    disabled={createVariant.isPending}
                  />
                </div>
              </div>
              {!dimensionSelectionSaved ? (
                <p role="status" className="text-sm text-muted-foreground">
                  Save your dimension selection before adding a variant.
                </p>
              ) : null}
              <Button
                type="button"
                className="w-fit"
                onClick={() => void submitVariant()}
                disabled={
                  createVariant.isPending ||
                  !dimensionSelectionSaved ||
                  selectedDimensions.some(
                    (dimension) => !variantValues[dimension.attribute_key]?.value.trim(),
                  ) ||
                  selectedDimensions.some(
                    (dimension) =>
                      (dimension.value_policy === "CONTROLLED_ONLY" &&
                        !dimension.allowed_values.length) ||
                      dimension.required_contexts?.some(
                        (context) => !context.is_satisfied,
                      ) ||
                      (dimension.allowed_values_state !== undefined &&
                        dimension.allowed_values_state !== "READY"),
                  )
                }
              >
                {createVariant.isPending ? (
                  <LoaderCircle className="animate-spin" />
                ) : (
                  <Plus />
                )}
                Add variant
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {notice ? (
        <p role="status" className="text-sm text-muted-foreground">
          {notice}
        </p>
      ) : null}
      {pendingVariantRemoval ? (
        <section role="alertdialog" aria-modal="true" aria-labelledby="remove-variant-title" className="fixed inset-0 z-50 grid place-items-center bg-brand-navy/35 p-4">
          <div className="w-full max-w-md rounded-xl bg-background p-6 shadow-xl">
            <h2 id="remove-variant-title" className="text-lg font-bold">Remove this variant?</h2>
            <p className="mt-2 text-sm text-muted-foreground">This removes the option from the working draft only. You can add it again later if needed.</p>
            <div className="mt-5 flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setPendingVariantRemoval(null)}>Cancel</Button>
              <Button type="button" variant="destructive" onClick={() => void removeVariant(pendingVariantRemoval)} disabled={deleteVariant.isPending}>Remove variant</Button>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
