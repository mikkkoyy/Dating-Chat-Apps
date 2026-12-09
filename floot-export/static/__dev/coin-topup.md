# mingleph coin top-ups — preview test mode

## Current state
- Floot Payments is connected to this project in preview/test mode.
- Coin package checkout uses Stripe Checkout; no card details are handled by mingleph.
- Checkout creation is rejected when Floot reports live mode.
- The payment callback rejects production-stage events in this test-only implementation.
- No publish or live payment configuration has been enabled.

## Preview package defaults
These are provisional test values and must be reviewed before any real-money launch:
- 100 Mingle Coins — PHP 49
- 250 Mingle Coins — PHP 99
- 600 Mingle Coins — PHP 199

The package key is versioned. Changing a package amount or coin quantity requires a new key so Stripe's immutable price history is not silently reused.

## Credit rules
- The authenticated server session determines the purchaser.
- Package key, coin quantity and amount are selected server-side.
- Each checkout has a pending database order.
- The Stripe PaymentIntent metadata carries the internal order id.
- Only a signed Floot payment.succeeded callback from the preview stage, or an authenticated return endpoint that retrieves the Checkout Session directly from Stripe and verifies paid status, amount, currency and metadata, can credit coins.
- Coin balance update, immutable wallet-ledger insert and order state change happen in one database transaction.
- The order row is locked and paid status prevents duplicate credits.
- Browser return parameters alone never credit coins.

## Remaining before a real launch
1. Complete independent adult-verification provider setup and test with an actually verified test account.
2. Run a full successful preview checkout using Stripe's test card, then test declined and canceled payments.
3. Confirm webhook retries and duplicate-event handling; test refunds and define coin reversal policy before enabling refunds.
4. Decide final PHP package prices and coin quantities.
5. Before publishing, explicitly remove the preview-only production-stage block only after reviewing live payment readiness and plan requirements. Do not publish with this test-only implementation.
6. Review applicable Philippine consumer, tax, payment and app-store requirements.

## Safety
Never manually credit coins to simulate a payment. Never expose payment secrets or store card data.
