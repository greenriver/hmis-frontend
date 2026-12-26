// router: navigate within the app
// new-tab: open in a new tab
// browser: leave the click to the browser
export type KbLinkAction = 'router' | 'new-tab' | 'browser';

export interface KbLinkClick {
  href: string | null; // the attribute as written, not the resolved URL
  button: number;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
}

const LEFT_BUTTON = 0;

/**
 * Decide what a click on a link in a knowledge base entry should do.
 *
 * The backend writes links to other entries as `/kb/<slug>`, so an absolute URL is always another site.
 */
export const kbLinkAction = ({
  href,
  button,
  altKey,
  ctrlKey,
  metaKey,
  shiftKey,
}: KbLinkClick): KbLinkAction => {
  const isModified = altKey || ctrlKey || metaKey || shiftKey;
  if (!href || button !== LEFT_BUTTON || isModified) return 'browser';

  if (href.startsWith('/kb/')) return 'router';
  if (/^https?:\/\//i.test(href)) return 'new-tab';
  return 'browser';
};
