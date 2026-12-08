import mongoose, { Schema, type Document, type Model } from 'mongoose';

/**
 * Collections: sitecontents and sitecontentversions (Sprint 15 phase 3). The marketing site's words and pictures, written in the admin console and read by the
 * seller backend's public route. The shape of `draft` and `published` is the section's schema in @markaz/contracts (site-content.ts); the database keeps them as
 * plain objects, because the contract is checked on every write and on every public read.
 *
 * One document per section (key unique). `draft` is what the editor holds; `published` is what the site shows (null = the section is hidden). `revision` rises on
 * every write: a save carries the revision it loaded and applies only while it is still the stored one (compare-and-set). `publishedVersion` counts publishes.
 * The published versions are rows of sitecontentversions (the last 20 of a section, every one for a legal document), which is what Restore reads.
 */
export const SITE_CONTENT_KEY_MAX = 40;

export interface ISiteContent extends Document {
  key: string;
  draft: Record<string, unknown> | null;
  published: Record<string, unknown> | null;
  revision: number;
  publishedVersion: number;
  /** The admin (user id) who saved the draft last, and when. */
  updatedBy: string | null;
  updatedAt: Date;
  publishedBy: string | null;
  publishedAt: Date | null;
  createdAt: Date;
}

const SiteContentSchema = new Schema<ISiteContent>(
  {
    key: { type: String, required: true, trim: true, maxlength: SITE_CONTENT_KEY_MAX },
    draft: { type: Schema.Types.Mixed, default: null },
    published: { type: Schema.Types.Mixed, default: null },
    revision: { type: Number, min: 0, default: 0 },
    publishedVersion: { type: Number, min: 0, default: 0 },
    updatedBy: { type: String, default: null, maxlength: 40 },
    publishedBy: { type: String, default: null, maxlength: 40 },
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true, minimize: false },
);

// One document per section. ensure-indexes creates it (the seller backend builds no index by itself at runtime).
SiteContentSchema.index({ key: 1 }, { unique: true, name: 'key_unique' });

export const SiteContent: Model<ISiteContent> =
  (mongoose.models.SiteContent as Model<ISiteContent> | undefined) ?? mongoose.model<ISiteContent>('SiteContent', SiteContentSchema);

export interface ISiteContentVersion extends Document {
  key: string;
  /** 1, 2, 3 ... per section. */
  version: number;
  content: Record<string, unknown>;
  publishedBy: string | null;
  publishedAt: Date;
  /** Set when this version was put live again by a restore: the version it was copied from. */
  restoredFrom: number | null;
}

const SiteContentVersionSchema = new Schema<ISiteContentVersion>(
  {
    key: { type: String, required: true, trim: true, maxlength: SITE_CONTENT_KEY_MAX },
    version: { type: Number, required: true, min: 1 },
    content: { type: Schema.Types.Mixed, required: true },
    publishedBy: { type: String, default: null, maxlength: 40 },
    publishedAt: { type: Date, required: true },
    restoredFrom: { type: Number, default: null },
  },
  { timestamps: false, minimize: false },
);

// A section's versions, newest first, and one row per version number (a second publish with the same number cannot be written).
SiteContentVersionSchema.index({ key: 1, version: -1 }, { unique: true, name: 'key_version_unique' });

export const SiteContentVersion: Model<ISiteContentVersion> =
  (mongoose.models.SiteContentVersion as Model<ISiteContentVersion> | undefined) ??
  mongoose.model<ISiteContentVersion>('SiteContentVersion', SiteContentVersionSchema);
