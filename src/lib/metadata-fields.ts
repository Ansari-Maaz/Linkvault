export const AUTO_METADATA_FIELDS = [
  "title",
  "description",
  "image_url",
  "favicon_url",
  "site_name",
  "author",
  "kind",
] as const;

export type AutoMetadataField = (typeof AUTO_METADATA_FIELDS)[number];

export type MetadataFieldValues = Partial<Record<AutoMetadataField, string>>;

/** Fields that currently hold page-derived values the user has not edited. */
export function staleAutoFields(
  auto: ReadonlySet<string>,
  touched: ReadonlySet<string>,
): AutoMetadataField[] {
  return AUTO_METADATA_FIELDS.filter((field) => auto.has(field) && !touched.has(field));
}

/**
 * A fetched value may replace the current one when the user has not edited
 * the field, or when the user cleared it and the new page provides a value.
 */
export function shouldUseFetchedValue(
  field: AutoMetadataField,
  value: string | null | undefined,
  values: MetadataFieldValues,
  touched: ReadonlySet<string>,
): value is string {
  if (!value) return false;
  if (!touched.has(field)) return true;
  return !(values[field] ?? "").trim();
}
