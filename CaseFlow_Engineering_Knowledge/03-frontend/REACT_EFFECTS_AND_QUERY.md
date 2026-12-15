# React — effects, memoization and TanStack Query

Discussed in early sessions; learner skipped memoization topic and proceeded. No user-supplied execution or quiz answers for these topics. Examples below are reconstructed.

## useEffect: external synchronization
Analogy: a subscription to an external service must be opened and closed, not repeated on every unrelated render. Effects run after commit; cleanup runs before resynchronizing and on unmount. Dependencies are compared with Object.is; omitted dependency array runs after each commit, [] is mount-like for an identity, [caseId] resynchronizes when ID changes. In development Strict Mode an extra setup/cleanup cycle helps detect missing cleanup; do not depend on exactly one network request.

```tsx
useEffect(() => {
  const controller = new AbortController();
  fetch('/api/cases/' + caseId, {signal: controller.signal})
    .then(r => { if (!r.ok) throw new Error('request failed'); return r.json(); })
    .then(setCase)
    .catch(e => { if (e.name !== 'AbortError') setError(e); });
  return () => controller.abort();
}, [caseId]);
```
Illustration: rapid case navigation can produce an old response after the new one. Cancel or guard stale results; deal with error/loading per request. Clean up sockets, timers, subscriptions. Effects are not a general-purpose place for derived state or click logic.

## Memoization
Reference identity matters for object/function props. React.memo may skip rerender when props compare equal; state/context still can trigger it. useMemo caches a calculation result as an optimization; useCallback caches callback identity. Neither makes code automatically faster: profiling, memory and dependency complexity matter. Inline callback is normally fine; optimize a hot child or expensive calculation when measured. Learner explicitly skipped this; revisit later using React Profiler.

## TanStack Query (server state)
Query keys describe resource identity and input (e.g. ['cases', filters, page]); query function retrieves actual data. Shared cache/deduplication reduces duplicate same-key work. staleTime controls when data is considered stale; gcTime controls how long inactive cache entries remain (v5 terminology). Background refetch and retry behavior are configurable. Cache is not authoritative for permission checks.
```tsx
const result = useQuery({
  queryKey: ['cases', page],
  queryFn: async ({signal}) => {
    const r = await fetch('/api/cases?page=' + page, {signal});
    if (!r.ok) throw new Error('request failed');
    return r.json();
  },
  staleTime: 30_000,
});
```
Requires QueryClientProvider around the React tree and explicit error/loading state. Earlier tutorial used a public JSONPlaceholder example, but original source not available here. A real app needs runtime response validation and auth; do not cache sensitive lists across signed-in identities. Later: mutation + targeted invalidation; optimistic updates only with rollback and concurrency awareness.

## Planned lab
Render two same-key consumers; inspect network/caching; switch key; change staleTime and gcTime; simulate slow case search and stale response. Add pagination and virtualization for a 5k-result view (server pagination limits transfer; virtualization limits rendered DOM). Verify loading/errors, keyboard navigation, and fresh authorized data. No test or code claimed complete.
