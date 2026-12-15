# Flink and Kotlin — introduction, deferred

User explicitly postponed Flink/security to continue sessions. Initial conceptual exploration is reconstructed; no Kotlin code, cluster or Flink experiment verified.

## Why stream processing?
Kafka stores events; Flink performs continuous computation. Example: synthetic transaction stream, flag an entity with rolling 60-second activity above threshold. A local Node Map can hold counts/time buckets but crashes lose memory, scaling partitions requires routing and out-of-order events change window results. Flink provides distributed operators, keyed state, windows, event-time handling and checkpoints.

Event time = when event occurred; processing time = when operator sees it. Watermark estimates event-time progress, enables window results despite late events; not proof no older event arrives. Tune allowed lateness and side outputs with business rules. KeyBy routes common key to relevant keyed state; state backend/checkpoint semantics determine recovery. Checkpoints capture consistent processing state, sources resume positions; end-to-end exactly-once requires compatible source/sink and external effect semantics. Backpressure visible as upstream slowdown.

## Minimal mental experiment (reconstructed Node illustration)
```js
const state = new Map();
function onEvent(event) {
  const now = event.at; // assumes nondecreasing event time — intentionally limited
  const recent = (state.get(event.entityId) || [])
    .filter(t => t > now - 60_000);
  recent.push(now);
  state.set(event.entityId, recent);
  if (recent.length >= 3) return {entityId:event.entityId, count:recent.length};
}
```
Crash wipes state; out-of-order event violates assumption; memory key eviction missing; duplicate input increments count. This is a teaching baseline, not production detection or code confirmed executed. Use simulated data.

## Future sequence
Kotlin basics (null safety, data classes, collection transforms, JVM), then local Flink with synthetic Kafka stream, validate/map/enrich/filter, keyBy/window/state, event-time and watermarks, checkpoint/restart, late records, sink idempotency. Test with deterministic events and expected windows; simulate out-of-order/duplicate input and restart. Do not claim streaming experience until hands-on evidence.
