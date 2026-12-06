// Pure helpers for Floot Realtime live queries and shared state. No imports, so
// the backend and the browser both use it.
//
// Message shapes on a live-query channel (published by @floot/realtime's
// publishQuery / invalidateQuery):
//   { __floot: "query", data }   the query's new data: replace the cache with it
//   { __floot: "invalidate" }    the data changed: refetch (throttled)
// and on a shared-state channel (useSharedState / usePeerStates):
//   { __floot: "state", key, from, value }   value null = cleared
