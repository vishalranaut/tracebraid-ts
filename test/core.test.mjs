import { test } from "node:test";
import assert from "node:assert/strict";
import { solve } from "../src/index.ts";
import example from "../example.json" with { type: "json" };

test("fork and join charge only the longer branch", () => {
  const r = solve(example);
  assert.equal(r.duration, 11);
  assert.deepEqual(r.path, ["api", "db", "reply"]);
  assert.deepEqual(
    r.timing.map((t) => t.slack),
    [0, 0, 5, 0],
  );
});
test("zero-duration ties and empty schedules", () => {
  assert.equal(solve({ tasks: [] }).duration, 0);
  assert.deepEqual(
    solve({
      tasks: example.tasks.map((t) => ({ ...t, duration: 0 })),
    }).timing.map((t) => t.slack),
    [0, 0, 0, 0],
  );
});
test("invalid graphs and integer overflow fail before returning a result", () => {
  const [a, b] = example.tasks;
  for (const tasks of [
    [a, a],
    [b],
    [{ ...a, needs: ["api"] }],
    [a, { ...b, needs: ["api", "api"] }],
    [{ ...a, duration: -1 }],
    [a, { ...b, duration: Number.MAX_SAFE_INTEGER }],
  ])
    assert.throws(() => solve({ tasks }));
});
test("120 random DAGs match exhaustive paths, including through-task slack", () => {
  let seed = 41;
  const rand = (n) => (seed = (seed * 16807) % 2147483647) % n;
  for (let run = 0; run < 120; run++) {
    const tasks = Array.from({ length: 1 + rand(9) }, (_, i) => ({
      id: String(i),
      duration: rand(12),
      needs: Array.from({ length: i }, (_, j) => String(j)).filter(
        () => rand(3) === 0,
      ),
    }));
    const sums = [];
    function visit(i, cost, chain) {
      const path = [i, ...chain];
      const total = cost + tasks[i].duration;
      sums.push([total, path]);
      for (const j of tasks[i].needs) visit(+j, total, path);
    }
    tasks.forEach((_, i) => visit(i, 0, []));
    const expected = Math.max(...sums.map((x) => x[0]));
    const actual = solve({ tasks: [...tasks].reverse() });
    assert.equal(actual.duration, expected);
    for (const t of actual.timing) {
      const through = sums.filter((x) => x[1].includes(+t.id)).map((x) => x[0]);
      assert.equal(t.slack, expected - Math.max(...through));
    }
  }
});
