# **Milestone 5.11 — PostgreSQL Indexing and Query Optimization**

**Project:** CaseFlow Investigation Platform\
**Estimated duration:** 5–7 hours, including practical experiments\
**Learning approach:** First principles → database internals → experiments → production implementation → interview assessment.

Prince, you already have experience with database optimization, composite indexes and resolving inefficient queries in your production projects.

This milestone is about moving beyond simply knowing how to create an index. You should be able to explain **why PostgreSQL chooses a particular execution plan, why an index sometimes makes a query slower, and how to diagnose database performance problems independently.**

## **1. What we will learn**

| Challenge | Engineering concept                             |
| --------- | ----------------------------------------------- |
| 5.11.1    | Disk pages, heap storage and database indexes   |
| 5.11.2    | B-tree internals, page splits and UUID indexing |
| 5.11.3    | Query execution plans and `EXPLAIN ANALYZE`     |
| 5.11.4    | Cardinality, selectivity and planner statistics |
| 5.11.5    | Sequential, index and bitmap scans              |
| 5.11.6    | Composite indexes and column ordering           |
| 5.11.7    | Partial indexes                                 |
| 5.11.8    | Covering indexes and index-only scans           |
| 5.11.9    | Expression indexes and SARGability              |
| 5.11.10   | OFFSET vs cursor-based pagination               |
| 5.11.11   | Join optimization and PostgreSQL index types    |
| 5.11.12   | Production performance diagnostics              |

Our practical objective is to optimize the CaseFlow investigation search and dashboard queries against **300,000 synthetic investigation records**.

# **Part 1 — Why do database indexes exist?**

## **5.11.1 — Understanding storage from first principles**

Suppose our investigations table contains one million records.

```sql
SELECT *
FROM investigations
WHERE case_number = 'CF-500001';
```

Without a suitable index, PostgreSQL may need to examine the entire table.

But before understanding an index, you must understand how a database stores information.

### **PostgreSQL storage hierarchy**

**PostgreSQL Database**

**Investigations table**

Heap storage

Page 1

Usually 8 KB

Page 2

Usually 8 KB

Page 3

Usually 8 KB

Each page can contain multiple tuple versions. The standard PostgreSQL page size is 8 KB, although it can differ in custom builds.

PostgreSQL does not normally read one database row directly from disk in isolation.

It accesses data through pages, which may already be present in its shared buffer cache or the operating system's filesystem cache.

You can inspect the page size:

```sql
SHOW block_size;
```

Expected on a standard PostgreSQL installation:

```plaintext
8192
```

### **The expensive part**

When searching a large table, PostgreSQL may incur costs associated with:

- Reading pages.
- Evaluating predicates against tuples.
- Checking MVCC visibility.
- Sorting results.
- Fetching additional data pages.

Indexes help PostgreSQL avoid unnecessary work.

**An index is an additional data structure that provides an efficient access path to information stored in a table.**

# **Part 2 — B-tree internals**

## **5.11.2 — Why does PostgreSQL use B-trees?**

Imagine searching for a particular word in a dictionary.

You do not start at the first page and examine every word.

You jump toward the expected alphabetical location, repeatedly narrowing your search.

A B-tree follows a similar hierarchy.

### **Interactive B-tree lookup**

Select a target key and observe the search path.

15356585

Search path: root 50 → internal node 75 → leaf containing 65.

Conceptual diagram. Real PostgreSQL B-tree pages usually contain many more entries and additional internal metadata.

B-trees remain balanced and typically have a high branching factor.

This means that a tree containing millions of index entries can still have relatively few levels.

PostgreSQL's B-tree implementation supports ordered searches, range conditions and equality conditions.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.postgresql.org&sz=32)

postgresql.org

### **Does an index store the entire row?**

Normally, a B-tree index contains indexed key values and information identifying corresponding heap tuples.

A tuple identifier generally identifies:

- The heap block number.
- The item position within that block.

**B-tree index entry**

case_number

`CF-500001`

Tuple identifier

`(840, 12)`

**Heap block 840 — Item 12**

The heap tuple contains the investigation data.

That is why a normal Index Scan may involve both index-page access and heap-page access.

## **Why B-tree instead of a binary search tree?**

| Binary search tree                            | B-tree                               |
| --------------------------------------------- | ------------------------------------ |
| Typically two children per node               | Many children per internal page      |
| Potentially more tree levels                  | Usually a shallow tree               |
| Common in memory-based data structures        | Well suited to page-oriented storage |
| Can become unbalanced without balancing logic | Maintains a balanced hierarchy       |

