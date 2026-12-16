# PERSONAL EXPENSE TRACKER
# API CONTRACT – VERSION 1

Base URL: `/api/v1`

Authentication:
`Authorization: Bearer <access_token>`

## COMMON RESPONSE STRUCTURE

### Success
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}

### Error
{
  "success": false,
  "message": "Request failed",
  "errors": [
    {
      "field": "fieldName",
      "message": "Error description"
    }
  ]
}

For errors without field-level validation, `errors` may be an empty array.

---

# 1. AUTHENTICATION

## 1.1 Register User

POST `/auth/register`

Request body:
{
  "name": "Kajal",
  "email": "user@example.com",
  "password": "StrongPassword123",
  "phone": "9876543210",
  "address": "Kolhapur"
}

Validation:
- name: required, string, maximum 150 characters.
- email: required, valid email, unique (case-insensitive).
- password: required, minimum 8 characters.
- phone: optional, valid phone number when supplied.
- address: optional, maximum 500 characters.
- Password must be hashed before database storage.

Success: 201
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "user": {
      "id": "uuid",
      "name": "Kajal",
      "email": "user@example.com",
      "phone": "9876543210",
      "address": "Kolhapur",
      "profile_photo": null,
      "created_at": "2026-12-10T10:00:00Z"
    },
    "access_token": "jwt-token"
  }
}

Errors:
- 400: Invalid input.
- 409: Email already registered.

## 1.2 Login

POST `/auth/login`

Request body:
{
  "email": "user@example.com",
  "password": "StrongPassword123"
}

Validation:
- Both fields required.
- Email must be valid.
- Password must be supplied.

Success: 200
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "uuid",
      "name": "Kajal",
      "email": "user@example.com"
    },
    "access_token": "jwt-token"
  }
}

Errors:
- 400: Invalid input.
- 401: Invalid email or password.

## 1.3 Logout

POST `/auth/logout`

Request body: None.

Success: 200
{
  "success": true,
  "message": "Logout successful",
  "data": null
}

The frontend removes its stored authentication token. If server-managed refresh tokens or cookies are introduced, logout must revoke or clear them too.

Errors:
- 401: Authentication required.

## 1.4 Get Current User

GET `/auth/me`

Request body: None.

Query parameters: None.

Success: 200
{
  "success": true,
  "message": "Current user retrieved",
  "data": {
    "id": "uuid",
    "name": "Kajal",
    "email": "user@example.com",
    "phone": "9876543210",
    "address": "Kolhapur",
    "profile_photo": null,
    "created_at": "2026-12-10T10:00:00Z"
  }
}

Errors:
- 401: Invalid or expired token.

---

# 2. USERS

## 2.1 Get User Profile

GET `/users/me`

Request body: None.

Query parameters: None.

Success: 200
{
  "success": true,
  "message": "Profile retrieved",
  "data": {
    "id": "uuid",
    "name": "Kajal",
    "email": "user@example.com",
    "phone": "9876543210",
    "address": "Kolhapur",
    "profile_photo": null,
    "created_at": "2026-12-10T10:00:00Z"
  }
}

Errors:
- 401: Unauthorized.

## 2.2 Update User Profile

PATCH `/users/me`

Request body:
{
  "name": "Kajal Kothalkar",
  "phone": "9876543210",
  "address": "Kolhapur, Maharashtra"
}

Validation:
- All fields optional.
- At least one field must be supplied.
- name: maximum 150 characters.
- phone: valid when supplied.
- address: maximum 500 characters.
- Email and password cannot be changed through this endpoint.

Success: 200
{
  "success": true,
  "message": "Profile updated",
  "data": {
    "id": "uuid",
    "name": "Kajal Kothalkar",
    "email": "user@example.com",
    "phone": "9876543210",
    "address": "Kolhapur, Maharashtra",
    "profile_photo": null
  }
}

Errors:
- 400: Invalid input.
- 401: Unauthorized.

## 2.3 Change Password

PATCH `/users/me/password`

Request body:
{
  "current_password": "OldPassword123",
  "new_password": "NewPassword123"
}

Validation:
- Both fields required.
- New password minimum 8 characters.
- New password must differ from current password.

Success: 200
{
  "success": true,
  "message": "Password changed successfully",
  "data": null
}

Errors:
- 400: Invalid input.
- 401: Current password is incorrect.

