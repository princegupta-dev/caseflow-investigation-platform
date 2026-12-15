# Redis, background processing and outbox — discussed / future

Redis is a fast data store often used for cache, counters, rate limits and coordination; DB remains authoritative for durable CaseFlow business records. Cache-aside reads DB on miss, fills cache, invalidates on mutation. TTL bounds freshness only when populated and clocks/eviction behavior understood; it isn't strict revocation. Cache stampede, hot keys, cluster hash slot restrictions, failover and eviction are production considerations. BullMQ offers distributed background jobs with retries/delays/concurrency; at-least-once-like retry behavior requires idempotent business handler. Kafka instead supports retention/replay and independent consumer groups. Use the simplest justified tool.

## Transactional outbox
Write business state and outbox row in one database transaction. Relay reads unpublished records, publishes stable event IDs, marks sent. Crash after broker acknowledgement before mark means duplicate publish; downstream idempotency is required. Marking before publish risks loss. Polling and CDC are options. Monitor oldest unsent age, retries, throughput, failures; backoff/quarantine. Outbox is not exactly-once external effects.

Revocation case: transaction revokes role, increments user authz_version, inserts permission-changed event. Consumer invalidates cached policy and handles versions monotonically. Strict authorization must not rely solely on eventually delivered invalidation. See [RBAC](../04-security/RBAC_AND_REVOCATION.md).

No Redis instance, BullMQ worker or outbox table confirmed in CaseFlow. Proposed future experiment: synthetic report notification job with persistent idempotency key; intentionally fail after DB commit and verify no duplicate business result. Then add outbox and kill publisher after send to observe duplicate. 