### **Logarithmic search**

The idealized B-tree traversal cost is logarithmic in the number of entries.

However, real query performance also depends on:

- Number of matching rows.
- Cache availability.
- Heap fetches.
- MVCC visibility.
- Sorting and additional query operations.

A B-tree index does not guarantee logarithmic total execution time for every query.

## **Page splits**

What happens when a leaf page becomes full?

Existing leaf page is full

10

20

30

40

50

Insert 35

Leaf A

**10 · 20 · 30**

Leaf B

**35 · 40 · 50**

A split creates another page and updates tree routing information. Actual split placement depends on PostgreSQL's implementation.

Page splits require additional work and may increase index storage and write amplification.

This connects directly to our UUID vs BIGINT discussion:

- Sequential BIGINT values tend to concentrate insertions near one end of the index.
- Random UUIDv4 values distribute insertions throughout the index.
- Random insertions can reduce cache locality and lead to more scattered page activity.
- Time-ordered UUIDs can improve insertion locality.

Neither UUID nor BIGINT is universally superior. The decision depends on the workload, identifier requirements and data-distribution strategy.

# **Part 3 — Create our PostgreSQL performance laboratory**

## **5.11.3 — Generate 300,000 investigation records**

You cannot properly understand query optimization by testing queries against a table containing ten records.

We need a meaningful dataset with uneven data distributions.

Connect to our isolated laboratory database:

```bash
docker exec -it caseflow-postgres \
  psql -U caseflow_user -d caseflow_orm_lab
```

Verify:

```sql
SELECT current_database();
```

Create a separate schema:

```sql
CREATE SCHEMA IF NOT EXISTS performance_lab;
```

Create the experimental table:

```sql
CREATE TABLE performance_lab.investigations (
    id BIGINT PRIMARY KEY,
    case_number VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(30) NOT NULL,
    created_by BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);
```

We are deliberately using a simplified schema with only the primary-key index initially.

Generate the records:

```sql
INSERT INTO performance_lab.investigations (
    id,
    case_number,
    title,
    description,
    status,
    created_by,
    created_at
)
SELECT
    n,
    'CF-' || n,
    'Investigation ' || n,
    repeat(md5(n::text), 5),

    CASE
        WHEN n % 100 = 0 THEN 'UNDER_REVIEW'
        WHEN n % 100 <= 70 THEN 'CLOSED'
        WHEN n % 100 <= 80 THEN 'OPEN'
        ELSE 'IN_PROGRESS'
    END,

    (n % 97) + 1,

    TIMESTAMPTZ '2026-01-01 00:00:00+00'
        + n * INTERVAL '1 minute'

FROM generate_series(1, 300000) AS n;
```

Update PostgreSQL statistics:

```sql
ANALYZE performance_lab.investigations;
```

Verify the data:

```sql
SELECT status, COUNT(*)
FROM performance_lab.investigations
GROUP BY status;
```

### **Synthetic CaseFlow dataset**

# **300,000 investigations**

060,000120,000180,000240,000ClosedIn progressOpenUnder review

Expected distribution from the deterministic SQL generator, not measured production data.

Check the storage consumed:

```sql
SELECT
    pg_size_pretty(
        pg_relation_size('performance_lab.investigations')
    ) AS table_size,

    pg_size_pretty(
        pg_indexes_size('performance_lab.investigations')
    ) AS index_size,

    pg_size_pretty(
        pg_total_relation_size('performance_lab.investigations')
    ) AS total_size;
```

Record the initial sizes. We will compare them after adding indexes.

# **Part 4 — Understand EXPLAIN ANALYZE**

## **5.11.4 — How does PostgreSQL execute a query?**

When Node.js sends a SQL query, PostgreSQL does not simply execute it line by line in the order you wrote it.

**SQL Query**

Received from the application

**Parser and analyzer**

Syntax, relations, columns and semantic validation

**Rewriter**

Applies relevant query rewrite rules

**Query planner and optimizer**

Evaluates access paths, join methods and estimated costs

**Executor**

Runs the selected query plan and returns results

### **Our first experiment**

```sql
EXPLAIN ANALYZE
SELECT *
FROM performance_lab.investigations
WHERE case_number = 'CF-150000';
```

You should observe a sequential scan or a parallel sequential-scan plan.

