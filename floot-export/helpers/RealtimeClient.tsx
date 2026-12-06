// Reconnecting Floot Realtime client (browser). Connects to the wss endpoint
// returned by the _realtime/token response (cross-origin is fine — the token
// rides the query string), refreshes its token, auto-reconnects with
// exponential backoff + jitter, heartbeats under API Gateway's 10-min idle
// timeout, reconnects a socket that stopped delivering (see "Liveness" below),
// and re-subscribes on reconnect. Messages are at-most-once — use
// onReconnect() to refetch any state that may have changed while disconnected.
//
// Every token fetch and every send is a request to YOUR backend, billed to the
