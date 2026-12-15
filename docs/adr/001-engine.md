# Decision 1 · topological ordering

Accepted for the local engine.

## Problem

A release spans a database call and a parallel cache lookup. Speeding up the shorter lookup saves nothing until the critical branch changes. Use this offline scheduler to find the tasks whose delay would extend the whole run.

## Decision

Compute earliest finishes in topological order. A task enters the queue once all incoming edges have been processed. Walk the order backwards, subtracting successor durations from successor deadlines. Slack equals the latest finish minus the earliest finish. This avoids enumerating paths.

## Consequences

Time and memory are O(V + E). Inputs may contain up to 100,000 tasks. Unbounded parallelism and zero scheduling overhead are assumed. Equal-cost paths retain the first predecessor seen and the last finishing endpoint. Cycles, missing references and unsafe sums fail the run.

## Validation

120 small random DAGs compare the reported completion time and each task’s slack to exhaustive path enumeration.