Now execute:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT *
FROM performance_lab.investigations
WHERE case_number = 'CF-150000';
```

### **What does each instruction mean?**

| Instruction | Responsibility                                               |
| ----------- | ------------------------------------------------------------ |
| `EXPLAIN`   | Show the estimated execution plan                            |
| `ANALYZE`   | Actually execute the query and capture execution information |
| `BUFFERS`   | Display buffer-access information                            |

The PostgreSQL documentation describes how these measurements help compare estimated query costs with actual execution behavior.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.postgresql.org&sz=32)

postgresql.org

### **How to read an execution plan**

Here is an illustrative plan structure:

```plaintext
Seq Scan on investigations
  (cost=0.00..12000.00 rows=1 width=240)
  (actual time=15.00..35.00 rows=1 loops=1)

  Filter: (case_number = 'CF-150000')
  Rows Removed by Filter: 299999

Planning Time: 0.15 ms
Execution Time: 35.10 ms
```

These numbers are examples, not benchmark results from your MacBook.

| Field                    | Meaning                                                           |
| ------------------------ | ----------------------------------------------------------------- |
| `cost`                   | Estimated startup and total execution costs in planner cost units |
| Estimated `rows`         | Expected rows produced by the plan node                           |
| `width`                  | Estimated average output-row width in bytes                       |
| `actual time`            | Observed startup and total time in milliseconds                   |
| Actual `rows`            | Observed rows produced, averaged per loop                         |
| `loops`                  | Number of executions of the plan node                             |
| `Rows Removed by Filter` | Rows examined but rejected by a filter                            |
| `Planning Time`          | Time spent planning                                               |
| `Execution Time`         | Time spent executing the statement                                |

**Important:** Planner cost is not measured in milliseconds.

### **Buffer statistics**

```plaintext
Buffers: shared hit=800 read=200
```

This means:

- 800 shared-buffer block accesses found the blocks already cached in PostgreSQL.
- 200 block accesses required reading blocks into shared buffers.

A `shared read` does not necessarily mean a physical disk read because the operating system may also have cached that block.

### **Safety consideration**

`EXPLAIN ANALYZE` actually executes the statement.

Be especially careful when using it with `UPDATE`, `DELETE` or `INSERT`, and do not run expensive production queries without considering their impact.

# **Part 5 — Create our first index**

## **5.11.5 — Sequential Scan vs Index Scan**

Create a B-tree index:

```sql
CREATE INDEX idx_investigations_case_number
ON performance_lab.investigations(case_number);
```

Run the original query again:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT *
FROM performance_lab.investigations
WHERE case_number = 'CF-150000';
```

Expected plan shape:

```plaintext
Index Scan using idx_investigations_case_number
  on investigations

  Index Cond: (case_number = 'CF-150000')
```

Compare the logic:

### **Sequential Scan**

Examines table pages and evaluates the search predicate.

### **Index Scan**

Uses the index to locate relevant heap tuples.

Do not claim a particular speed improvement until you have measured it.

### **Your experiment record**

| Metric                 | Before index  | After index   |
| ---------------------- | ------------- | ------------- |
| Execution plan         | Record result | Record result |
| Planning time          | Record result | Record result |
| Execution time         | Record result | Record result |
| Shared buffer accesses | Record result | Record result |
| Rows removed by filter | Record result | Record result |
| Index storage          | Record result | Record result |

### **Query performance improvement calculator**

Replace the illustrative values with your actual measurements.

Before (ms)

After (ms)

Speedup

# **350.00×**

Latency reduction

# **99.71%**

BeforeAfter

For fairer comparisons, run each query multiple times and distinguish warm-cache performance from initial execution.

# **Part 6 — Cardinality and selectivity**

## **5.11.6 — Why does PostgreSQL sometimes ignore our index?**

Suppose we add:

```sql
CREATE INDEX idx_investigations_status
ON performance_lab.investigations(status);
```

Now consider:

```sql
SELECT *
FROM performance_lab.investigations
WHERE status = 'CLOSED';
```

We have 210,000 closed investigations.

That is 70% of our entire table.

Would using the index necessarily be faster?

Often, no.

PostgreSQL would have to retrieve a large number of index entries and potentially many heap pages.

A sequential scan may be cheaper.

### **Cardinality**

In the context of column statistics, cardinality describes the number of distinct values.

| Column      | Distinct values in our dataset |
| ----------- | ------------------------------ |
| id          | 300,000                        |
| case_number | 300,000                        |
| created_by  | 97                             |
| status      | 4                              |

In query planning, cardinality can also mean the estimated number of rows produced by an operation.

### **Selectivity**

Selectivity describes the fraction of records matching a predicate.

For example:

```plaintext
status = UNDER_REVIEW

3,000 / 300,000 = 1%
```

A predicate matching a small fraction of records is commonly called highly selective.

### **Index selectivity experiment**

