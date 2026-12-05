import {
  platformBannerUpdateRequestSchema,
  cleanBannerText,
  isSafeBannerLink,
  platformBannerReachCount,
} from "@/lib/contracts";
import type { PlatformBanner, PlatformBannerReach, PlatformBannerState, PlatformBannerUpdateRequest, PublicPlatformBanner } from "@markaz/contracts";

/** The pure parts of the Platform banner page: the form's values, what a save sends, the same rules the backend enforces, and the words shown. */

export interface BannerFormValues {
  enabled: boolean;
  textEn: string;
  textUr: string;
  linkUrl: string;
  buttonEn: string;
  buttonUr: string;
  style: "info" | "promo";
  scroll: boolean;
  /** As a date-time input holds it, in Pakistan time ("2026-12-01T09:00"), or "". */
  startsAt: string;
  endsAt: string;
  audienceMode: "all" | "plans";
  planKeys: string[];
  dismissible: boolean;
  reason: string;
}

export type BannerFormField = "textEn" | "textUr" | "linkUrl" | "buttonEn" | "buttonUr" | "startsAt" | "endsAt" | "audience" | "reason";
export type BannerFormErrors = Partial<Record<BannerFormField, string>>;

const FIELDS: readonly string[] = ["textEn", "textUr", "linkUrl", "buttonEn", "buttonUr", "startsAt", "endsAt", "audience", "reason"];

/** Pakistan has one time zone and no summer time. */
const PKT_OFFSET_MS = 5 * 60 * 60 * 1000;

export function pktInputValue(iso: string | null): string {
  if (iso === null) return "";
  const at = Date.parse(iso);
  return Number.isNaN(at) ? "" : new Date(at + PKT_OFFSET_MS).toISOString().slice(0, 16);
}

/** The instant a Pakistan-time input names; null when empty. Text that is not a date comes back as it is, so validation reports it. */
export function pktToIso(value: string): string | null {
  if (value === "") return null;
  const at = Date.parse(value.slice(0, 16) + ":00+05:00");
  return Number.isNaN(at) ? value : new Date(at).toISOString();
}

export function bannerFormFrom(banner: PlatformBanner): BannerFormValues {
  return {
    enabled: banner.enabled,
    textEn: banner.textEn,
    textUr: banner.textUr ?? "",
    linkUrl: banner.linkUrl ?? "",
    buttonEn: banner.buttonEn ?? "",
    buttonUr: banner.buttonUr ?? "",
    style: banner.style,
    scroll: banner.scroll,
    startsAt: pktInputValue(banner.startsAt),
    endsAt: pktInputValue(banner.endsAt),
    audienceMode: banner.audience.mode,
    planKeys: [...banner.audience.planKeys],
    dismissible: banner.dismissible,
    reason: "",
  };
}

export function toBannerRequest(values: BannerFormValues, revision: number): PlatformBannerUpdateRequest {
  return {
    enabled: values.enabled,
    textEn: values.textEn,
    textUr: values.textUr.trim() === "" ? null : values.textUr,
    linkUrl: values.linkUrl.trim() === "" ? null : values.linkUrl.trim(),
    buttonEn: values.buttonEn.trim() === "" ? null : values.buttonEn,
    buttonUr: values.buttonUr.trim() === "" ? null : values.buttonUr,
    style: values.style,
    scroll: values.scroll,
    startsAt: pktToIso(values.startsAt),
    endsAt: pktToIso(values.endsAt),
    audience: { mode: values.audienceMode, planKeys: values.audienceMode === "plans" ? values.planKeys : [] },
    dismissible: values.dismissible,
    revision,
    reason: values.reason.trim(),
  };
}

const sentence = (message: string): string => message.charAt(0).toUpperCase() + message.slice(1) + (message.endsWith(".") ? "" : ".");

/** The backend's issues (or the schema's) on the form's fields, the first message of each. */
export function bannerIssuesToErrors(issues: ReadonlyArray<{ path: string; message: string }>): BannerFormErrors {
  const errors: BannerFormErrors = {};
  for (const issue of issues) {
    const field = issue.path.split(".")[0] ?? "";
    if (FIELDS.includes(field) && errors[field as BannerFormField] === undefined) errors[field as BannerFormField] = sentence(issue.message);
  }
  return errors;
}

/** The same rules the backend enforces (the shared schema). */
export function validateBannerForm(values: BannerFormValues): BannerFormErrors {
  const parsed = platformBannerUpdateRequestSchema.safeParse(toBannerRequest(values, 0));
  if (parsed.success) return {};
  return bannerIssuesToErrors(parsed.error.issues.map((issue: { path: PropertyKey[]; message: string }) => ({ path: issue.path.map(String).join("."), message: issue.message })));
}

/** Whether the form differs from the banner as loaded (the reason alone is not a change). */
export function bannerFormChanged(values: BannerFormValues, saved: PlatformBanner): boolean {
  const shape = (form: BannerFormValues) =>
    JSON.stringify({ ...form, reason: "", planKeys: form.audienceMode === "plans" ? [...form.planKeys].sort() : [] });
  return shape(values) !== shape(bannerFormFrom(saved));
}

/** What the preview draws from what is typed so far. A link that would be refused is left out, as it could never reach a store. */
export function bannerPreview(values: BannerFormValues): PublicPlatformBanner {
  const textUr = cleanBannerText(values.textUr);
  const link = values.linkUrl.trim();
  const buttonEn = cleanBannerText(values.buttonEn);
  const showLink = isSafeBannerLink(link) && buttonEn !== "";
  return {
    textEn: cleanBannerText(values.textEn) || "Your message appears here",
    textUr: textUr === "" ? null : textUr,
    linkUrl: showLink ? link : null,
    buttonEn: showLink ? buttonEn : null,
    buttonUr: showLink ? cleanBannerText(values.buttonUr) || null : null,
    style: values.style,
    scroll: values.scroll,
    dismissible: values.dismissible,
    version: 0,
  };
}

export const BANNER_STATE_TEXT: Record<PlatformBannerState, { label: string; help: string }> = {
  off: { label: "Off", help: "No store shows a banner." },
  scheduled: { label: "Scheduled", help: "It shows from the start time." },
  live: { label: "Live", help: "Stores show it now (a change can take about a minute)." },
  ended: { label: "Ended", help: "The end time has passed, so no store shows it." },
};

/** "Applies to N stores", for the audience chosen in the form. */
export function bannerReachText(reach: PlatformBannerReach, values: Pick<BannerFormValues, "audienceMode" | "planKeys">): string {
  if (values.audienceMode === "plans" && values.planKeys.length === 0) return "Choose at least one plan to see how many stores it applies to.";
  const count = platformBannerReachCount(reach, { mode: values.audienceMode, planKeys: values.planKeys });
  if (count === null) return "The number of stores on the chosen plans is not available right now.";
  return "Applies to " + count + (count === 1 ? " live store" : " live stores") + (values.audienceMode === "plans" ? " of " + reach.stores : "") + ".";
}
