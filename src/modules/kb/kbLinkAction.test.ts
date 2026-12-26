import { describe, expect, it } from 'vitest';

import { kbLinkAction, KbLinkClick } from './kbLinkAction';

const plainClick = (href: string | null): KbLinkClick => ({
  href,
  button: 0,
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
});

const ENTRY = '/kb/glossary/enrollment';
const OTHER_SITE = 'https://www.example.com/page';

describe('kbLinkAction', () => {
  it('sends links to other entries through the router', () => {
    expect(kbLinkAction(plainClick(ENTRY))).toBe('router');
    expect(kbLinkAction(plainClick('/kb/clients'))).toBe('router');
  });

  it('opens other sites in a new tab', () => {
    expect(kbLinkAction(plainClick(OTHER_SITE))).toBe('new-tab');
    expect(kbLinkAction(plainClick('http://www.example.com'))).toBe('new-tab');
    expect(kbLinkAction(plainClick('HTTPS://www.example.com'))).toBe('new-tab');
  });

  it('treats a /kb/ path on another site as another site', () => {
    expect(kbLinkAction(plainClick('https://www.example.com/kb/a'))).toBe(
      'new-tab'
    );
  });

  it('leaves other links to the browser', () => {
    expect(kbLinkAction(plainClick('mailto:help@example.com'))).toBe('browser');
    expect(kbLinkAction(plainClick('ftp://example.com/file'))).toBe('browser');
    expect(kbLinkAction(plainClick('/kbother'))).toBe('browser');
    expect(kbLinkAction(plainClick(''))).toBe('browser');
    expect(kbLinkAction(plainClick(null))).toBe('browser');
  });

  it.each(['altKey', 'ctrlKey', 'metaKey', 'shiftKey'] as const)(
    'leaves clicks with %s to the browser',
    (modifier) => {
      const entryClick = { ...plainClick(ENTRY), [modifier]: true };
      const otherSiteClick = { ...plainClick(OTHER_SITE), [modifier]: true };

      expect(kbLinkAction(entryClick)).toBe('browser');
      expect(kbLinkAction(otherSiteClick)).toBe('browser');
    }
  );

  it('leaves clicks with other mouse buttons to the browser', () => {
    expect(kbLinkAction({ ...plainClick(ENTRY), button: 1 })).toBe('browser');
    expect(kbLinkAction({ ...plainClick(OTHER_SITE), button: 2 })).toBe(
      'browser'
    );
  });
});
