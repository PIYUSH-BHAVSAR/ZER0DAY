import { translator } from "../i18n/labels";
import { preferences } from "../contact";
import { CitizenApiError, type Session, type Message } from "./contracts";

export const categories = [
  "Water Supply",
  "Road damage",
  "Garbage collection",
  "Other",
];
function scenario(text: string) {
  if (/road|pothole|रस्त|सड़क|सड़क|गड्ढ|खड्ड/i.test(text)) return 1;
  if (/garbage|waste|trash|कचरा|कचऱ|कूड़/i.test(text)) return 2;
  if (/water|पानी|पाणी/i.test(text)) return 0;
  return 3;
}

export function mockDraft(
  message: Message,
  id: string,
  prior: Session | undefined,
  sequence: number,
): Session {
  const { update, language, text } = message;
  const t = translator(language);
  const invalid = () =>
    new CitizenApiError("VALIDATION_ERROR", "Invalid demo update.");
  if (
    update &&
    (!prior ||
      update.revision !== prior.revision ||
      update.schema_version !== prior.schema_version)
  )
    throw new CitizenApiError("STALE_DRAFT", "Refresh the demo draft.");
  const draft: Session["draft"] = { ...prior?.draft };
  if (message.attachments.length)
    draft.attachments = [
      ...(Array.isArray(draft.attachments) ? draft.attachments : []),
      ...message.attachments,
    ];
  if (message.location) draft.device_location = message.location;
  let contact = prior?.contact;
  if (update && "contact" in update) {
    if (!prior?.ready_for_confirmation) throw invalid();
    const c = update.contact;
    if (
      !["email", "whatsapp", "voice", "sms", "manual"].includes(
        c.preferred_channel,
      )
    )
      throw invalid();
    const normalized = preferences(
      {
        channel: c.preferred_channel,
        destination:
          (c.preferred_channel === "email" ? c.email : c.phone) ?? "",
        consent: c.notification_consent === true,
      },
      language,
    );
    if (!normalized) throw invalid();
    contact = normalized;
  } else {
    const field =
      update?.field ?? (prior ? prior.missing_fields[0] : "description");
    if (
      !field ||
      (prior &&
        field !== "media" &&
        !prior.review_fields?.some((f) => f.key === field && f.editable))
    )
      throw invalid();
    if (field !== "media") draft[field] = text;
  }
  const kind = scenario(String(draft.description));
  draft.category = categories[kind];
  const categoryLabel = t(
    (
      [
        "waterCategory",
        "roadCategory",
        "wasteCategory",
        "otherCategory",
      ] as const
    )[kind],
  );
  const required =
    kind === 1
      ? (["road", "damage"] as const)
      : kind === 3
        ? (["location"] as const)
        : (["location", "duration"] as const);
  const fields = ["description", "category", ...required] as const;
  for (const key of Object.keys(draft))
    if (
      !fields.some((f) => f === key) &&
      key !== "attachments" &&
      key !== "device_location"
    )
      delete draft[key];
  for (const key of required) draft[key] ??= null;
  const missing = required.filter((key) => !draft[key]);
  const questions = {
    road: "askRoad",
    damage: "askDamage",
    location: "askLocation",
    duration: "askDuration",
  } as const;
  return {
    simulated: true,
    session_id: id,
    revision: (prior?.revision ?? 0) + 1,
    schema_version: prior?.schema_version ?? "v1",
    correlation_id: "demo-request-" + sequence,
    response_text: t(
      missing.length
        ? questions[missing[0]]
        : contact
          ? "review"
          : "detailsReady",
    ),
    draft,
    missing_fields: missing,
    ready_for_confirmation: !missing.length,
    review_fields: [
      ...fields.map((key) => ({
        key,
        label: t(key),
        display_value: key === "category" ? categoryLabel : undefined,
        editable: key !== "category",
      })),
      ...(draft.attachments
        ? [
            {
              key: "attachments",
              label: t("photos"),
              editable: false,
              display_value: String((draft.attachments as unknown[]).length),
            },
          ]
        : []),
      ...(draft.device_location
        ? [
            {
              key: "device_location",
              label: t("location"),
              editable: false,
              display_value: t("gpsAttached"),
            },
          ]
        : []),
    ],
    contact,
    verification: contact?.phone
      ? { phone: "unverified" }
      : contact?.email
        ? { email: "unverified" }
        : {},
  };
}
