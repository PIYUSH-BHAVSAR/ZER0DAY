import { PUBLIC_PROHIBITED_FIELDS } from "../fixtures/public.fixtures";

type AllowedPublicIssueFields = {
  id: unknown;
  category: unknown;
  subcategory: unknown;
  broadArea: unknown;
  status: unknown;
  reportedMonth: unknown;
  resolutionDays: unknown;
  departmentName: unknown;
  priority: unknown;
  relatedComplaintCount: unknown;
};

/**
 * Strips prohibited fields from any object before it reaches the DOM.
 * Acts as a defensive second layer — the type system is the first layer.
 */
export function sanitizePublicIssue(
  raw: Record<string, unknown>,
): AllowedPublicIssueFields {
  const copy: Record<string, unknown> = {};
  const allowed = new Set<string>([
    "id",
    "category",
    "subcategory",
    "broadArea",
    "status",
    "reportedMonth",
    "resolutionDays",
    "departmentName",
    "priority",
    "relatedComplaintCount",
  ]);
  for (const [key, value] of Object.entries(raw)) {
    if (allowed.has(key)) copy[key] = value;
  }
  return copy as AllowedPublicIssueFields;
}

export function containsProhibitedField(html: string): boolean {
  return PUBLIC_PROHIBITED_FIELDS.some((field) => html.includes(field));
}
