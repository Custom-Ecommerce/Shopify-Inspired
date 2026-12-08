import assert from "node:assert/strict";
import { test } from "node:test";
import { addedRows } from "../lib/new-rows";

test("the first load, a new page and a new filter are not arrivals", () => {
  assert.deepEqual(addedRows(null, ["a", "b"]), []);
  assert.deepEqual(addedRows([], ["a"]), []);
  assert.deepEqual(addedRows(["a", "b"], ["c", "d"]), []);
  assert.deepEqual(addedRows(["a", "b", "c"], ["a"]), []);
  assert.deepEqual(addedRows(["a"], ["a", "b", "c", "d", "e"]), []);
});

test("a row added to the list is marked, also when it pushes the last one off the page", () => {
  assert.deepEqual(addedRows(["a", "b"], ["new", "a", "b"]), ["new"]);
  assert.deepEqual(addedRows(["a", "b", "c"], ["new", "a", "b"]), ["new"]);
  assert.deepEqual(addedRows(["a", "b"], ["a", "b"]), []);
});
