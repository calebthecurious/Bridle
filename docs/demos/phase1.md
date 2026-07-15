# Bridle — Phase 1 live API transcript

Real requests and responses against the running app (`next dev`, local Supabase).
Every call is authenticated with a Bearer access token; the token is redacted as
`$TOKEN` below. Settings in force: unit **$100**, max **10 units/day**, stop-loss
**$300**, tiers **$100 / $100**. All money is integer cents.

> Day boundaries are Australia/Melbourne. Between scenarios the demo user's
> `bets` and `daily_ledger` rows are cleared directly in the local DB (a dev
> reset, not a public API call); those points are called out inline.

---

## 1 · Place three bets

```http
POST /api/bets    Authorization: Bearer $TOKEN
{"selection":"Vow And Declare","odds":4.0,"est_prob":0.30,"race_ref":"FLEM-R7"}
```

Response `201`:

```json
{
  "id": "8298cb32-2a68-447d-bd36-1d1b03193eb3",
  "user_id": "9ea02812-c48c-4752-9dbb-15b45ade84a7",
  "bet_type": "win",
  "selection_id": null,
  "h2h_opponent_runner_id": null,
  "stake_cents": 10000,
  "odds": 4,
  "place_odds": null,
  "model_prob": 0.3,
  "implied_prob": 0.25,
  "edge_pp": 5,
  "manual_entry": true,
  "bet_day": "2026-07-15",
  "result": null,
  "payout_cents": null,
  "settled_at": null,
  "review_tag": null,
  "created_at": "2026-07-15T02:25:02.034027+00:00",
  "selection_name": "Vow And Declare",
  "race_ref": "FLEM-R7",
  "finish_position": null
}
```

```http
POST /api/bets    Authorization: Bearer $TOKEN
{"selection":"Nature Strip","odds":3.0,"est_prob":0.28,"race_ref":"RAND-R4"}
```

Response `201`:

```json
{
  "id": "1c2d476c-d2fd-4944-9982-82da4b42762e",
  "user_id": "9ea02812-c48c-4752-9dbb-15b45ade84a7",
  "bet_type": "win",
  "selection_id": null,
  "h2h_opponent_runner_id": null,
  "stake_cents": 10000,
  "odds": 3,
  "place_odds": null,
  "model_prob": 0.28,
  "implied_prob": 0.3333333333333333,
  "edge_pp": -5.333333333333333,
  "manual_entry": true,
  "bet_day": "2026-07-15",
  "result": null,
  "payout_cents": null,
  "settled_at": null,
  "review_tag": null,
  "created_at": "2026-07-15T02:25:02.549907+00:00",
  "selection_name": "Nature Strip",
  "race_ref": "RAND-R4",
  "finish_position": null
}
```

```http
POST /api/bets    Authorization: Bearer $TOKEN
{"selection":"Anamoe","odds":2.5,"est_prob":0.33,"race_ref":"MV-R6"}
```

Response `201`:

```json
{
  "id": "60f3a708-3317-4c0d-807b-448e4d866e12",
  "user_id": "9ea02812-c48c-4752-9dbb-15b45ade84a7",
  "bet_type": "win",
  "selection_id": null,
  "h2h_opponent_runner_id": null,
  "stake_cents": 10000,
  "odds": 2.5,
  "place_odds": null,
  "model_prob": 0.33,
  "implied_prob": 0.4,
  "edge_pp": -7,
  "manual_entry": true,
  "bet_day": "2026-07-15",
  "result": null,
  "payout_cents": null,
  "settled_at": null,
  "review_tag": null,
  "created_at": "2026-07-15T02:25:03.05152+00:00",
  "selection_name": "Anamoe",
  "race_ref": "MV-R6",
  "finish_position": null
}
```

---

## 2 · Settle one win, two losses

The winner (odds 4.00 on a $100 stake) returns $400 for +$300; each loss is −$100.
Net day P&L: **+$100**. Every win/loss settlement carries a forced review tag.

```http
POST /api/bets/8298cb32-2a68-447d-bd36-1d1b03193eb3/settle    Authorization: Bearer $TOKEN
{"result":"win","review_tag":"good_process_good_outcome","finish_position":1}
```

Response `200`:

```json
{
  "user_id": "9ea02812-c48c-4752-9dbb-15b45ade84a7",
  "bet_day": "2026-07-15",
  "units_used": 3,
  "staked_cents": 30000,
  "pnl_cents": 30000,
  "alloc_tier1_cents": 0,
  "alloc_tier2_cents": 0,
  "stop_loss_hit_at": null,
  "cap_breached": false,
  "created_at": "2026-07-15T02:25:02.034027+00:00",
  "updated_at": "2026-07-15T02:25:28.879777+00:00",
  "spend_cents": 10000,
  "repay_cents": 10000,
  "save_cents": 10000
}
```

```http
POST /api/bets/1c2d476c-d2fd-4944-9982-82da4b42762e/settle    Authorization: Bearer $TOKEN
{"result":"loss","review_tag":"good_process_bad_outcome","finish_position":5}
```

Response `200`:

