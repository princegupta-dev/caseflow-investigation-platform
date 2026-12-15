# Session 1 — Apache Kafka

**Evidence:** initial interview tutorial requested and discussed; no independent quiz answer or executed Kafka lab supplied. Learning. Snippets below reconstructed from the concept/lab description, not guaranteed exact previous code.

## Mental model and internals
Kafka is a durable partitioned append-only event log, not just a work queue. Like multiple numbered notebooks: each partition records ordered entries; consumer groups hold independent bookmarks. Brokers host partitions; topics name streams. Offset is a position within a partition, not global ID. Retention allows multiple independent consumer groups and replay even after processing. Compaction can retain latest record per key under its policy; not the same as guaranteed full history.

Producer key chooses partition using configured partitioner; events for same key typically land in same partition so ordering is partition-local. A hot key creates a hotspot; raising partition count may alter key mapping/order across migration. Consumer group assigns each partition to at most one active member at a time; 12 partitions allow at most 12 concurrent partition owners in one group (additional groups can read independently). More consumer instances than partitions may idle. Rebalances reassign partitions; lag = difference between log end and committed/processed position, observe lag age and throughput. Offsets are checkpoints; committing doesn't delete records. Brokers use sequential log append, OS cache, batches and compression for throughput.

Replication: leader accepts partition writes, followers replicate; ISR are replicas sufficiently caught up. With replication factor 3, min.insync.replicas=2 and acks=all, leader waits for current ISR acknowledgments and rejects writes if insufficient ISR. Trade durability vs availability. Not every consumer read is replicated state; acks=all isn't protection from all failures. Configure appropriately for production.

## Delivery guarantees
At-most-once: commit before processing; crash can lose work. At-least-once: process then commit; crash after DB side effect before offset commit means replay. Exactly-once Kafka transactions can coordinate Kafka reads/writes/offsets; external DB side effects need their own consistency strategy. Idempotent producer prevents certain retry duplicates within producer protocol, not all business duplication.
For business events: stable event_id, transactional deduplication record with business write (unique constraint), commit DB then offset. Duplicate same event becomes no-op but acknowledge after success. Outbox atomically stores domain mutation + event intent; relay publishes at least once; consumers dedupe. No distributed transaction magically links PostgreSQL to Kafka.

## Production failure scenarios
| Scenario | Response/trade-off |
|---|---|
| consumer crash after DB commit | replay, idempotent transactional handler |
| partition leader fails | election/replication, retries, observe ISR |
| slow downstream | bounded concurrency, backpressure, lag alerts |
| poison event | classify permanent vs transient, bounded retry and DLQ/quarantine with safe metadata and operator replay |
| hot partition | evaluate key distribution; partition strategy vs order |
| consumer rebalance | group assignment changes; allow in-flight work and commits handled safely |
| schema incompatibility | versioned contracts, compatibility checks, tolerant consumers |
| replay historical events | idempotency and event versions, isolated test group, avoid real external side effects |

Retry with bounded exponential backoff/jitter; retry topic may break original order. TLS/SASL/ACLs, least privilege by topic/group, redact sensitive event payloads. Use synthetic lab only.

## Minimal Node.js lab (reconstructed; no execution proof)
Earlier tutorial used Docker apache/kafka:3.9.1 and KafkaJS admin.js, producer.js, consumer.js; exact Compose and original scripts unavailable. Example assumes a configured local broker at localhost:9092 and installed kafkajs:
```js
// admin.js
const { Kafka } = require('kafkajs');
const kafka = new Kafka({clientId:'caseflow-lab', brokers:['localhost:9092']});
(async () => {
  const admin = kafka.admin();
  await admin.connect();
  await admin.createTopics({topics:[{topic:'case-events',numPartitions:3,replicationFactor:1}]});
  await admin.disconnect();
})().catch(console.error);
```
```js
// producer.js (same Kafka config)
const { Kafka } = require('kafkajs');
const kafka = new Kafka({clientId:'caseflow-lab', brokers:['localhost:9092']});
(async () => {
  const producer = kafka.producer();
  await producer.connect();
  await producer.send({topic:'case-events',messages:[
    {key:'case-1',value:JSON.stringify({eventId:'e1',type:'CASE_OPENED'})},
    {key:'case-1',value:JSON.stringify({eventId:'e2',type:'CASE_REVIEWED'})}
  ]});
  await producer.disconnect();
})().catch(console.error);
```
```js
// consumer.js
const { Kafka } = require('kafkajs');
const kafka = new Kafka({clientId:'caseflow-lab', brokers:['localhost:9092']});
(async () => {
  const consumer = kafka.consumer({groupId:process.env.GROUP || 'lab'});
  await consumer.connect();
  await consumer.subscribe({topic:'case-events',fromBeginning:true});
  await consumer.run({eachMessage:async ({topic,partition,message}) => {
    console.log(topic,partition,message.offset,message.key.toString(),message.value.toString());
  }});
})().catch(console.error);
```
Default consumer auto-commit behavior in this demo is not a durable external side-effect strategy. Start broker then topic, run producer and two consumers with same group, then different group; observe partition assignment and replay. fromBeginning only applies when no valid group offset. Stop/restart and observe retained offsets. Explicitly test crash between DB mutation and offset commit later with controlled manual acknowledgement. Demo broker replication factor 1 is not production.

## Senior prompts
Why Kafka vs BullMQ? Why 12 partitions/15 consumers? How ensure per-case order? What if DB write succeeds and process dies? What is ISR? How handle a slow/poison record, rebalance, replay and version compatibility? Design outbox and deduplication. No completed tests yet.