## 2.4 Update Profile Photo

PATCH `/users/me/profile-photo`

Content-Type: `multipart/form-data`

Request body:
- `photo`: image file.

Validation:
- Photo is required.
- Only supported image formats (JPEG, PNG, WebP).
- Maximum file size: 5 MB.
- Store the file and save its URL/path in `profile_photo`.

Success: 200
{
  "success": true,
  "message": "Profile photo updated",
  "data": {
    "profile_photo": "https://example.com/uploads/profile.jpg"
  }
}

Errors:
- 400: Invalid file or unsupported format.
- 413: File too large.

---

# 3. ACCOUNTS

Supported account types:
- Salary Account
- Savings Account
- Cash Wallet

## 3.1 Initialize Accounts

POST `/accounts/initialize`

Request body:
{
  "accounts": [
    {
      "type": "Salary Account",
      "balance": 30000
    },
    {
      "type": "Savings Account",
      "balance": 10000
    },
    {
      "type": "Cash Wallet",
      "balance": 2000
    }
  ]
}

Validation:
- Exactly three accounts must be provided.
- Each supported account type must appear exactly once.
- Balance is required and must be greater than or equal to zero.
- Balance must have at most two decimal places.
- Initialization must happen only once per user.
- Create all three accounts atomically.

Success: 201
{
  "success": true,
  "message": "Accounts initialized successfully",
  "data": [
    {
      "id": "uuid-1",
      "type": "Salary Account",
      "balance": "30000.00"
    },
    {
      "id": "uuid-2",
      "type": "Savings Account",
      "balance": "10000.00"
    },
    {
      "id": "uuid-3",
      "type": "Cash Wallet",
      "balance": "2000.00"
    }
  ]
}

Errors:
- 400: Missing or invalid account.
- 409: Accounts already initialized.

## 3.2 Get All Accounts

GET `/accounts`

Request body: None.

Query parameters: None.

Success: 200
{
  "success": true,
  "message": "Accounts retrieved",
  "data": [
    {
      "id": "uuid-1",
      "type": "Salary Account",
      "balance": "30000.00",
      "reserved_amount": "5000.00",
      "available_balance": "25000.00"
    },
    {
      "id": "uuid-2",
      "type": "Savings Account",
      "balance": "10000.00",
      "reserved_amount": "0.00",
      "available_balance": "10000.00"
    },
    {
      "id": "uuid-3",
      "type": "Cash Wallet",
      "balance": "2000.00",
      "reserved_amount": "0.00",
      "available_balance": "2000.00"
    }
  ]
}

Errors:
- 401: Unauthorized.
- 404: Accounts not initialized.

## 3.3 Get Account Details

GET `/accounts/:id`

Request body: None.

Query parameters: None.

Success: 200
{
  "success": true,
  "message": "Account retrieved",
  "data": {
    "id": "uuid",
    "type": "Savings Account",
    "balance": "10000.00",
    "reserved_amount": "0.00",
    "available_balance": "10000.00",
    "created_at": "2026-12-10T10:00:00Z"
  }
}

Errors:
- 400: Invalid UUID.
- 404: Account not found or does not belong to the user.

## 3.4 Get Account Transactions

GET `/accounts/:id/transactions`

Query parameters:
- month: optional, YYYY-MM.
- startDate: optional, YYYY-MM-DD.
- endDate: optional, YYYY-MM-DD.
- type: optional transaction type.
- page: default 1.
- limit: default 10, maximum 100.