CLOSED — 70%

IN_PROGRESS — 19%

OPEN — 10%

UNDER_REVIEW — 1%

Matching rows

# **3,000**

Matching fraction

# **1%**

An index or bitmap scan becomes a stronger candidate because few rows match.

Actual plan selection depends on statistics, physical row distribution, projected columns, ordering, LIMIT and planner costs.

### **Practical experiment**

Run both queries:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT *
FROM performance_lab.investigations
WHERE status = 'CLOSED';
```

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT *
FROM performance_lab.investigations
WHERE status = 'UNDER_REVIEW';
```

Observe whether PostgreSQL chooses different access paths.

**Never assume that every indexed column must use an index.**

## **How does PostgreSQL know how many rows might match?**

PostgreSQL collects table and column statistics through `ANALYZE` and automatic maintenance.

Inspect them:

```sql
SELECT
    attname,
    n_distinct,
    most_common_vals,
    most_common_freqs,
    correlation
FROM pg_stats
WHERE schemaname = 'performance_lab'
  AND tablename = 'investigations';
```

The planner uses statistics such as distinct-value estimates, common-value frequencies, histograms and physical-order correlation to estimate execution costs.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.postgresql.org&sz=32)

postgresql.org

When planner estimates differ substantially from actual results, investigate:

- Stale statistics.
- Skewed data distribution.
- Correlated filter columns.
- Insufficient statistics detail.

PostgreSQL also supports extended statistics for certain multi-column relationships.

# **Part 7 — Types of database scans**

## **5.11.7 — Understand the four major scan types**

Sequential Scan

Read the table and evaluate predicates.

Index Scan

Traverse the index and fetch matching heap tuples.

Bitmap Heap Scan

Collect matching tuple locations, then visit relevant heap pages.

Index-Only Scan

Return indexed data while avoiding heap visits when visibility permits.

### **Why do we need Bitmap Heap Scan?**

Suppose 3,000 matching rows are scattered throughout a large table.

A normal Index Scan might visit heap pages repeatedly in index order.

A Bitmap Index Scan can first identify matching tuple locations. A Bitmap Heap Scan then visits the relevant heap pages in physical order, potentially reducing scattered page accesses.

PostgreSQL can also combine bitmap results from multiple indexes using bitmap AND and OR operations.

This is why PostgreSQL sometimes chooses:

```plaintext
Bitmap Heap Scan on investigations
  Recheck Cond: (...)

  -> Bitmap Index Scan
       Index Cond: (...)
```

A senior engineer should not automatically consider a Bitmap Heap Scan inferior to an Index Scan.

# **Part 8 — Composite indexes**

## **5.11.8 — How should we decide index column order?**

Our CaseFlow dashboard needs to retrieve recent investigations created by a particular user and having a particular status.

