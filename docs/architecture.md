# Execution model

```mermaid
flowchart TD
  A["JSON file or stdin"] --> B["Parse input"]
  B --> C["Validate causal dag input"]
  C --> D["topological ordering"]
  D --> E["forward scheduling"]
  E --> F["reverse slack"]
  C -->|invalid| G["Exit with status 1"]
  F --> H["JSON result"]
```

Compute earliest finishes in topological order. A task enters the queue once all incoming edges have been processed. Walk the order backwards, subtracting successor durations from successor deadlines. Slack equals the latest finish minus the earliest finish. This avoids enumerating paths.

## Operating limits

Time and memory are O(V + E). Inputs may contain up to 100,000 tasks. Unbounded parallelism and zero scheduling overhead are assumed. Equal-cost paths retain the first predecessor seen and the last finishing endpoint. Cycles, missing references and unsafe sums fail the run.