Success: 200
{
  "success": true,
  "message": "Account transactions retrieved",
  "data": {
    "items": [
      {
        "id": "uuid",
        "name": "Grocery",
        "type": "Expense",
        "amount": "1500.00",
        "transaction_date": "2026-12-05"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "totalPages": 1
    }
  }
}

Errors:
- 400: Invalid filter.
- 404: Account not found.

---

# 4. TRANSACTIONS

Supported types:
- Salary
- Other Income
- Expense
- Account Transfer
- Future Plan Reserve
- Future Plan Release

For normal transaction creation, the frontend can create Salary, Other Income, Expense and Account Transfer records.

Reserve and Release records are created internally through Future Plan APIs.

## 4.1 Create Transaction

POST `/transactions`

### Salary request
{
  "name": "December Salary",
  "type": "Salary",
  "to_account_id": "salary-account-uuid",
  "amount": 50000,
  "transaction_date": "2026-12-01",
  "description": "Monthly salary"
}

### Other Income request
{
  "name": "Freelance Payment",
  "type": "Other Income",
  "to_account_id": "savings-account-uuid",
  "amount": 5000,
  "transaction_date": "2026-12-05",
  "description": "Freelance work"
}

### Expense request
{
  "name": "Electricity Bill",
  "type": "Expense",
  "from_account_id": "savings-account-uuid",
  "amount": 1500,
  "transaction_date": "2026-12-05",
  "description": "Monthly bill"
}

### Account Transfer request
{
  "name": "Savings Transfer",
  "type": "Account Transfer",
  "from_account_id": "salary-account-uuid",
  "to_account_id": "savings-account-uuid",
  "amount": 10000,
  "transaction_date": "2026-12-06",
  "description": "Monthly savings"
}

Validation:
- name: required, maximum 150 characters.
- type: required, one of the supported types.
- amount: required, greater than zero, maximum two decimal places.
- transaction_date: required, valid date.
- description: optional.
- Salary: destination must be the user's Salary Account.
- Other Income: destination must be one of the user's accounts.
- Expense: source must be Savings Account or Cash Wallet.
- Account Transfer: both accounts required and must be different.
- Account IDs must belong to the authenticated user.
- Sufficient balance must be available for outgoing transactions.
- Financial effects and transaction creation must happen atomically.

Success: 201
{
  "success": true,
  "message": "Transaction created",
  "data": {
    "id": "uuid",
    "name": "Electricity Bill",
    "type": "Expense",
    "from_account_id": "savings-account-uuid",
    "to_account_id": null,
    "future_plan_id": null,
    "amount": "1500.00",
    "transaction_date": "2026-12-05",
    "description": "Monthly bill",
    "created_at": "2026-12-10T10:00:00Z"
  }
}

Errors:
- 400: Invalid input.
- 404: Account not found.
- 422: Insufficient balance or invalid account combination.

## 4.2 Get Transaction History

GET `/transactions`

Query parameters:
- type: optional transaction type.
- accountId: optional account UUID.
- startDate: optional YYYY-MM-DD.
- endDate: optional YYYY-MM-DD.
- month: optional YYYY-MM.
- search: optional transaction name search.
- page: default 1.
- limit: default 10, maximum 100.
- sortBy: transaction_date or created_at.
- sortOrder: asc or desc, default desc.

Success: 200
{
  "success": true,
  "message": "Transactions retrieved",
  "data": {
    "items": [
      {
        "id": "uuid",
        "name": "Electricity Bill",
        "type": "Expense",
        "from_account_id": "uuid",
        "to_account_id": null,
        "future_plan_id": null,
        "amount": "1500.00",
        "transaction_date": "2026-12-05",
        "description": "Monthly bill"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 25,
      "totalPages": 3
    }
  }
}

Errors:
- 400: Invalid query parameters.

## 4.3 Get Transaction Details

GET `/transactions/:id`

Request body: None.

Query parameters: None.

Success: 200
{
  "success": true,
  "message": "Transaction retrieved",
  "data": {
    "id": "uuid",
    "name": "Electricity Bill",
    "type": "Expense",
    "from_account_id": "uuid",
    "to_account_id": null,
    "future_plan_id": null,
    "amount": "1500.00",
    "transaction_date": "2026-12-05",
    "description": "Monthly bill",
    "created_at": "2026-12-10T10:00:00Z",
    "updated_at": "2026-12-10T10:00:00Z"
  }
}

Errors:
- 400: Invalid UUID.
- 404: Transaction not found.

## 4.4 Update Transaction

PATCH `/transactions/:id`

Request body:
{
  "name": "Updated Electricity Bill",
  "amount": 1800,
  "transaction_date": "2026-12-06",
  "description": "Updated bill"
}

All fields optional, but at least one field required.

Validation:
- Same financial rules as transaction creation.
- Changing transaction type or account references must use the complete required field combination.
- The previous financial effect must be reversed before applying the updated effect.
- The entire operation must be atomic.
- Reserve/Release transactions cannot be edited through this endpoint.

Success: 200
{
  "success": true,
  "message": "Transaction updated",
  "data": {
    "id": "uuid",
    "name": "Updated Electricity Bill",
    "type": "Expense",
    "amount": "1800.00",
    "transaction_date": "2026-12-06",
    "description": "Updated bill"
  }
}

Errors:
- 400: Invalid input.
- 404: Transaction not found.
- 422: Updated transaction violates financial rules.

## 4.5 Delete Transaction

DELETE `/transactions/:id`

Request body: None.

Query parameters: None.

Validation:
- Reverse the transaction's financial effect.
- Do not allow deletion if reversal would violate financial rules.
- Reserve/Release transactions cannot be deleted directly through this endpoint.
- Operation must be atomic.

Success: 200
{
  "success": true,
  "message": "Transaction deleted successfully",
  "data": null
}

Errors:
- 404: Transaction not found.
- 422: Cannot reverse this transaction because the resulting account balance would be invalid.

---

# 5. FUTURE PLANS

## 5.1 Create Future Plan

POST `/future-plans`

Request body:
{
  "name": "Buy Laptop",
  "account_id": "salary-account-uuid",
  "target_amount": 80000
}

Validation:
- name: required, maximum 150 characters.
- account_id: required, must belong to the user.
- target_amount: required, greater than zero.
- Account must be an eligible reservation source.
- saved_amount starts at zero.

Success: 201
{
  "success": true,
  "message": "Future plan created",
  "data": {
    "id": "uuid",
    "name": "Buy Laptop",
    "account_id": "salary-account-uuid",
    "target_amount": "80000.00",
    "saved_amount": "0.00",
    "remaining_amount": "80000.00"
  }
}

Errors:
- 400: Invalid input.
- 404: Account not found.
- 422: Invalid reservation account.

## 5.2 Get All Future Plans

GET `/future-plans`

Query parameters:
- status: optional, active or completed.
- page: default 1.
- limit: default 10, maximum 100.

Success: 200
{
  "success": true,
  "message": "Future plans retrieved",
  "data": {
    "items": [
      {
        "id": "uuid",
        "name": "Buy Laptop",
        "account_id": "uuid",
        "target_amount": "80000.00",
        "saved_amount": "20000.00",
        "remaining_amount": "60000.00",
        "status": "active"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "totalPages": 1
    }
  }
}

Errors:
- 400: Invalid query parameters.

## 5.3 Get Future Plan Details

GET `/future-plans/:id`

Success: 200
{
  "success": true,
  "message": "Future plan retrieved",
  "data": {
    "id": "uuid",
    "name": "Buy Laptop",
    "account_id": "uuid",
    "target_amount": "80000.00",
    "saved_amount": "20000.00",
    "remaining_amount": "60000.00",
    "status": "active",
    "created_at": "2026-12-10T10:00:00Z"
  }
}

Errors:
- 400: Invalid UUID.
- 404: Plan not found.

## 5.4 Update Future Plan

PATCH `/future-plans/:id`

Request body:
{
  "name": "Buy New Laptop",
  "target_amount": 90000
}

Validation:
- All fields optional; at least one required.
- name maximum 150 characters.
- target_amount must be positive.
- Target amount cannot be less than the currently saved amount.
- account_id, if changed, must be an eligible account belonging to the user.
- Account changes must not silently alter historical transactions.

Success: 200
{
  "success": true,
  "message": "Future plan updated",
  "data": {
    "id": "uuid",
    "name": "Buy New Laptop",
    "target_amount": "90000.00",
    "saved_amount": "20000.00",
    "remaining_amount": "70000.00"
  }
}

Errors:
- 400: Invalid input.
- 404: Plan not found.
- 422: Target amount cannot be below saved amount.

## 5.5 Delete Future Plan

DELETE `/future-plans/:id`

Request body: None.

Validation:
- Release all remaining reserved money to the plan's designated source account according to the applicable reservation rules.
- Create a Future Plan Release transaction for the released amount.
- Preserve all historical reserve/release transactions.
- Archive the plan rather than physically deleting its historical record.
- Operation must be atomic.

Success: 200
{
  "success": true,
  "message": "Future plan archived and reserved amount released",
  "data": {
    "id": "uuid",
    "released_amount": "20000.00",
    "status": "archived"
  }
}

Errors:
- 404: Plan not found.
- 422: Release operation cannot be completed.

## 5.6 Reserve Money

POST `/future-plans/:id/reserve`

Request body:
{
  "amount": 10000,
  "transaction_date": "2026-12-10",
  "description": "Monthly allocation"
}

Validation:
- amount required and greater than zero.
- amount must not exceed available balance in the selected reservation source account.
- amount must not make saved_amount exceed target_amount.
- Plan must be active.
- Create a Future Plan Reserve transaction.
- Update saved_amount atomically.

Success: 201
{
  "success": true,
  "message": "Amount reserved successfully",
  "data": {
    "plan_id": "uuid",
    "transaction_id": "uuid",
    "reserved_amount": "10000.00",
    "saved_amount": "30000.00",
    "remaining_amount": "50000.00"
  }
}

Errors:
- 400: Invalid amount or date.
- 404: Plan not found.
- 422: Insufficient available balance or target amount exceeded.

## 5.7 Release Money

POST `/future-plans/:id/release`

Request body:
{
  "amount": 5000,
  "transaction_date": "2026-12-10",
  "description": "Reservation release"
}

Validation:
- amount required and greater than zero.
- amount cannot exceed the saved amount.
- Plan must be active.
- Release money to the designated account.
- Create a Future Plan Release transaction.
- Update saved_amount atomically.

Success: 201
{
  "success": true,
  "message": "Amount released successfully",
  "data": {
    "plan_id": "uuid",
    "transaction_id": "uuid",
    "released_amount": "5000.00",
    "saved_amount": "25000.00",
    "remaining_amount": "55000.00"
  }
}

Errors:
- 400: Invalid input.
- 404: Plan not found.
- 422: Release amount exceeds saved amount.

## 5.8 Get Future Plan Transactions

GET `/future-plans/:id/transactions`

Query parameters:
- startDate: optional.
- endDate: optional.
- page: default 1.
- limit: default 10.

Success: 200
{
  "success": true,
  "message": "Plan transactions retrieved",
  "data": {
    "items": [
      {
        "id": "uuid",
        "name": "Buy Laptop",
        "type": "Future Plan Reserve",
        "amount": "10000.00",
        "transaction_date": "2026-12-10"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "totalPages": 1
    }
  }
}

Errors:
- 404: Plan not found.
- 400: Invalid query parameters.

---

# 6. STATUTORY RECORDS – PF AND ESI

Supported types:
- PF
- ESI

## 6.1 Create Statutory Record

POST `/statutory-records`

Request body:
{
  "type": "PF",
  "name": "December PF",
  "amount": 1800,
  "record_month": "2026-12-01"
}

Validation:
- type: required, PF or ESI.
- name: optional, maximum 150 characters.
- amount: required, greater than zero, maximum two decimal places.
- record_month: required, must be the first day of a month.
- Only one record of each type per user per month.

Success: 201
{
  "success": true,
  "message": "Statutory record created",
  "data": {
    "id": "uuid",
    "type": "PF",
    "name": "December PF",
    "amount": "1800.00",
    "record_month": "2026-12-01"
  }
}

Errors:
- 400: Invalid input.
- 409: Record already exists for this type and month.

## 6.2 Get Statutory Records

GET `/statutory-records`

Query parameters:
- type: optional PF or ESI.
- month: optional YYYY-MM.
- year: optional YYYY.
- page: default 1.
- limit: default 10, maximum 100.

Success: 200
{
  "success": true,
  "message": "Statutory records retrieved",
  "data": {
    "items": [
      {
        "id": "uuid",
        "type": "PF",
        "name": "December PF",
        "amount": "1800.00",
        "record_month": "2026-12-01"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "totalPages": 1
    }
  }
}

Errors:
- 400: Invalid filters.

## 6.3 Get Statutory Record Details

GET `/statutory-records/:id`

Success: 200
{
  "success": true,
  "message": "Statutory record retrieved",
  "data": {
    "id": "uuid",
    "type": "PF",
    "name": "December PF",
    "amount": "1800.00",
    "record_month": "2026-12-01"
  }
}

Errors:
- 400: Invalid UUID.
- 404: Record not found.

## 6.4 Update Statutory Record

PATCH `/statutory-records/:id`

Request body:
{
  "name": "Updated December PF",
  "amount": 2000
}

Validation:
- All fields optional; at least one required.
- Same amount and name validation as creation.
- Changing type or month must not create a duplicate record.

Success: 200
{
  "success": true,
  "message": "Statutory record updated",
  "data": {
    "id": "uuid",
    "type": "PF",
    "name": "Updated December PF",
    "amount": "2000.00",
    "record_month": "2026-12-01"
  }
}

Errors:
- 400: Invalid input.
- 404: Record not found.
- 409: Duplicate record.

## 6.5 Delete Statutory Record

DELETE `/statutory-records/:id`

Request body: None.

Success: 200
{
  "success": true,
  "message": "Statutory record deleted",
  "data": null
}

Errors:
- 404: Record not found.

## 6.6 Get PF and ESI Summary

GET `/statutory-records/summary`

Query parameters:
- year: optional YYYY.
- type: optional PF or ESI.

Success: 200
{
  "success": true,
  "message": "Statutory summary retrieved",
  "data": {
    "PF": {
      "total": "12000.00",
      "record_count": 12
    },
    "ESI": {
      "total": "2400.00",
      "record_count": 12
    }
  }
}

Errors:
- 400: Invalid year or type.

---

# 7. BUDGETS

A single monthly budget applies to all expenses. An unchanged amount carries forward until a new amount becomes effective.

## 7.1 Create or Schedule Budget

POST `/budgets`

Request body:
{
  "amount": 15000,
  "effective_from": "2026-12-01"
}

Validation:
- amount required and greater than zero.
- effective_from must be the first day of a month.
- Only one budget change per user per effective month.
- A new amount applies from its effective month onward.
- Past effective dates must not silently rewrite existing historical budget records.

Success: 201
{
  "success": true,
  "message": "Budget saved",
  "data": {
    "id": "uuid",
    "amount": "15000.00",
    "effective_from": "2026-12-01"
  }
}

Errors:
- 400: Invalid input.
- 409: Budget already exists for the effective month.

## 7.2 Get Applicable Budget

GET `/budgets/current`

Query parameters:
- month: optional YYYY-MM; defaults to current month.

Success: 200
{
  "success": true,
  "message": "Applicable budget retrieved",
  "data": {
    "amount": "15000.00",
    "effective_from": "2026-12-01",
    "selected_month": "2026-12"
  }
}

Errors:
- 400: Invalid month.
- 404: No budget has been configured.

## 7.3 Get Budget History

GET `/budgets`

Query parameters:
- page: default 1.
- limit: default 10, maximum 100.
- sortOrder: asc or desc, default desc.

Success: 200
{
  "success": true,
  "message": "Budget history retrieved",
  "data": {
    "items": [
      {
        "id": "uuid",
        "amount": "15000.00",
        "effective_from": "2026-12-01"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "totalPages": 1
    }
  }
}

Errors:
- 400: Invalid query parameters.

## 7.4 Get Budget Summary

GET `/budgets/summary`

Query parameters:
- month: optional YYYY-MM; defaults to current month.

Success: 200
{
  "success": true,
  "message": "Budget summary retrieved",
  "data": {
    "month": "2026-12",
    "budget_amount": "15000.00",
    "spent_amount": "5000.00",
    "remaining_amount": "10000.00",
    "usage_percentage": 33.33
  }
}

Errors:
- 400: Invalid month.
- 404: No applicable budget found.

## 7.5 Update Budget Record

PATCH `/budgets/:id`

Request body:
{
  "amount": 18000
}

Validation:
- amount must be greater than zero.
- The effective month cannot conflict with another budget record.
- Changes to historical budget records must be handled carefully because they affect historical summaries.

Success: 200
{
  "success": true,
  "message": "Budget updated",
  "data": {
    "id": "uuid",
    "amount": "18000.00",
    "effective_from": "2026-12-01"
  }
}

Errors:
- 400: Invalid input.
- 404: Budget record not found.
- 409: Duplicate effective month.

## 7.6 Delete Budget Record

DELETE `/budgets/:id`

Request body: None.

Validation:
- Removing a budget change means the previous applicable budget continues for that month and subsequent months until another change becomes effective.
- Prevent deletion if it would leave an invalid budget history, if applicable.

Success: 200
{
  "success": true,
  "message": "Budget record deleted",
  "data": null
}

Errors:
- 404: Budget record not found.
- 422: Budget record cannot be deleted.

---

# 8. DASHBOARD

All dashboard data is calculated from accounts, transactions, future plans and budgets.

## 8.1 Get Complete Dashboard

GET `/dashboard`

Query parameters:
- month: optional YYYY-MM; defaults to current month.

Request body: None.

Success: 200
{
  "success": true,
  "message": "Dashboard data retrieved",
  "data": {
    "month": "2026-12",
    "accounts": {
      "total_balance": "42000.00",
      "reserved_amount": "5000.00",
      "available_salary_balance": "25000.00"
    },
    "income": {
      "salary": "50000.00",
      "other_income": "5000.00",
      "total": "55000.00"
    },
    "expenses": {
      "total": "13000.00"
    },
    "savings": {
      "total": "10000.00"
    },
    "budget": {
      "amount": "15000.00",
      "spent": "5000.00",
      "remaining": "10000.00"
    },
    "future_plans": {
      "total_target": "100000.00",
      "total_saved": "20000.00",
      "total_remaining": "80000.00"
    }
  }
}

Errors:
- 400: Invalid month.
- 404: Accounts not initialized.

## 8.2 Account Summary

GET `/dashboard/account-summary`

Query parameters: None.

Success: 200
{
  "success": true,
  "message": "Account summary retrieved",
  "data": {
    "total_balance": "42000.00",
    "accounts": [
      {
        "type": "Salary Account",
        "balance": "30000.00",
        "reserved_amount": "5000.00",
        "available_balance": "25000.00"
      },
      {
        "type": "Savings Account",
        "balance": "10000.00",
        "reserved_amount": "0.00",
        "available_balance": "10000.00"
      },
      {
        "type": "Cash Wallet",
        "balance": "2000.00",
        "reserved_amount": "0.00",
        "available_balance": "2000.00"
      }
    ]
  }
}

## 8.3 Income and Expense Summary

GET `/dashboard/income-expense`

Query parameters:
- month: optional YYYY-MM.

Success: 200
{
  "success": true,
  "message": "Income and expense summary retrieved",
  "data": {
    "month": "2026-12",
    "salary": "50000.00",
    "other_income": "5000.00",
    "total_income": "55000.00",
    "total_expense": "13000.00"
  }
}

## 8.4 Savings Summary

GET `/dashboard/savings-summary`

Query parameters:
- month: optional YYYY-MM.

Success: 200
{
  "success": true,
  "message": "Savings summary retrieved",
  "data": {
    "month": "2026-12",
    "salary": "50000.00",
    "other_income": "5000.00",
    "expenses": "13000.00",
    "net_savings": "42000.00"
  }
}

The exact savings calculation shown in the UI should be defined consistently with the selected dashboard metric. Account transfers must not count as income or expenses.

## 8.5 Budget Summary

GET `/dashboard/budget-summary`

Query parameters:
- month: optional YYYY-MM.

Success: 200

Same data structure as `/budgets/summary`.

## 8.6 Future Plans Summary

GET `/dashboard/future-plans-summary`

Query parameters: None.

Success: 200
{
  "success": true,
  "message": "Future plans summary retrieved",
  "data": {
    "total_target": "100000.00",
    "total_saved": "20000.00",
    "total_remaining": "80000.00",
    "plans_count": 2
  }
}

## 8.7 Recent Transactions

GET `/dashboard/recent-transactions`

Query parameters:
- limit: optional, default 5, maximum 20.

Success: 200
{
  "success": true,
  "message": "Recent transactions retrieved",
  "data": [
    {
      "id": "uuid",
      "name": "Electricity Bill",
      "type": "Expense",
      "amount": "1500.00",
      "transaction_date": "2026-12-10"
    }
  ]
}

Errors:
- 400: Invalid query parameters.

---

# 9. EXPENSES

Expenses are stored in the transactions table. This module provides expense-specific views.

## 9.1 Get Expenses

GET `/expenses`

Query parameters:
- month: optional YYYY-MM.
- startDate: optional YYYY-MM-DD.
- endDate: optional YYYY-MM-DD.
- accountId: optional UUID.
- search: optional expense name.
- page: default 1.
- limit: default 10, maximum 100.

Success: 200
{
  "success": true,
  "message": "Expenses retrieved",
  "data": {
    "items": [
      {
        "id": "uuid",
        "name": "Groceries",
        "amount": "2000.00",
        "from_account_id": "uuid",
        "transaction_date": "2026-12-05",
        "description": "Monthly groceries"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "totalPages": 1
    }
  }
}

Errors:
- 400: Invalid filters.

## 9.2 Expense Summary

GET `/expenses/summary`

Query parameters:
- month: optional YYYY-MM.
- startDate: optional YYYY-MM-DD.
- endDate: optional YYYY-MM-DD.
- accountId: optional UUID.

Success: 200
{
  "success": true,
  "message": "Expense summary retrieved",
  "data": {
    "total_expense": "13000.00",
    "transaction_count": 8
  }
}

Errors:
- 400: Invalid filters.

---

# 10. SAVINGS

Savings are calculated using account and transaction data. There is no separate savings table.

## 10.1 Savings Summary

GET `/savings/summary`

Query parameters:
- month: optional YYYY-MM.

Success: 200
{
  "success": true,
  "message": "Savings summary retrieved",
  "data": {
    "month": "2026-12",
    "salary": "50000.00",
    "other_income": "5000.00",
    "expenses": "13000.00",
    "net_savings": "42000.00",
    "account_balances": {
      "salary_account": "30000.00",
      "savings_account": "10000.00",
      "cash_wallet": "2000.00"
    }
  }
}

Errors:
- 400: Invalid month.

## 10.2 Savings History

GET `/savings/history`

Query parameters:
- month: optional YYYY-MM.
- startDate: optional YYYY-MM-DD.
- endDate: optional YYYY-MM-DD.
- page: default 1.
- limit: default 10, maximum 100.

Success: 200
{
  "success": true,
  "message": "Savings history retrieved",
  "data": {
    "items": [
      {
        "id": "uuid",
        "name": "Savings Transfer",
        "type": "Account Transfer",
        "amount": "10000.00",
        "transaction_date": "2026-12-06"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "totalPages": 1
    }
  }
}

Errors:
- 400: Invalid filters.

---

# 11. BACKUP AND RESTORE

## 11.1 Export Backup

GET `/backup/export`

Request body: None.

Query parameters: None.

Success: 200

Returns a downloadable JSON backup file containing the authenticated user's:
- User profile data (excluding password hash).
- Accounts.
- Transactions.
- Future plans.
- Statutory records.
- Budgets.

Errors:
- 401: Unauthorized.
- 500: Export failed.

## 11.2 Restore Backup

POST `/backup/restore`

Content-Type: `multipart/form-data`

Request body:
- `file`: JSON backup file.

Validation:
- File is required.
- File must be valid JSON.
- File must match the expected backup format and version.
- Validate all records and relationships.
- Data must belong to the authenticated user.
- Restore must be atomic.
- Do not overwrite existing user data without an explicit restore strategy.

Success: 200
{
  "success": true,
  "message": "Backup restored successfully",
  "data": {
    "accounts_restored": 3,
    "transactions_restored": 20,
    "future_plans_restored": 2,
    "statutory_records_restored": 10,
    "budgets_restored": 3
  }
}

Errors:
- 400: Invalid backup file.
- 409: Restore conflicts with existing data.
- 422: Invalid relationships or inconsistent financial data.

---

# COMMON VALIDATION AND ERROR RULES

## HTTP status codes

200 – Successful request.
201 – Resource created.
204 – Successful deletion with no response body, if used.
400 – Invalid request or query parameters.
401 – Authentication required or token invalid.
403 – Access forbidden.
404 – Requested resource not found.
409 – Duplicate or conflicting data.
413 – Uploaded file too large.
422 – Business rule validation failed.
500 – Internal server error.

## General validation

1. All UUID fields must contain valid UUIDs.
2. Monetary values must be positive where required.
3. Monetary values must have at most two decimal places.
4. Dates must use YYYY-MM-DD.
5. Month parameters must use YYYY-MM.
6. Pagination page must be at least 1.
7. Pagination limit must be between 1 and 100.
8. Start date cannot be later than end date.
9. Every database query must be scoped to the authenticated user.
10. Passwords must never be returned in API responses.

## Financial consistency

1. All account balance updates must use database transactions.
2. Transfers must update both accounts atomically.
3. Reserve and release operations must update plan amounts and transaction history atomically.
4. Account transfers are neither income nor expenses.
5. Future Plan reservations do not reduce the actual account balance.
6. Reserved amounts must be subtracted when calculating available balance.
7. Editing or deleting a financial transaction must correctly reverse its old effect.
8. A transaction must not modify another user's accounts or plans.
9. Archived future plans and their transaction history must remain accessible where needed.
10. Use PostgreSQL NUMERIC for monetary amounts, never floating-point database columns.