```sql
SELECT id, title, created_at
FROM performance_lab.investigations
WHERE created_by = 42
  AND status = 'UNDER_REVIEW'
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

We could create independent indexes on each column.

But a composite index may better support the entire query.

```sql
CREATE INDEX idx_investigations_dashboard
ON performance_lab.investigations (
    created_by,
    status,
    created_at DESC,
    id DESC
);
```

### **How is a composite index organized?**

Think of sorting an Excel table by multiple columns.

First sort by `created_by`, then `status`, then creation date.

### **Composite index ordering**

Index: (created_by, status, created_at DESC)

| created_by | status       | created_at |
| ---------- | ------------ | ---------- |
| 41         | OPEN         | Dec 10     |
| 41         | OPEN         | Dec 08     |
| 41         | UNDER_REVIEW | Dec 07     |
| 42         | OPEN         | Dec 12     |
| 42         | UNDER_REVIEW | Dec 14     |
| 42         | UNDER_REVIEW | Dec 11     |
| 42         | UNDER_REVIEW | Dec 09     |
| 43         | CLOSED       | Dec 15     |

The highlighted entries form a contiguous ordered group for the dashboard query.

### **The leftmost-prefix principle**

Consider:

```sql
CREATE INDEX idx_example
ON users (department_id, status, created_at);
```

### **Composite index simulator**

Position 1

department_id

Position 2

status

Position 3

created_at

WHERE department_id = 10

WHERE department_id = 10 AND status = 'active'

WHERE status = 'active'

WHERE created_at >= '2026-01-01'

WHERE department_id = 10 AND created_at >= '2026-01-01'

Strong

Both leading columns are constrained, narrowing the scan range.

For PostgreSQL 17, equality conditions on leading B-tree index columns, followed by a range condition on the next column, are particularly effective at limiting the index portion scanned.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.postgresql.org&sz=32)

postgresql.org

This does not mean PostgreSQL can never use a composite index when a leading column is missing. It means the access path may be considerably less efficient.

### **Is putting the most selective column first always best?**

No.

Index design depends on the entire query workload:

- Equality predicates.
- Range predicates.
- Ordering requirements.
- Whether queries omit particular columns.
- Frequency of each query.
- Number of rows returned.

There is no universally optimal column order independent of the queries.

### **Practical challenge**

Run the dashboard query with:

```sql
EXPLAIN (ANALYZE, BUFFERS)
```

Compare its plan before and after introducing the composite index.

Pay attention to whether PostgreSQL avoids a separate `Sort` operation.

# **Part 9 — Partial indexes**

## **5.11.9 — Why index records we rarely query?**

Suppose the supervisor dashboard only retrieves investigations under review.

Only 1% of the investigations have that status.

We could create an index covering every record, but that may be unnecessary.

```sql
CREATE INDEX idx_investigations_under_review
ON performance_lab.investigations (
    created_by,
    created_at DESC,
    id DESC
)
WHERE status = 'UNDER_REVIEW';
```

Full dashboard index

# **300,000**

Eligible table rows

Partial index

# **3,000**

Eligible table rows

1%

Potential benefits:

- Less index storage.
- Less maintenance for changes that do not affect index membership.
- Better cache utilization.
- Efficient retrieval for the targeted query.

The planner must be able to establish that the query's conditions imply the partial-index predicate. Parameterized queries using generic plans can sometimes prevent that determination.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.postgresql.org&sz=32)

postgresql.org

This is particularly relevant when using ORM-generated queries.

### **Connect with Milestone 5.5**

Remember our historical RBAC assignments?

```sql
CREATE UNIQUE INDEX uq_active_user_role
ON user_roles (user_id, role_id)
WHERE revoked_at IS NULL;
```

This is a partial unique index.

It solves both a data-integrity problem and potentially an access-path problem for active role assignments.

### **Compare actual index sizes**

```sql
SELECT
    indexrelname,
    pg_size_pretty(
        pg_relation_size(indexrelid)
    ) AS index_size
FROM pg_stat_user_indexes
WHERE schemaname = 'performance_lab'
  AND relname = 'investigations';
```

Do not assume the partial index will be exactly 100 times smaller. Additional index structures and page utilization influence its actual size.

# **Part 10 — Covering indexes and index-only scans**

## **5.11.10 — Can PostgreSQL return data without retrieving the complete table row?**

Consider:

```sql
SELECT id, title, created_at
FROM performance_lab.investigations
WHERE created_by = 42
  AND status = 'UNDER_REVIEW'
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

Our existing composite index does not contain `title`.

PostgreSQL may need to access the heap to retrieve it.

We can design a covering index:

```sql
CREATE INDEX idx_investigations_review_covering
ON performance_lab.investigations (
    created_by,
    created_at DESC,
    id DESC
)
INCLUDE (title)
WHERE status = 'UNDER_REVIEW';
```

**Search and ordering keys**

`created_by, created_at, id`

**Included payload**

`title`

Available for retrieval, but not part of the index search-key ordering.

**Query result can be satisfied from index data**

However, remember MVCC from our previous milestone.

PostgreSQL must still verify that the data is visible to the current transaction.

### **What is a visibility map?**

The visibility map helps PostgreSQL identify heap pages whose tuples are known to be visible to all relevant transactions.

When the required columns are available in the index and the associated heap pages are marked all-visible, heap visits can be avoided.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.postgresql.org&sz=32)

postgresql.org

Run this outside an explicit transaction:

```sql
VACUUM (ANALYZE)
performance_lab.investigations;
```

Then execute the dashboard query with `EXPLAIN (ANALYZE, BUFFERS)`.

Look for:

```plaintext
Index Only Scan

Heap Fetches: 0
```

Zero heap fetches are possible in our stable laboratory dataset, but not guaranteed.

This is why an index-only scan on a frequently updated production table may still perform heap fetches.

### **Why not include every table column?**

Because that would:

- Increase index size.
- Increase write amplification.
- Reduce cache efficiency.
- Potentially introduce index tuple-size limitations.
- Interfere with some heap-only update opportunities.

Create covering indexes for important, stable access patterns—not every possible API response.

Also note that our laboratory now contains alternative indexes. The planner may select one of the existing alternatives rather than the newest index. Compare them individually by removing superseded experimental indexes when necessary, only inside `performance_lab`.

