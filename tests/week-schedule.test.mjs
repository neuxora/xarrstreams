import assert from "node:assert/strict";
import test from "node:test";
import { groupByLocalDay, topByPopularity } from "../src/lib/week-schedule.ts";

const at = (day, hour, minute = 0) => new Date(2027, 0, day, hour, minute).getTime() / 1000;
const item = (id, airingAt, popularity) => ({ id, airingAt, popularity });

test("jadwal dibagi per hari lokal, urut jam, dengan judul terpopuler di depan", () => {
  const days = groupByLocalDay(
    [
      item(1, at(2, 23, 59), 5),
      item(2, at(2, 0), 9),
      item(3, at(3, 0), 1),
      item(4, at(8, 12), 1),
      item(5, at(9, 0), 1),
      item(6, at(1, 23), 1),
    ],
    new Date(2027, 0, 2, 15)
  );
  assert.equal(days.length, 7);
  assert.deepEqual(days.map((d) => d.items.map((i) => i.id)), [[2, 1], [3], [], [], [], [], [4]]);
  assert.equal(days[0].lead.id, 2);
  assert.equal(days[2].lead, null);
});

test("judul terpopuler dipilih tanpa mengubah urutan jam", () => {
  const list = [item(1, 1, 5), item(2, 2, 1), item(3, 3, 9)];
  assert.deepEqual(topByPopularity(list, 2).map((i) => i.id), [1, 3]);
});
