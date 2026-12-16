# Personal Expense Tracker – API Plan

Base URL:
`/api/v1`

All endpoints except registration and login require authentication.

## 1. Authentication – `/auth`

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Login user |
| POST | `/auth/logout` | Logout user |
| GET | `/auth/me` | Get currently logged-in user |

## 2. Users – `/users`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/users/me` | Get user profile |
| PATCH | `/users/me` | Update profile details |
| PATCH | `/users/me/password` | Change password |
| PATCH | `/users/me/profile-photo` | Update profile photo |

## 3. Accounts – `/accounts`

The application has three fixed account types:
- Salary Account
- Savings Account
- Cash Wallet

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/accounts/initialize` | Initialize the three accounts with initial balances |
| GET | `/accounts` | Get all accounts and balances |
| GET | `/accounts/:id` | Get details of a particular account |
| GET | `/accounts/:id/transactions` | Get transactions associated with an account |

Account balances will be updated through transactions, not by directly editing the balance.

## 4. Transactions – `/transactions`

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/transactions` | Create a transaction |
| GET | `/transactions` | Get transaction history |
| GET | `/transactions/:id` | Get transaction details |
| PATCH | `/transactions/:id` | Update a transaction |
| DELETE | `/transactions/:id` | Delete a transaction and reverse its financial effect |

Supported transaction types:
- Salary
- Other Income
- Expense
- Account Transfer
- Future Plan Reserve
- Future Plan Release

### Transaction filters

`GET /transactions` will support these query parameters:

- `type` – Filter by transaction type
- `accountId` – Filter by account
- `startDate` – Starting date
- `endDate` – Ending date
- `month` – Selected month, e.g. `2026-12`
- `search` – Search by transaction name
- `page` – Page number
- `limit` – Number of records per page
- `sortBy` – Sort field
- `sortOrder` – `asc` or `desc`

Example:

`GET /api/v1/transactions?month=2026-12&type=Expense&page=1&limit=10`

## 5. Future Plans – `/future-plans`

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/future-plans` | Create a future plan |
| GET | `/future-plans` | Get all future plans |
| GET | `/future-plans/:id` | Get a particular plan |
| PATCH | `/future-plans/:id` | Update plan details |
| DELETE | `/future-plans/:id` | Release its reserved amount and archive/delete the plan |
| POST | `/future-plans/:id/reserve` | Reserve money for a plan |
| POST | `/future-plans/:id/release` | Release reserved money from a plan |
| GET | `/future-plans/:id/transactions` | Get reserve and release history for a plan |

Reserve and release operations will also create corresponding transaction history records.

## 6. Statutory Records – `/statutory-records`

One common API module will manage both PF and ESI records.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/statutory-records` | Add a PF or ESI record |
| GET | `/statutory-records` | Get PF and ESI records |
| GET | `/statutory-records/:id` | Get a particular record |
| PATCH | `/statutory-records/:id` | Update a record |
| DELETE | `/statutory-records/:id` | Delete a record |
| GET | `/statutory-records/summary` | Get accumulated PF and ESI totals |

Query parameters:
- `type=PF` or `type=ESI`
- `month=2026-12`
- `year=2026`

Examples:

`GET /api/v1/statutory-records?type=PF`

`GET /api/v1/statutory-records/summary?year=2026`

## 7. Budgets – `/budgets`

There is one common monthly budget. Its amount continues into future months until changed.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/budgets` | Set the initial budget or schedule a budget change |
| GET | `/budgets/current` | Get the currently applicable budget |
| GET | `/budgets` | Get budget change history |
| GET | `/budgets/summary` | Get budget usage and remaining amount for a month |
| PATCH | `/budgets/:id` | Update a budget change record |
| DELETE | `/budgets/:id` | Delete a budget change record |

Query parameter:
- `month=2026-12`

Example:

`GET /api/v1/budgets/summary?month=2026-12`

## 8. Dashboard – `/dashboard`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/dashboard` | Get complete dashboard data for a selected month |
| GET | `/dashboard/account-summary` | Get account balances and available balance |
| GET | `/dashboard/income-expense` | Get monthly income and expense summary |
| GET | `/dashboard/savings-summary` | Get savings summary |
| GET | `/dashboard/budget-summary` | Get budget usage and remaining amount |
| GET | `/dashboard/future-plans-summary` | Get future plan progress |
| GET | `/dashboard/recent-transactions` | Get recent transactions |

Query parameter for monthly data:
`month=2026-12`

The main dashboard endpoint can return the combined data needed by the frontend in one request.

## 9. Expenses – `/expenses`

Expenses are stored in the transactions table. These endpoints provide expense-specific views.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/expenses` | Get expense history |
| GET | `/expenses/summary` | Get expense total for a selected period |

Query parameters:
- `month`
- `startDate`
- `endDate`
- `accountId`
- `search`
- `page`
- `limit`

## 10. Savings – `/savings`

Savings are calculated from account and transaction information. They do not require a separate savings table.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/savings/summary` | Get savings summary |
| GET | `/savings/history` | Get savings-related transaction history |

Query parameter:
`month=2026-12`

## 11. Backup and Restore – `/backup`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/backup/export` | Export user data as a backup file |
| POST | `/backup/restore` | Restore data from an uploaded backup file |

## Common API conventions

### HTTP methods
- GET – Read data
- POST – Create data or perform an operation
- PATCH – Update existing data
- DELETE – Delete or archive data

### Common response status codes
- 200 – Successful request
- 201 – Resource created
- 204 – Successful deletion with no response body
- 400 – Invalid request
- 401 – Not authenticated
- 403 – Not authorized
- 404 – Resource not found
- 409 – Duplicate or conflicting data
- 422 – Business rule validation failed
- 500 – Internal server error

### Important financial rules
1. Every user's data must remain isolated.
2. Account balances must be updated through financial transactions.
3. Transfers must update both accounts atomically.
4. Reserve and release operations must update future plan amounts and transaction history atomically.
5. A transaction edit or deletion must reverse its previous financial effect correctly.
6. A reserve cannot exceed the available balance.
7. A release cannot exceed the currently reserved amount.
8. Deleting a future plan must not erase its transaction history.
9. Financial amounts must use PostgreSQL NUMERIC, not floating-point types.
10. All financial operations must use database transactions.