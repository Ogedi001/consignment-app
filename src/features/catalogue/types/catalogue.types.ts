export type ApiEnvelope<T> = { success: boolean; message?: string; data: T };
export type Category = {
  category_id: string;
  category_key: string;
  display_name: string;
  parent_category_id: string | null;
};
export type AllowedValue = { value_code: string; display_name: string };
export type ValuePolicy =
  | "FREEFORM"
  | "CONTROLLED_ONLY"
  | "CONTROLLED_WITH_CUSTOM";
export type AttributeDataType =
  | "TEXT"
  | "DECIMAL"
  | "BOOLEAN"
  | "DATE"
  | "JSON";
export type AttributeDefinition = {
  attribute_key: string;
  display_name: string;
  data_type: AttributeDataType;
  unit_of_measure_code: string | null;
  validation_rules: Record<string, unknown>;
  value_policy: ValuePolicy;
  is_required: boolean;
  display_order: number;
  variant_dimension: {
    is_required: boolean;
    display_order: number;
    value_policy: ValuePolicy;
  } | null;
  allowed_values: AllowedValue[];
};
export type VariantDimension = {
  attribute_key: string;
  data_type: AttributeDataType;
  is_required: boolean;
  required_contexts: Array<{
    attribute_key: string;
    is_satisfied: boolean;
    selected_value_code: string | null;
  }>;
  value_policy: ValuePolicy;
  allowed_values: AllowedValue[];
  allowed_values_state?: string;
};
export type AttributeValue = {
  attribute_key: string;
  controlled_value_code: string | null;
  value: unknown;
  custom_value?: string | null;
  custom_value_status?: "UNREVIEWED" | "APPROVED" | "REJECTED" | null;
  data_type?: AttributeDataType;
};
export type AttributeInput = {
  attribute_key: string;
  value?: unknown;
  controlled_value_code?: string;
  custom_value?: string;
};
export type VariantCharacteristic = {
  attribute_key: string;
  value?: unknown;
  controlled_value_code?: string;
  custom_value?: string;
};
export type ItemCondition = "NEW" | "USED" | "REFURBISHED" | "OTHER";
export type ItemSummary = {
  version_id: string;
  version_number: number;
  status: "DRAFT" | "PUBLISHED" | "SUPERSEDED" | "DISCARDED";
  category: Pick<
    Category,
    "category_id" | "category_key" | "display_name"
  > | null;
  title: string | null;
  created_at?: string;
  published_at?: string | null;
  superseded_at?: string | null;
};
export type CatalogueItem = {
  item_id: string;
  item_status: "ACTIVE" | "UNPUBLISHED" | "ARCHIVED";
  aggregate_version: number;
  current_published_version_id: string | null;
  current_publication: ItemSummary | null;
  latest_draft: ItemSummary | null;
};
export type Variant = {
  variant_id: string;
  display_name: string;
  seller_sku: string | null;
  is_selectable: boolean;
  dimension_values: Array<{
    attribute_key: string;
    value: unknown;
    controlled_value_code: string | null;
    custom_value: string | null;
  }>;
};
export type ExactItemVersion = {
  item_id: string;
  version_id: string;
  version_number: number;
  item_status: CatalogueItem["item_status"];
  aggregate_version: number;
  version_status: ItemSummary["status"];
  category_id: string | null;
  category_key: string | null;
  title: string | null;
  description: string | null;
  item_condition: ItemCondition | null;
  seller_sku: string | null;
  unit_of_measure_code: string | null;
  representation_schema_version: number;
  representation_metadata: Record<string, unknown>;
  published_at: string | null;
  superseded_at: string | null;
  attributes: AttributeValue[];
  variant_dimensions: VariantDimension[];
  variants: Variant[];
  selectability: "Selectable" | { NotSelectable: string };
};
export type CanonicalDraft = {
  item_id: string;
  version_id: string;
  version_number: number;
  status: "DRAFT";
  category_id: string | null;
  category_key: string | null;
  title: string | null;
  description: string | null;
  item_condition: ItemCondition | null;
  seller_sku: string | null;
  unit_of_measure_code: string | null;
  representation_schema_version: number;
  representation_metadata: Record<string, unknown>;
  attributes: AttributeValue[];
  variant_dimensions: VariantDimension[];
  variants: Variant[];
};
export type Draft = ExactItemVersion;
export type CreateItemInput = {
  category_key: string;
  title: string;
  description: string;
  item_condition: ItemCondition;
  seller_sku?: string | null;
  unit_of_measure_code?: string | null;
  representation_metadata: Record<string, never>;
};
export type DraftUpdateInput = Partial<
  Pick<
    CreateItemInput,
    | "title"
    | "description"
    | "item_condition"
    | "seller_sku"
    | "unit_of_measure_code"
  >
>;
export type VersionHistory = {
  item_id: string;
  item_status: CatalogueItem["item_status"];
  current_published_version_id: string | null;
  versions: ItemSummary[];
  next_cursor: string | null;
};
export type PublicationIssue = {
  code: string;
  severity: "BLOCKER" | "WARNING";
  scope: "attribute" | "dimension" | "variant" | "version" | "item" | string;
  attribute_key: string | null;
  variant_id: string | null;
  field: string | null;
  message: string;
  details: unknown;
  resolution: string;
};
export type PublicationReadiness = {
  item_id: string;
  version_id: string;
  version_number: number;
  aggregate_version: number;
  readiness: "READY" | "NOT_READY";
  blocker_count: number;
  warning_count: number;
  blockers: PublicationIssue[];
  warnings: PublicationIssue[];
  summary: string;
};
