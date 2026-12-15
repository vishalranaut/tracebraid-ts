# tracebraid-ts

A release spans a database call and a parallel cache lookup. Speeding up the shorter lookup saves nothing until the critical branch changes. Use this offline scheduler to find the tasks whose delay would extend the whole run.

## Try the example

Use Node.js 24.12 or newer. There are no runtime dependencies. Run these commands from this directory.

```sh
node src/cli.mjs example.json
node --test
node bench.mjs
```

The command also accepts JSON on stdin using `node src/cli.mjs -`. Invalid input produces a diagnostic on stderr and exit code 1.

## Development checks

Run `npm ci --ignore-scripts` and then `npm run check` to verify source formatting, strict TypeScript and all tests. Development tool versions are locked in package-lock.json.

## Input

Give each task a unique string id, a nonnegative safe integer duration and a list of prerequisite ids. Use the same time unit for every task. Split nested spans into exclusive intervals before scheduling.

[Sample input](example.json) · [Typed API](src/index.ts)

```ts
import { solve } from "./src/index.ts"
import sample from "./example.json" with { type: "json" }
console.log(solve(sample))
```

## Reading the result

The sample takes 11 time units. The path goes through api, db and reply. The parallel cache task has 5 units of slack. All zero-slack tasks are critical even if the example path selects only one branch.

```json
{
  "duration": 11,
  "path": [
    "api",
    "db",
    "reply"
  ],
  "timing": [
    {
      "id": "api",
      "start": 0,
      "finish": 2,
      "slack": 0
    },
    {
      "id": "db",
      "start": 2,
      "finish": 10,
      "slack": 0
    },
    {
      "id": "cache",
      "start": 2,
      "finish": 5,
      "slack": 5
    },
    {
      "id": "reply",
      "start": 10,
      "finish": 11,
      "slack": 0
    }
  ]
}
```

## Design

Compute earliest finishes in topological order. A task enters the queue once all incoming edges have been processed. Walk the order backwards, subtracting successor durations from successor deadlines. Slack equals the latest finish minus the earliest finish. This avoids enumerating paths.

[Architecture](docs/architecture.md) · [Decision record](docs/adr/001-engine.md)

## Test and benchmark

120 small random DAGs compare the reported completion time and each task’s slack to exhaustive path enumeration. See [tests](test/core.test.mjs). The benchmark times 1500 sequential tasks after eight warm-up calls. The [local run](validation.json) records the machine, runtime, iteration count, median and p95. Parsing and file I/O are excluded. This is one local measurement.

## Limits and next step

Time and memory are O(V + E). Inputs may contain up to 100,000 tasks. Unbounded parallelism and zero scheduling overhead are assumed. Equal-cost paths retain the first predecessor seen and the last finishing endpoint. Cycles, missing references and unsafe sums fail the run.

Next step — Import exclusive span segments.

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Apache 2.0](LICENSE)