# **Part 11 — SARGability and expression indexes**

## **Why can applying a function prevent efficient index usage?**

Imagine CaseFlow needs to search for investigations on a particular calendar date.

```sql
SELECT *
FROM performance_lab.investigations
WHERE DATE(created_at) = '2026-03-01';
```

Create an index:

```sql
CREATE INDEX idx_investigations_created_at
ON performance_lab.investigations(created_at);
```

Will PostgreSQL efficiently use that index for the date expression?

Generally, the ordinary index on `created_at` does not directly provide a matching index condition for `DATE(created_at)`.

### **Better approach**

```sql
SELECT *
FROM performance_lab.investigations
WHERE created_at >=
      TIMESTAMPTZ '2026-03-01 00:00:00+00'
  AND created_at <
      TIMESTAMPTZ '2026-03-02 00:00:00+00';
```

This creates an explicit searchable range on the original indexed column.

The example uses a UTC calendar day. For an Indian business-day filter, calculate the equivalent UTC boundaries for the requested Asia/Kolkata date.

### **Common query improvements**

| Less index-friendly expression       | Preferred approach                    |
| ------------------------------------ | ------------------------------------- |
| `DATE(created_at) = ...`             | Timestamp range                       |
| `LOWER(email) = ...`                 | Matching expression index             |
| `amount + 10 = 100`                  | `amount = 90`                         |
| `LIKE '%fraud%'`                     | Consider a trigram or full-text index |
| Unnecessary casts on indexed columns | Match parameter and column types      |

### **Expression indexes**

From our email-normalization discussion:

```sql
CREATE UNIQUE INDEX uq_users_active_email
ON users (LOWER(email))
WHERE deleted_at IS NULL;
```

This index can enforce case-insensitive uniqueness for active accounts.

The corresponding lookup:

```sql
SELECT *
FROM users
WHERE LOWER(email) = LOWER($1)
  AND deleted_at IS NULL;
```

This is an example of designing an index around an expression used by the business operation.

# **Part 12 — Pagination at scale**

## **Why does OFFSET become expensive?**

Imagine a CaseFlow dashboard containing hundreds of thousands of investigations.

```sql
SELECT id, title, created_at
FROM performance_lab.investigations
ORDER BY created_at DESC, id DESC
LIMIT 20 OFFSET 200000;
```

PostgreSQL still needs to identify and skip the preceding rows before returning the requested 20.

### **OFFSET vs keyset pagination**

Requested page (20 records per page)

## **5,000**

OFFSET rows skipped

# **99,980**

Keyset page size

# **20**

Keyset pagination uses the previous page's cursor, so it does not require skipping all previous results. It still incurs index traversal and any necessary filtering or heap-access work.

### **Keyset pagination**

Create an appropriate ordering index:

```sql
CREATE INDEX idx_investigations_pagination
ON performance_lab.investigations (
    created_at DESC,
    id DESC
);
```

First page:

```sql
SELECT id, title, created_at
FROM performance_lab.investigations
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

Following page:

```sql
SELECT id, title, created_at
FROM performance_lab.investigations
WHERE (created_at, id) < ($1, $2)
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

Here, `$1` and `$2` come from the last record of the previous page.

### **Why include&#x20;**`id`**&#x20;in the cursor?**

Multiple investigations can have identical creation timestamps.

Using only the timestamp could skip records with the same timestamp at a page boundary.

The unique identifier provides deterministic ordering.

| OFFSET pagination                          | Keyset pagination                                   |
| ------------------------------------------ | --------------------------------------------------- |
| Supports convenient arbitrary page numbers | Efficient sequential navigation                     |
| Can become expensive on deep pages         | Avoids scanning through previous pages              |
| Can shift under concurrent insertions      | More stable navigation with immutable ordering keys |
| Easy to implement                          | Requires cursor management                          |

Keyset pagination does not automatically provide a consistent historical snapshot across separate HTTP requests.

For our investigation feed, however, it is a strong default design.

# **Part 13 — PostgreSQL join optimization**

Don't assume all query slowness comes from missing indexes.

PostgreSQL can use different join algorithms.

## **Nested Loop Join**

Often effective when the outer result is small and the inner table can be searched efficiently.

## **Hash Join**

Input A

Hash table

Input B

Builds a hash structure from one input and probes it with the other. Useful for many large equality joins.

## **Merge Join**

Sorted A

Merge

Sorted B

Traverses appropriately ordered inputs and matches rows using merge-joinable conditions.

The query planner decides which join algorithm has the lowest estimated cost.

### **Important CaseFlow design consideration**

