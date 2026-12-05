/**
 * S11-VERIFY (V-15): a store page that could only say "temporarily unavailable" (the backend could not be reached) must not be indexed as the page's
 * content. The page is streamed, so its status stays 200; this tag is the signal instead. React 19 moves a <meta> rendered anywhere into <head>, and
 * search engines follow the strictest robots tag on a page, so it overrides the layout's "index, follow".
 */
export function NoIndex() {
  return <meta name="robots" content="noindex, nofollow" />;
}
