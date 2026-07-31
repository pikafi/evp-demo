/**
 * Tour anchor identifiers.
 *
 * Every tour step points at a real element via `data-tour="<id>"`. This file is
 * the single source of truth for those ids, so a step definition and the
 * element it highlights cannot drift apart silently — renaming an anchor is a
 * compile error in both places rather than a step that quietly finds nothing.
 *
 * Why attributes and not refs: the elements a tour highlights live on pages the
 * tour does not own, several routes away from the controller. Threading refs up
 * through three role experiences would couple every page to the tour. A data
 * attribute is inert, costs nothing when the tour is not running, and is
 * removable in one pass.
 *
 * Deliberately *not* `data-testid`: those belong to tests, and reusing them
 * would mean a test rename could silently break the product.
 */

export const ANCHOR = {
  /* ---- shell, present on every route ---- */
  nav: 'nav',
  search: 'search',
  help: 'help',
  notifications: 'notifications',
  userMenu: 'user-menu',
  /** The group holding search / help / notifications, for one combined step. */
  shellTools: 'shell-tools',

  /* ---- L1 ---- */
  l1Kpi: 'l1-kpi',
  l1Alerts: 'l1-alerts',
  l1Organizations: 'l1-organizations',
  l1Advice: 'l1-advice',

  /* ---- L2 ---- */
  l2Kpi: 'l2-kpi',
  l2Coverage: 'l2-coverage',
  l2People: 'l2-people',
  l2Evp: 'l2-evp',

  /* ---- L3 ---- */
  l3Assets: 'l3-assets',
  l3Employer: 'l3-employer',
  l3Composition: 'l3-composition',
  l3Progress: 'l3-progress',
  l3Recommendation: 'l3-recommendation',
  l3Tools: 'l3-tools',
} as const;

export type AnchorId = (typeof ANCHOR)[keyof typeof ANCHOR];

/** Spread onto the element a step highlights: `<div {...anchor(ANCHOR.l1Kpi)}>`. */
export function anchor(id: AnchorId): { 'data-tour': AnchorId } {
  return { 'data-tour': id };
}

export function findAnchor(id: AnchorId): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-tour="${id}"]`);
}