PostgreSQL automatically creates an index for a primary key or unique constraint, but does not automatically create an index on every referencing foreign-key column.

Therefore, inspect access patterns involving our mapping tables:

- `user_roles`
- `investigation_persons`
- `investigation_assignments`
- `role_permissions`
- Evidence custody history

For example, a frequent investigation lookup through an assignment table may benefit from:

```sql
CREATE INDEX idx_assignment_investigation
ON investigation_assignments(investigation_id);
```

But inspect existing composite indexes first. A suitable existing index may already support that query.

# **Part 14 — PostgreSQL index types**

B-tree is not the only index available.

| Index type | Best suited for                                               |
| ---------- | ------------------------------------------------------------- |
| B-tree     | Equality, ranges, sorting and pagination                      |
| Hash       | Equality lookups                                              |
| GIN        | Arrays, JSONB containment and full-text search                |
| GiST       | Spatial and certain range or similarity queries               |
| SP-GiST    | Specialized partitioned search structures                     |
| BRIN       | Very large tables with naturally correlated physical ordering |

PostgreSQL provides these different index access methods because different data types and search operations benefit from different structures.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.postgresql.org&sz=32)

postgresql.org

### **Where we will use them in CaseFlow**

| Feature                         | Candidate index                            |
| ------------------------------- | ------------------------------------------ |
| Investigation ID lookup         | B-tree                                     |
| Dashboard filtering             | Composite B-tree                           |
| Active investigator assignments | Partial B-tree                             |
| Evidence metadata search        | GIN where supported by the query operators |
| Evidence document search        | GIN full-text search                       |
| Geographic investigation data   | GiST with PostGIS, if introduced           |
| Large, time-ordered audit logs  | BRIN, subject to measured suitability      |

We will explore GIN, full-text search and additional search technologies when implementing CaseFlow's search capabilities.

# **Part 15 — Production performance diagnostics**

## **How would a senior engineer investigate a slow API?**

Suppose your CaseFlow search endpoint's p99 latency jumps from 50 ms to 3 seconds.

Do not immediately start creating indexes.

1. **Identify the slow endpoint**

   Use application metrics, traces and request logs.

2. **Identify expensive SQL**

   Find queries contributing significant total execution time or unexpectedly high latency.

3. **Inspect the execution plan**

   Compare estimated rows, actual rows, loops, buffer accesses and filtering.

4. **Identify the root cause**

   Missing index, poor join strategy, stale statistics, lock contention, excessive result size or sorting overhead.

5. **Implement the smallest appropriate fix**

   Improve the query, schema or index configuration.

6. **Measure again**

   Compare read latency, write overhead, storage consumption and concurrency behavior.

### `pg_stat_statements`

This PostgreSQL extension provides aggregated SQL execution statistics.

Once it has been configured and enabled:

```sql
SELECT
    query,
    calls,
    mean_exec_time,
    total_exec_time,
    rows,
    shared_blks_hit,
    shared_blks_read
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 10;
```

This can help distinguish:

- A very slow query executed infrequently.
- A moderately slow query consuming significant overall database resources because it executes thousands of times.

The extension requires the relevant PostgreSQL configuration and setup before use.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.postgresql.org&sz=32)

postgresql.org

### **Inspect index usage**

```sql
SELECT
    relname,
    indexrelname,
    idx_scan,
    idx_tup_read,
    idx_tup_fetch
FROM pg_stat_user_indexes
WHERE schemaname = 'performance_lab'
ORDER BY idx_scan DESC;
```

Never immediately delete an index because `idx_scan` is zero.

It may support a constraint, an infrequent critical operation, or have been created after statistics were reset.

# **Part 16 — Implement indexes through TypeORM migrations**

In CaseFlow, we should manage approved indexes through the migration architecture created in Milestone 5.9.

## **Production index creation**

On a large live table:

```sql
CREATE INDEX idx_example ON investigations (...);
```

A normal index build can block writes during index creation.

PostgreSQL supports:

```sql
CREATE INDEX CONCURRENTLY ...
```

This allows normal writes to continue during much of the index build, but requires additional work and cannot execute inside a transaction block.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://www.postgresql.org&sz=32)

postgresql.org

### **TypeORM migration example**

