/** The strip across the top of an admin's Preview of the marketing site. It is plainly not the live page: the words and the colour say so on every screen. */
export function SitePreviewBanner() {
  return (
    <div role="note" data-testid="site-preview-banner" className="border-b border-warning/40 bg-warning-subtle px-4 py-2 text-center text-sm font-medium text-warning-subtle-foreground">
      Preview: this page shows your saved drafts. It is not live and only you can see it.
    </div>
  );
}
