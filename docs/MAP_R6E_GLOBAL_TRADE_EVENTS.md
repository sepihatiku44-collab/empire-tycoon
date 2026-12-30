# MAP-R6E — Global Trade & Regional Events Hub

## Audit
- `src/trade.ts` owns actual markets: `WANTS`, `GOODS`, `S.orders`, shipping slots, demand multipliers, prices, pirate holds and settlements.
- `src/economy.ts` owns `EVENTS`, `CAL_DAILY`, `CAL_WEEKLY` and calendar index rules.
- `src/calendar.ts` owns event UI, server-backed clock and calendar claim actions; it is unchanged.
- `src/game.ts` owns trade screen and shipment actions; it is unchanged.
- `src/globe.ts` renders registered map panels and checks `known(m)` before displaying any region details.

## Implemented
- A read-only global trade hub for the selected **already discovered** region, showing shipment slots, inbound and outbound routes, and shipment progress. Pirate-held shipments show paused status and do not imply guaranteed income.
- Ranked high/low **base regional demand** signals from the existing `WANTS` table. They are intentionally labeled *not live sale quotes*: dynamic prices include market pressure and events.
- Current global economy event (if active) and today’s daily/weekly calendar events, derived from existing event definitions. The calendar is hidden until `CLOCK.ready` confirms server time.
- Deep links to the existing trade market and event calendar. **No new regional economic bonuses, new event types or transaction mechanics.**
- Undiscovered route endpoints render as `Unknown island`, and unregistered Region #18 cannot show a hub.
- Responsive touch-friendly layout and deterministic executable tests for route filtering, fog, server-clock dependence, event validity and state immutability.

## Review / release gates
- Stacked on R6D PR #79, R6C PR #78, R6B PR #77 and R6A PR #76 (all draft).
- No changes to trade formulas, route timing, shipment settlement, prices, wallets, Cloud Save or save schema.
- Physical iPhone Safari UI/GPU QA and authenticated Cloud Save staging verification remain separate blockers; Region #18 remains locked.
- **Do not merge or deploy** before user sign-off.

## CI staging
The existing PR test workflow targets `main` only. This Draft PR temporarily targets `main` for stacked integration testing, then must return to `feature/r6d-infrastructure-evolution`. It must never be merged or deployed without authorization.