```typescript
import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddInvestigationDashboardIndex1798675200000 implements MigrationInterface {
  transaction = false;

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE INDEX CONCURRENTLY
        idx_investigations_dashboard
      ON investigations (
        created_by,
        status,
        created_at DESC,
        id DESC
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX CONCURRENTLY
        idx_investigations_dashboard
    `);
  }
}
```

Use your actual generated migration timestamp and verify the real schema.

Our earlier `--transaction each` migration configuration supports opting an individual migration out of its transaction wrapper.

Concurrent index creation can still consume significant resources, wait for other transactions, or leave an invalid index if it fails. Production deployment procedures should account for those conditions.

This is a proposed migration, not one that has been applied to your repository. Only introduce the index after verifying that the actual CaseFlow query workload justifies it.

# **Part 17 — Senior-level interview questions**

## **Database internals**

1. Why are database indexes typically implemented using B-trees rather than ordinary binary search trees?
2. What is the difference between heap storage and index storage?
3. What happens internally when a B-tree page becomes full?
4. Why can random UUID insertions behave differently from sequential BIGINT insertions?
5. Does an index always reduce query execution time?

## **Query planning**

6. What is the difference between `EXPLAIN` and `EXPLAIN ANALYZE`?
7. Why is PostgreSQL planner cost not equivalent to milliseconds?
8. What happens when estimated row counts differ significantly from actual row counts?
9. What is the difference between an Index Scan and a Bitmap Heap Scan?
10. Why might PostgreSQL choose a Sequential Scan even when an appropriate index exists?

## **Index design**

11. What is the difference between cardinality and selectivity?
12. How do you choose the order of columns in a composite index?
13. Can PostgreSQL use a composite index without a predicate on the leading column?
14. What is the difference between a composite index and multiple individual indexes?
15. What is the difference between a partial index and a covering index?
16. Why can an Index-Only Scan still perform heap fetches?
17. Does PostgreSQL automatically index foreign-key columns?

## **Production engineering**

18. How would you optimize a slow production endpoint without guessing?
19. Why does deep OFFSET pagination become expensive?
20. What are the disadvantages of maintaining too many indexes?
21. How would you introduce an index on a production table containing 50 million records?
22. When would you choose a GIN index over a B-tree index?
23. How would you identify and safely remove redundant indexes?

# **Your first engineering challenge**

Consider CaseFlow's `investigations` table with **10 million records** and these query patterns:

```sql
-- Query A

SELECT *
FROM investigations
WHERE created_by = 100
  AND status = 'OPEN'
ORDER BY created_at DESC
LIMIT 20;
```

```sql
-- Query B

SELECT *
FROM investigations
WHERE created_by = 100
ORDER BY created_at DESC
LIMIT 20;
```

```sql
-- Query C

SELECT *
FROM investigations
WHERE status = 'OPEN'
ORDER BY created_at DESC
LIMIT 20;
```

Assume:

| Column       | Distinct values |
| ------------ | --------------- |
| `id`         | 10 million      |
| `created_by` | 10,000          |
| `status`     | 4               |
| `created_at` | Millions        |

Your task:

1. Design an optimal composite index for Query A.
2. Will that same index efficiently support Query B, including its ordering?
3. Will that index efficiently support Query C?
4. Would you create three separate indexes or find an alternative design?
5. If 90% of investigations are closed, would you consider a partial index?
6. How would you prove your design is better using actual query measurements?

**Think from the perspective of how entries are ordered inside the B-tree, not merely which columns appear in the WHERE clause.**

# **Milestone 5.11 — Progress tracker**

### **Milestone 5.11**

0/15

# **0%**

Understand PostgreSQL heap and page storage

Understand B-tree organization and page splits

Generate 300,000 synthetic investigation records

Measure the initial query execution plans

Implement and benchmark a single-column index

Observe sequential, index and bitmap scans

Inspect cardinality and planner statistics

Implement and compare composite indexes

Implement and measure partial indexes

Experiment with covering indexes and visibility maps

Rewrite a non-SARGable query

Compare OFFSET and keyset pagination

Study join algorithms and foreign-key indexing

Design a production-safe TypeORM index migration

Answer the senior-level engineering challenges

**Current mastery assessment:** Learning. We have designed the experiments, but their execution and your independent understanding must still be verified. The dataset, query patterns and benchmark examples are synthetic; I have not modified your repository or claimed measured performance improvements.

# **Next milestone — 5.12: PostgreSQL Integration Testing and Testcontainers**

We will implement:

- Unit vs integration vs end-to-end testing.
- Real PostgreSQL databases inside automated tests.
- Testcontainers.
- Automated migration verification.
- Database fixtures and test isolation.
- Concurrent-request testing.
- Race-condition regression tests.
- Transaction rollback testing.
- CI database testing.

This will conclude our primary PostgreSQL engineering foundation before we progress to building CaseFlow's application services, REST APIs, authentication and authorization.
