/*
 * Display order. Home Assistant keeps one order per list — the one `todo/item/move`
 * changes and every client shows — and nothing here ever rewrites it. Sorting is a view
 * over that order: items are ranked by a key, and items with equal keys keep the order
 * they have in the list. That last part is what keeps a drag useful on a sorted lane:
 * moving an item among its equals still means something, and it is what gets saved.
 */
export const SORT_MODES = ["manual", "due_date", "priority"];

/*
 * Priorities are tags, ranked by where they appear in the `priorities` list: the first
 * is the most urgent. An item carrying several takes the most urgent of them. An item
 * carrying none ranks where the word `normal` sits in the list, or after every listed
 * priority if `normal` is not there — so `[urgent, high, normal, low]` puts untagged
 * items above `low`, and `[urgent, high]` puts them below `high`. `normal` is also an
 * ordinary tag, so `#normal` on an item means exactly that.
 */
export const NORMAL = "normal";

export function priorityOf(tags, priorities) {
  const list = priorities || [];
  let best = -1;
  for (const tag of tags || []) {
    const at = list.indexOf(tag);
    if (at !== -1 && (best === -1 || at < best)) best = at;
  }
  return best === -1 ? null : list[best];
}

export function priorityRank(tags, priorities) {
  const list = priorities || [];
  const tag = priorityOf(tags, list);
  if (tag !== null) return list.indexOf(tag);
  const normal = list.indexOf(NORMAL);
  return normal === -1 ? list.length : normal;
}

/*
 * When an item is due, as a number that sorts. A date-only `due` ("2026-08-30") counts
 * as the start of that day in local time, so it sorts before anything timed that same
 * day — which is how Home Assistant's own to-do card orders them. A timed one
 * ("2026-08-30T18:00:00+02:00") is the instant it names. No due date at all sorts
 * last, and so does anything unreadable, rather than throwing the lane out of order.
 */
export function dueKey(item) {
  const due = item && item.due;
  if (!due) return Infinity;
  const text = String(due);
  const time = /^\d{4}-\d{2}-\d{2}$/.test(text)
    ? new Date(`${text}T00:00:00`).getTime()
    : new Date(text).getTime();
  return Number.isNaN(time) ? Infinity : time;
}

/*
 * Compare two items by everything a mode sorts on. 0 means "equals": list order decides.
 * `rank` gives an item's priority rank (lower is more urgent); it is the caller's,
 * because only the caller knows whether a lane reads tags at all.
 */
export function compareItems(a, b, mode, rank) {
  if (mode === "priority") {
    const x = rank ? rank(a) : 0;
    const y = rank ? rank(b) : 0;
    if (x !== y) return x < y ? -1 : 1;
  }
  if (mode === "due_date" || mode === "priority") {
    const x = dueKey(a);
    const y = dueKey(b);
    if (x === y) return 0;
    return x < y ? -1 : 1;
  }
  return 0;
}

// The items in display order. Array.prototype.sort is stable, so equals keep list order.
export function sortItems(items, mode, rank) {
  const list = [...(items || [])];
  if (!mode || mode === "manual") return list;
  return list.sort((a, b) => compareItems(a, b, mode, rank));
}

/*
 * Turn a drop on a sorted lane into a `todo/item/move`.
 *
 * `prev` and `next` are the items shown either side of where the item was let go.
 * On a sorted lane the item cannot actually end up there unless one of them is its
 * equal (for `priority`, same priority and same due time) — anywhere else, the sort
 * puts it straight back among its equals. So:
 *
 *   - after `prev`, if `prev` is an equal: previous_uid = prev
 *   - otherwise before `next`, if `next` is an equal: previous_uid = whatever comes
 *     before `next` in the list (null for the top)
 *   - otherwise there is no position to save: { place: false }
 *
 * `list` is the target list in Home Assistant's order, completed items included, since
 * that is the list previous_uid refers to. The dragged item is left out of it.
 */
export function anchorFor(list, item, prev, next, mode, rank) {
  if (prev && compareItems(prev, item, mode, rank) === 0) {
    return { place: true, previousUid: prev.uid };
  }
  if (next && compareItems(next, item, mode, rank) === 0) {
    const rest = list.filter((i) => i.uid !== item.uid);
    const at = rest.findIndex((i) => i.uid === next.uid);
    return { place: true, previousUid: at > 0 ? rest[at - 1].uid : null };
  }
  return { place: false };
}

/*
 * Where the item will be shown if it is dropped on a sorted lane without a position of
 * its own: before the first item that sorts after it. `shown` is the lane's open items
 * in display order, without the dragged one. Returns that item, or null for the end.
 */
export function landingBefore(shown, item, mode, rank) {
  return shown.find((other) => compareItems(item, other, mode, rank) < 0) || null;
}
