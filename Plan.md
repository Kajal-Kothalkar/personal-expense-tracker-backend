
PERSONAL EXPENSE TRACKER
DATABASE SCHEMA

Database: PostgreSQL
Primary Key: UUID
Money Data Type: NUMERIC(12,2)
Timestamp: TIMESTAMPTZ


1. users

Stores user registration and profile information.

Column          Data Type          Constraints

id              UUID               PK, NOT NULL
name            VARCHAR(100)       NOT NULL
email           VARCHAR(255)       NOT NULL, UNIQUE
password        VARCHAR(255)       NOT NULL
phone           VARCHAR(20)        NULL
address         TEXT               NULL
profile_photo   TEXT               NULL
created_at      TIMESTAMPTZ        NOT NULL, DEFAULT CURRENT_TIMESTAMP

Email should be unique without case sensitivity.


2. accounts

Stores the user's three accounts.

Column          Data Type          Constraints

id              UUID               PK, NOT NULL
user_id         UUID               FK -> users.id, NOT NULL
type            VARCHAR(30)        NOT NULL
balance         NUMERIC(12,2)      NOT NULL, DEFAULT 0, CHECK (balance >= 0)
created_at      TIMESTAMPTZ        NOT NULL, DEFAULT CURRENT_TIMESTAMP

Allowed account types:
- Salary Account
- Savings Account
- Cash Wallet

Unique Constraint:
(user_id, type)


3. transactions

Stores all financial activities, including income, expenses,
transfers and future plan movements.

Column              Data Type          Constraints

id                  UUID               PK, NOT NULL
user_id             UUID               FK -> users.id, NOT NULL
name                VARCHAR(150)       NOT NULL
type                VARCHAR(30)        NOT NULL
from_account_id     UUID               FK -> accounts.id, NULL
to_account_id       UUID               FK -> accounts.id, NULL
future_plan_id      UUID               FK -> future_plans.id, NULL
amount              NUMERIC(12,2)      NOT NULL, CHECK (amount > 0)
description         TEXT               NULL
transaction_date   DATE               NOT NULL
created_at          TIMESTAMPTZ        NOT NULL, DEFAULT CURRENT_TIMESTAMP
updated_at          TIMESTAMPTZ        NOT NULL, DEFAULT CURRENT_TIMESTAMP

Allowed transaction types:

1. Salary
2. Other Income
3. Expense
4. Account Transfer
5. Future Plan Reserve
6. Future Plan Release

Transaction field rules:

Salary:
- from_account_id = NULL
- to_account_id = Salary Account
- future_plan_id = NULL

Other Income:
- from_account_id = NULL
- to_account_id = User-selected account
- future_plan_id = NULL

Expense:
- from_account_id = Savings Account or Cash Wallet
- to_account_id = NULL
- future_plan_id = NULL

Account Transfer:
- from_account_id = Required
- to_account_id = Required
- Both accounts must be different.
- future_plan_id = NULL

Future Plan Reserve:
- from_account_id = NULL
- to_account_id = NULL
- future_plan_id = Required

Future Plan Release:
- from_account_id = NULL
- to_account_id = NULL
- future_plan_id = Required


4. future_plans

Stores the user's financial goals and reserved amounts.

Column          Data Type          Constraints

id              UUID               PK, NOT NULL
user_id         UUID               FK -> users.id, NOT NULL
account_id      UUID               FK -> accounts.id, NOT NULL
name            VARCHAR(150)       NOT NULL
target_amount   NUMERIC(12,2)      NOT NULL, CHECK (target_amount > 0)
saved_amount    NUMERIC(12,2)      NOT NULL, DEFAULT 0, CHECK (saved_amount >= 0)
created_at      TIMESTAMPTZ        NOT NULL, DEFAULT CURRENT_TIMESTAMP
updated_at      TIMESTAMPTZ        NOT NULL, DEFAULT CURRENT_TIMESTAMP

remaining_amount is calculated:

remaining_amount = target_amount - saved_amount

It will not be stored as a separate column.


5. statutory_records

Stores monthly PF and ESI records.

Column          Data Type          Constraints

id              UUID               PK, NOT NULL
user_id         UUID               FK -> users.id, NOT NULL
type            VARCHAR(10)        NOT NULL
name            VARCHAR(150)       NULL
amount          NUMERIC(12,2)      NOT NULL, CHECK (amount > 0)
record_month    DATE               NOT NULL
created_at      TIMESTAMPTZ        NOT NULL, DEFAULT CURRENT_TIMESTAMP
updated_at      TIMESTAMPTZ        NOT NULL, DEFAULT CURRENT_TIMESTAMP

Allowed types:
- PF
- ESI

Unique Constraint:
(user_id, type, record_month)

record_month stores the first day of the respective month.


6. budgets

Stores the common monthly budget and its changes over time.

Column          Data Type          Constraints

id              UUID               PK, NOT NULL
user_id         UUID               FK -> users.id, NOT NULL
amount          NUMERIC(12,2)      NOT NULL, CHECK (amount > 0)
effective_from  DATE               NOT NULL
created_at      TIMESTAMPTZ        NOT NULL, DEFAULT CURRENT_TIMESTAMP
updated_at      TIMESTAMPTZ        NOT NULL, DEFAULT CURRENT_TIMESTAMP

effective_from stores the first day of the month when the
budget amount becomes applicable.

The latest applicable budget record is used for the selected month.

Unused monthly budget does not carry forward.


7. DATABASE RELATIONSHIPS

users -> accounts                 1 : N
users -> transactions              1 : N
users -> future_plans              1 : N
users -> statutory_records         1 : N
users -> budgets                   1 : N

accounts -> transactions (source)       1 : N
accounts -> transactions (destination)  1 : N

accounts -> future_plans           1 : N
future_plans -> transactions       1 : N


8. IMPORTANT BUSINESS RULES

1. Account balances must never become negative.

2. Transaction amounts must always be positive.

3. Salary is credited to Salary Account.

4. Expenses can be paid only from Savings Account or Cash Wallet.

5. Salary Account -> Savings Account transfer is supported.

6. Savings Account -> Cash Wallet transfer is supported.

7. Other Income can be deposited into any account.

8. Account transfers are not income or expenses.

9. Future Plan Reserve reduces available balance but does not
   reduce the actual account balance.

10. Future Plan Release makes reserved money available again.

11. Future Plan deletion must release its reserved amount and
    preserve transaction history.

12. Deleting an account referenced by transactions must be restricted.

13. Transaction edits and deletions must reverse their previous
    financial effects correctly.

14. All financial updates must use database transactions.

15. updated_at must be updated whenever a record changes.


9. INITIAL PROJECT TECHNOLOGY STACK

Frontend:
React + TypeScript + Vite

Backend:
NestJS + TypeScript

Database:
PostgreSQL

Query Builder:
Knex.js

Database Driver:
pg

Configuration:
@nestjs/config

Validation:
class-validator
class-transformer

API Testing:
Postman

Database GUI:
DBeaver
