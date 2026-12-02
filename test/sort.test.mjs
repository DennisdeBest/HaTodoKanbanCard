import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { dueKey, sortItems, anchorFor, landingBefore, priorityOf, priorityRank } from "../src/sort.js";

const item = (uid, due) => ({ uid, summary: uid, status: "needs_action", due });
const uids = (items) => items.map((i) => i.uid);

describe("due keys", () => {
  test("no due date sorts after every date", () => {
    assert.equal(dueKey(item("a", null)), Infinity);
    assert.equal(dueKey(item("a", undefined)), Infinity);
    assert.ok(dueKey(item("a", "2999-12-31")) < Infinity);
  });

  test("a date-only due counts as the start of that day, before a timed one", () => {
    assert.ok(dueKey(item("a", "2026-08-30")) < dueKey(item("b", "2026-08-30T09:00:00")));
  });

  test("an unreadable due sorts with the undated rather than throwing", () => {
    assert.equal(dueKey(item("a", "next tuesday")), Infinity);
  });
});

describe("sorting", () => {
  const list = [
    item("none1", null),
    item("late", "2026-09-10"),
    item("soonA", "2026-09-01"),
    item("none2", null),
    item("soonB", "2026-09-01"),
  ];

  test("manual keeps the list's own order", () => {
    assert.deepEqual(uids(sortItems(list, "manual")), uids(list));
  });

  test("due_date puts the soonest first and the undated last", () => {
    assert.deepEqual(uids(sortItems(list, "due_date")), ["soonA", "soonB", "late", "none1", "none2"]);
  });

  test("items due on the same day keep their list order", () => {
    const flipped = [list[4], list[2]];
    assert.deepEqual(uids(sortItems(flipped, "due_date")), ["soonB", "soonA"]);
  });

  test("never sorts the array it was given", () => {
    const copy = [...list];
    sortItems(list, "due_date");
    assert.deepEqual(list, copy);
  });
});

describe("placing a drop on a sorted lane", () => {
  const a1 = item("a1", "2026-09-01");
  const a2 = item("a2", "2026-09-01");
  const b = item("b", "2026-09-05");
  const list = [b, a1, item("done", null), a2];   // list order, not display order

  test("after an equal, it lands right after that equal", () => {
    const moving = item("m", "2026-09-01");
    assert.deepEqual(anchorFor(list, moving, a1, a2, "due_date"), { place: true, previousUid: "a1" });
  });

  test("before an equal with nothing equal above, it lands before that one in the list", () => {
    const moving = item("m", "2026-09-01");
    // display: [m?] a1 a2 b — dropped above a1: previous_uid is what precedes a1 in the list
    assert.deepEqual(anchorFor(list, moving, null, a1, "due_date"), { place: true, previousUid: "b" });
  });

  test("before an equal that heads the list, previous_uid is null (the top)", () => {
    const moving = item("m", "2026-09-05");
    assert.deepEqual(anchorFor(list, moving, a2, b, "due_date"), { place: true, previousUid: null });
  });

  test("the dragged item is not counted as what precedes the equal", () => {
    const moving = item("m", "2026-09-01");
    const withIt = [moving, a1, a2];
    assert.deepEqual(anchorFor(withIt, moving, null, a1, "due_date"), { place: true, previousUid: null });
  });

  test("between items it is not equal to, there is no position to save", () => {
    const moving = item("m", "2026-09-03");
    assert.deepEqual(anchorFor(list, moving, a2, b, "due_date"), { place: false });
  });

  test("its sorted place is before the first item that sorts after it", () => {
    const shown = [a1, a2, b];
    assert.equal(landingBefore(shown, item("m", "2026-09-01"), "due_date").uid, "b");
    assert.equal(landingBefore(shown, item("m", "2026-08-01"), "due_date").uid, "a1");
    assert.equal(landingBefore(shown, item("m", null), "due_date"), null);
  });
});

describe("priorities", () => {
  const P = ["urgent", "high", "normal", "low"];

  test("an item takes the most urgent of its priority tags", () => {
    assert.equal(priorityOf(["low", "x", "high"], P), "high");
    assert.equal(priorityOf(["x"], P), null);
  });

  test("untagged items rank where `normal` sits", () => {
    assert.equal(priorityRank([], P), 2);
    assert.ok(priorityRank(["high"], P) < priorityRank([], P));
    assert.ok(priorityRank([], P) < priorityRank(["low"], P));
  });

  test("without `normal`, untagged items rank after every priority", () => {
    assert.equal(priorityRank([], ["urgent", "high", "low"]), 3);
    assert.ok(priorityRank(["low"], ["urgent", "high", "low"]) < priorityRank([], ["urgent", "high", "low"]));
  });

  test("sorting by priority, then due date, then list order", () => {
    const tagged = (uid, tags, due) => ({ ...item(uid, due), tags });
    const list = [
      tagged("plain-late", [], "2026-09-10"),
      tagged("low", ["low"], "2026-08-01"),
      tagged("high-undated", ["high"], null),
      tagged("plain-soon", [], "2026-09-01"),
      tagged("high-soon", ["high"], "2026-09-01"),
      tagged("urgent", ["urgent"], null),
      tagged("plain-soon2", [], "2026-09-01"),
    ];
    const rank = (i) => priorityRank(i.tags, P);
    assert.deepEqual(uids(sortItems(list, "priority", rank)),
      ["urgent", "high-soon", "high-undated", "plain-soon", "plain-soon2", "plain-late", "low"]);
  });

  test("with no ranking, priority sorts by due date alone", () => {
    const list = [item("b", "2026-09-02"), item("a", "2026-09-01")];
    assert.deepEqual(uids(sortItems(list, "priority", null)), ["a", "b"]);
  });

  test("a drop is placed only among items of the same priority and due time", () => {
    const rank = (i) => priorityRank(i.tags || [], P);
    const hi = { ...item("hi", "2026-09-01"), tags: ["high"] };
    const plain = item("plain", "2026-09-01");
    const moving = { ...item("m", "2026-09-01"), tags: ["high"] };
    assert.deepEqual(anchorFor([hi, plain], moving, hi, plain, "priority", rank),
      { place: true, previousUid: "hi" });
    assert.deepEqual(anchorFor([hi, plain], { ...moving, tags: [] }, null, hi, "priority", rank),
      { place: false });
  });
});