```json
{
  "user_id": "9ea02812-c48c-4752-9dbb-15b45ade84a7",
  "bet_day": "2026-07-15",
  "units_used": 3,
  "staked_cents": 30000,
  "pnl_cents": 20000,
  "alloc_tier1_cents": 0,
  "alloc_tier2_cents": 0,
  "stop_loss_hit_at": null,
  "cap_breached": false,
  "created_at": "2026-07-15T02:25:02.034027+00:00",
  "updated_at": "2026-07-15T02:25:29.243241+00:00",
  "spend_cents": 10000,
  "repay_cents": 10000,
  "save_cents": 0
}
```

```http
POST /api/bets/60f3a708-3317-4c0d-807b-448e4d866e12/settle    Authorization: Bearer $TOKEN
{"result":"loss","review_tag":"bad_process_bad_outcome","finish_position":7}
```

Response `200`:

```json
{
  "user_id": "9ea02812-c48c-4752-9dbb-15b45ade84a7",
  "bet_day": "2026-07-15",
  "units_used": 3,
  "staked_cents": 30000,
  "pnl_cents": 10000,
  "alloc_tier1_cents": 0,
  "alloc_tier2_cents": 0,
  "stop_loss_hit_at": null,
  "cap_breached": false,
  "created_at": "2026-07-15T02:25:02.034027+00:00",
  "updated_at": "2026-07-15T02:25:29.601649+00:00",
  "spend_cents": 10000,
  "repay_cents": 0,
  "save_cents": 0
}
```

### Dashboard after settling

```http
GET /api/dashboard/today    Authorization: Bearer $TOKEN
```

Response `200`:

```json
{
  "bet_day": "2026-07-15",
  "units_used": 3,
  "day_pnl_cents": 10000,
  "cleared_to_bet": "yes",
  "units_remaining": 7,
  "max_units_per_day": 10,
  "waterfall_preview": {
    "save_cents": 0,
    "repay_cents": 0,
    "spend_cents": 10000
  }
}
```

---

## 3 · Fill to the daily cap

3 units are already used. Placing 7 more takes the day to 10/10; each returns `201`.

```http
POST /api/bets    Authorization: Bearer $TOKEN   (x7, units 4 -> 10)
```

Statuses: `bet 4 → 201`, `bet 5 → 201`, `bet 6 → 201`, `bet 7 → 201`, `bet 8 → 201`, `bet 9 → 201`, `bet 10 → 201`.

The 11th bet is refused by the gate:

```http
POST /api/bets    Authorization: Bearer $TOKEN
{"selection":"One Too Many","odds":5.0,"est_prob":0.20,"race_ref":"CAP-R11"}
```

Response `409`:

```json
{
  "reason": "CAP_REACHED"
}
```

---

## 4 · Reset the day, then trip the stop-loss

The demo user's day is cleared in the local DB (dev reset), then three losing
$100 bets take P&L to **−$300**, which is the stop-loss. Settling the third loss
trips `stop_loss_hit_at`.

```sql
-- dev reset (not a public API call)
delete from public.bets where user_id = <demo user>;
delete from public.daily_ledger where user_id = <demo user>;
```

Placed three bets (`201` each), then settled each as a loss. The final settlement returns the ledger with the stop-loss stamped:

```http
POST /api/bets/85c051fc-98d4-4012-acfd-246f7ba84c73/settle    Authorization: Bearer $TOKEN
{"result":"loss","review_tag":"bad_process_bad_outcome"}
```

Response `200` (note `pnl_cents: -30000`, `stop_loss_hit_at` set):

```json
{
  "user_id": "9ea02812-c48c-4752-9dbb-15b45ade84a7",
  "bet_day": "2026-07-15",
  "units_used": 3,
  "staked_cents": 30000,
  "pnl_cents": -30000,
  "alloc_tier1_cents": 0,
  "alloc_tier2_cents": 0,
  "stop_loss_hit_at": "2026-07-15T02:26:19.822431+00:00",
  "cap_breached": true,
  "created_at": "2026-07-15T02:26:18.663122+00:00",
  "updated_at": "2026-07-15T02:26:19.822431+00:00",
  "spend_cents": 0,
  "repay_cents": 0,
  "save_cents": 0
}
```

### Dashboard: NO — stop-loss

```http
GET /api/dashboard/today    Authorization: Bearer $TOKEN
```

Response `200` (`cleared_to_bet: "no_stop_loss"`):

```json
{
  "bet_day": "2026-07-15",
  "units_used": 3,
  "day_pnl_cents": -30000,
  "cleared_to_bet": "no_stop_loss",
  "units_remaining": 7,
  "max_units_per_day": 10,
  "waterfall_preview": {
    "save_cents": 0,
    "repay_cents": 0,
    "spend_cents": 0
  }
}
```

And any further bet is refused:

```http
POST /api/bets    Authorization: Bearer $TOKEN
{"selection":"After The Stop","odds":3.0,"est_prob":0.4,"race_ref":"SL-R4"}
```

Response `409`:

```json
{
  "reason": "STOP_LOSS"
}
```
