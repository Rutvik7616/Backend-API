# BookSlot Backend - Design Document

## 1. Overview

BookSlot is an appointment booking platform that allows business owners to offer services and manage availability, while customers can browse available slots and book appointments.

---

## 2. Database Schema

### 2.1 Entity Relationship Diagram (Conceptual)

```
User (1) ──→ (many) BusinessProfile
User (1) ──→ (many) Booking
BusinessProfile (1) ──→ (many) Service
BusinessProfile (1) ──→ (many) Availability
Service (1) ──→ (many) Booking
Booking (many) ──→ (1) TimeSlot
TimeSlot (1) ──→ (1) Availability
```

### 2.2 Tables and Fields

#### **Users Table**
Purpose: Stores both business owners and customers

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| id | UUID | PRIMARY KEY | Auto-generated |
| email | VARCHAR(255) | UNIQUE, NOT NULL | Login identifier |
| password | VARCHAR(255) | NOT NULL | Bcrypt hashed |
| role | ENUM('OWNER', 'CUSTOMER') | NOT NULL | Role-based access |
| firstName | VARCHAR(100) | NOT NULL | |
| lastName | VARCHAR(100) | NOT NULL | |
| createdAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | |
| updatedAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | |

**Design Rationale:** Single users table with role field simplifies auth logic while maintaining clear separation of business logic via role-based guards.

---

#### **BusinessProfiles Table**
Purpose: Stores business details for owner accounts

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| id | UUID | PRIMARY KEY | |
| userId | UUID | FOREIGN KEY → Users.id, UNIQUE, NOT NULL | One profile per owner |
| businessName | VARCHAR(255) | NOT NULL | |
| description | TEXT | NULLABLE | |
| phone | VARCHAR(20) | NULLABLE | |
| createdAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | |
| updatedAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | |

**Design Rationale:** Separate profile table allows optional business info while keeping Users table lean. UNIQUE constraint ensures one profile per owner.

---

#### **Services Table**
Purpose: Stores services offered by a business

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| id | UUID | PRIMARY KEY | |
| businessProfileId | UUID | FOREIGN KEY → BusinessProfiles.id, NOT NULL | Owner of service |
| name | VARCHAR(255) | NOT NULL | e.g., "Haircut" |
| description | TEXT | NULLABLE | |
| durationMinutes | INT | NOT NULL | Must be > 0 |
| pricePerSlot | DECIMAL(10,2) | NOT NULL | Must be >= 0 |
| isActive | BOOLEAN | NOT NULL, DEFAULT TRUE | Soft delete capability |
| createdAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | |
| updatedAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | |

**Design Rationale:** `durationMinutes` and `pricePerSlot` are together on service to represent one consistent offering. `isActive` prevents cascade deletes breaking existing bookings.

---

#### **Availabilities Table**
Purpose: Stores weekly recurring availability windows

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| id | UUID | PRIMARY KEY | |
| businessProfileId | UUID | FOREIGN KEY → BusinessProfiles.id, NOT NULL | Owner |
| dayOfWeek | INT | NOT NULL (0-6) | 0=Monday, 6=Sunday |
| startTime | TIME | NOT NULL | e.g., "09:00:00" |
| endTime | TIME | NOT NULL | e.g., "17:00:00" |
| isRecurring | BOOLEAN | NOT NULL, DEFAULT TRUE | For future multi-week support |
| createdAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | |
| updatedAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | |
| CONSTRAINT | | CHECK (startTime < endTime) | Logical consistency |
| CONSTRAINT | | UNIQUE(businessProfileId, dayOfWeek) | One slot per day per owner |

**Design Rationale:** Weekly recurring pattern matches brief requirement. CHECK constraint prevents invalid time ranges. UNIQUE ensures no conflicts in definition.

---

#### **Bookings Table**
Purpose: Stores customer bookings

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| id | UUID | PRIMARY KEY | |
| serviceId | UUID | FOREIGN KEY → Services.id, NOT NULL | Service booked |
| customerId | UUID | FOREIGN KEY → Users.id, NOT NULL | Who booked (role=CUSTOMER) |
| bookingDate | DATE | NOT NULL | Appointment date |
| startTime | TIME | NOT NULL | When slot starts |
| endTime | TIME | NOT NULL | When slot ends (derived from duration) |
| status | ENUM('PENDING', 'CONFIRMED', 'COMPLETED', 'NO_SHOW', 'CANCELLED') | NOT NULL, DEFAULT 'PENDING' | Booking state |
| notes | TEXT | NULLABLE | Customer notes |
| createdAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | |
| updatedAt | TIMESTAMP | NOT NULL, DEFAULT NOW() | |
| CONSTRAINT | | UNIQUE(serviceId, bookingDate, startTime) | Prevent double-booking exact slots |

**Design Rationale:** 
- `startTime` + `endTime` tuple uniquely identifies a slot on a date for a service
- UNIQUE constraint at DB level prevents race conditions in concurrent bookings
- `status` enum tracks booking lifecycle
- `customerId` tracks who can cancel/view own booking

---

### 2.3 Key Design Decisions

1. **Single Users Table with Role Field**
   - Simpler auth flow
   - Clear role-based access control via guards
   - Alternative: Separate tables (User, Owner, Customer) - rejected for complexity

2. **Availability as Weekly Recurring**
   - Matches brief requirement ("weekly availability")
   - Easy to compute available slots for any future date
   - Alternative: Per-date availability entries - rejected as harder to manage

3. **Booking Status Enum**
   - Tracks full lifecycle: PENDING → CONFIRMED → COMPLETED or NO_SHOW
   - CANCELLED separates from deleted
   - Allows viewing booking history

4. **UNIQUE Constraint on (serviceId, bookingDate, startTime)**
   - Prevents double-booking at database level
   - More reliable than application-level checks alone
   - Protects against race conditions

5. **isActive Flag on Services**
   - Soft delete instead of hard delete
   - Prevents cascade breaking existing bookings
   - Allows viewing past bookings' service names

---

## 3. API Surface

### 3.1 Authentication Endpoints

#### **POST /auth/register**
- **Access:** Public
- **Body:**
  ```json
  {
    "email": "string",
    "password": "string (min 8 chars)",
    "role": "OWNER" | "CUSTOMER",
    "firstName": "string",
    "lastName": "string"
  }
  ```
- **Response:** 201 Created
  ```json
  {
    "id": "uuid",
    "email": "string",
    "role": "OWNER" | "CUSTOMER",
    "accessToken": "jwt"
  }
  ```
- **Errors:**
  - 400: Email already exists
  - 400: Validation failed (password too short, missing fields)

#### **POST /auth/login**
- **Access:** Public
- **Body:**
  ```json
  {
    "email": "string",
    "password": "string"
  }
  ```
- **Response:** 200 OK
  ```json
  {
    "accessToken": "jwt",
    "user": {
      "id": "uuid",
      "email": "string",
      "role": "OWNER" | "CUSTOMER"
    }
  }
  ```
- **Errors:**
  - 401: Invalid credentials

---

### 3.2 Business Owner Endpoints

#### **POST /business-profile**
- **Access:** OWNER (authenticated)
- **Body:**
  ```json
  {
    "businessName": "string",
    "description": "string (optional)",
    "phone": "string (optional)"
  }
  ```
- **Response:** 201 Created
  ```json
  {
    "id": "uuid",
    "userId": "uuid",
    "businessName": "string",
    "description": "string",
    "phone": "string",
    "createdAt": "ISO8601"
  }
  ```
- **Errors:**
  - 401: Not authenticated
  - 403: User is not OWNER role
  - 409: Profile already exists for this owner

#### **GET /business-profile**
- **Access:** OWNER (authenticated)
- **Response:** 200 OK
  ```json
  {
    "id": "uuid",
    "userId": "uuid",
    "businessName": "string",
    "description": "string",
    "phone": "string"
  }
  ```
- **Errors:**
  - 401: Not authenticated
  - 403: User is not OWNER
  - 404: No profile found

#### **PUT /business-profile**
- **Access:** OWNER (authenticated)
- **Body:** Same as POST (all fields optional)
- **Response:** 200 OK (updated profile)
- **Errors:** Same as GET + 400 for validation

---

### 3.3 Service Management Endpoints

#### **POST /services**
- **Access:** OWNER (authenticated)
- **Body:**
  ```json
  {
    "name": "string",
    "description": "string (optional)",
    "durationMinutes": "int (> 0)",
    "pricePerSlot": "decimal (>= 0)"
  }
  ```
- **Response:** 201 Created
  ```json
  {
    "id": "uuid",
    "businessProfileId": "uuid",
    "name": "string",
    "description": "string",
    "durationMinutes": "int",
    "pricePerSlot": "decimal",
    "isActive": "true"
  }
  ```
- **Errors:**
  - 401: Not authenticated
  - 403: Not OWNER or no business profile
  - 400: Invalid duration (must be > 0)

#### **GET /services**
- **Access:** OWNER (authenticated) - returns own services
- **Query Params:** None
- **Response:** 200 OK
  ```json
  [
    {
      "id": "uuid",
      "name": "string",
      "durationMinutes": "int",
      "pricePerSlot": "decimal",
      "isActive": "boolean"
    }
  ]
  ```
- **Errors:** 401, 403

#### **GET /services/:id**
- **Access:** OWNER (must own the service)
- **Response:** 200 OK (single service object)
- **Errors:** 401, 403 (not owner), 404 (not found)

#### **PUT /services/:id**
- **Access:** OWNER (must own the service)
- **Body:** Same as POST (all optional)
- **Response:** 200 OK (updated service)
- **Errors:** 401, 403, 404

#### **DELETE /services/:id**
- **Access:** OWNER (must own the service)
- **Response:** 204 No Content
- **Behavior:** Soft delete (sets isActive to false)
- **Note:** Does not delete existing bookings; they retain service name via denormalization
- **Errors:** 401, 403, 404

---

### 3.4 Availability Management Endpoints

#### **POST /availability**
- **Access:** OWNER (authenticated)
- **Body:**
  ```json
  {
    "dayOfWeek": "int (0-6)",
    "startTime": "HH:MM:SS",
    "endTime": "HH:MM:SS"
  }
  ```
- **Response:** 201 Created
  ```json
  {
    "id": "uuid",
    "businessProfileId": "uuid",
    "dayOfWeek": "int",
    "startTime": "HH:MM:SS",
    "endTime": "HH:MM:SS"
  }
  ```
- **Errors:**
  - 401: Not authenticated
  - 403: Not OWNER or no business profile
  - 400: Invalid day (0-6), startTime >= endTime, or dayOfWeek already exists for owner
  - 409: Availability already exists for this day

#### **GET /availability**
- **Access:** OWNER (authenticated) - returns own availability
- **Response:** 200 OK
  ```json
  [
    {
      "id": "uuid",
      "dayOfWeek": "int",
      "startTime": "HH:MM:SS",
      "endTime": "HH:MM:SS"
    }
  ]
  ```
- **Errors:** 401, 403

#### **PUT /availability/:id**
- **Access:** OWNER (must own the availability)
- **Body:** Same as POST (all optional)
- **Response:** 200 OK
- **Errors:** 401, 403, 404, 400 (validation)

#### **DELETE /availability/:id**
- **Access:** OWNER (must own the availability)
- **Response:** 204 No Content
- **Behavior:** Hard delete (no existing bookings reference availability)
- **Errors:** 401, 403, 404

---

### 3.5 Booking Endpoints

#### **POST /bookings**
- **Access:** CUSTOMER (authenticated)
- **Body:**
  ```json
  {
    "serviceId": "uuid",
    "bookingDate": "YYYY-MM-DD",
    "startTime": "HH:MM:SS"
  }
  ```
- **Response:** 201 Created
  ```json
  {
    "id": "uuid",
    "serviceId": "uuid",
    "customerId": "uuid",
    "bookingDate": "YYYY-MM-DD",
    "startTime": "HH:MM:SS",
    "endTime": "HH:MM:SS",
    "status": "PENDING",
    "createdAt": "ISO8601"
  }
  ```
- **Errors:**
  - 401: Not authenticated
  - 403: Not CUSTOMER role
  - 404: Service not found or inactive
  - 400: Booking date in past, booking outside owner's availability, duration misalignment
  - 409: Slot already booked

#### **GET /bookings/my-bookings**
- **Access:** CUSTOMER (authenticated)
- **Query Params:** 
  - status (optional): Filter by status
  - from (optional): ISO date, filter bookings from this date
  - to (optional): ISO date, filter bookings until this date
- **Response:** 200 OK
  ```json
  [
    {
      "id": "uuid",
      "serviceId": "uuid",
      "serviceName": "string",
      "businessName": "string",
      "bookingDate": "YYYY-MM-DD",
      "startTime": "HH:MM:SS",
      "endTime": "HH:MM:SS",
      "price": "decimal",
      "status": "enum",
      "notes": "string"
    }
  ]
  ```
- **Errors:** 401, 403

#### **GET /bookings/available-slots/:serviceId**
- **Access:** CUSTOMER (authenticated)
- **Query Params:**
  - date: "YYYY-MM-DD" (required)
- **Response:** 200 OK
  ```json
  {
    "serviceId": "uuid",
    "serviceName": "string",
    "durationMinutes": "int",
    "pricePerSlot": "decimal",
    "date": "YYYY-MM-DD",
    "slots": [
      {
        "startTime": "HH:MM:SS",
        "endTime": "HH:MM:SS",
        "available": "boolean"
      }
    ]
  }
  ```
- **Errors:**
  - 401: Not authenticated
  - 403: Not CUSTOMER
  - 404: Service not found
  - 400: Invalid date format, date in past

#### **POST /bookings/:id/cancel**
- **Access:** CUSTOMER (must be the one who booked it)
- **Response:** 200 OK
  ```json
  {
    "id": "uuid",
    "status": "CANCELLED",
    "updatedAt": "ISO8601"
  }
  ```
- **Errors:**
  - 401: Not authenticated
  - 403: Not the customer who made booking
  - 404: Booking not found
  - 409: Cannot cancel completed or no-show bookings

#### **GET /bookings/owner/upcoming**
- **Access:** OWNER (authenticated)
- **Query Params:**
  - from (optional): Filter from date (default: today)
  - to (optional): Filter until date (default: 30 days from now)
- **Response:** 200 OK
  ```json
  [
    {
      "id": "uuid",
      "customerId": "uuid",
      "customerName": "string",
      "serviceId": "uuid",
      "serviceName": "string",
      "bookingDate": "YYYY-MM-DD",
      "startTime": "HH:MM:SS",
      "endTime": "HH:MM:SS",
      "status": "enum",
      "notes": "string"
    }
  ]
  ```
- **Errors:** 401, 403 (not owner)

#### **POST /bookings/owner/:id/complete**
- **Access:** OWNER (service's owner)
- **Response:** 200 OK
  ```json
  {
    "id": "uuid",
    "status": "COMPLETED",
    "updatedAt": "ISO8601"
  }
  ```
- **Errors:**
  - 401: Not authenticated
  - 403: Not the service's owner
  - 404: Booking not found
  - 409: Cannot mark cancelled/no-show/already-completed bookings

#### **POST /bookings/owner/:id/no-show**
- **Access:** OWNER (service's owner)
- **Response:** 200 OK
  ```json
  {
    "id": "uuid",
    "status": "NO_SHOW",
    "updatedAt": "ISO8601"
  }
  ```
- **Errors:** Same as /complete

---

## 4. Authentication Design

### 4.1 Role-Based Access Control (RBAC)

Two roles:
- **OWNER**: Can create/manage services, availability, and view their own bookings
- **CUSTOMER**: Can view available slots, book, and manage own bookings

### 4.2 JWT Token Structure

```json
{
  "sub": "userId",
  "email": "user@example.com",
  "role": "OWNER" | "CUSTOMER",
  "iat": 1234567890,
  "exp": 1234571490
}
```

### 4.3 Guards & Protected Resources

- **JwtAuthGuard**: Verifies JWT token, extracts user info
- **RoleGuard**: Validates user has required role
- **OwnershipGuard**: Validates user owns the resource (service, availability, booking)

Protected routes:
- `/auth/*` - Public
- `/services`, `/availability` - OWNER only
- `/bookings` - Role-based (CUSTOMER for booking, OWNER for viewing)

### 4.4 Password Security

- Minimum 8 characters
- Hashed with bcryptjs (10 rounds) before storing
- Never returned in API responses

---

## 5. Edge Cases & Handling

### 5.1 Double-Booking Prevention

**Edge Case:** Two customers simultaneously request the same slot.

**Implementation:**
- Database UNIQUE constraint on (serviceId, bookingDate, startTime)
- Application validates slot availability before booking
- If race condition occurs, second request gets 409 Conflict
- Transactional consistency at DB level

**Code Pattern:**
```typescript
async bookSlot(serviceId: string, bookingDate: Date, startTime: string) {
  // 1. Lock/check available slots
  const existing = await db.booking.findUnique({
    where: {
      serviceId_bookingDate_startTime: { serviceId, bookingDate, startTime }
    }
  });
  
  if (existing) throw new ConflictException('Slot already booked');
  
  // 2. Create booking (unique constraint enforced)
  return db.booking.create({ ... });
}
```

### 5.2 Booking Outside Business Hours

**Edge Case:** Customer books a slot on day/time when owner is not available.

**Implementation:**
- Fetch owner's availability for booking date's day-of-week
- Verify requested slot falls within [startTime, endTime]
- Verify slot + service duration doesn't exceed availability window

**Error:** 400 Bad Request - "Slot falls outside business hours"

### 5.3 Booking on Past Dates

**Edge Case:** Customer tries to book appointment in the past.

**Implementation:**
- Extract date from bookingDate, compare to current date
- Reject if bookingDate < today

**Error:** 400 Bad Request - "Cannot book appointments in the past"

### 5.4 Cancellation Business Rules

**Edge Case 1:** Customer cancels a completed booking.
- **Implementation:** Check status before allowing cancel. Only allow PENDING → CANCELLED.
- **Error:** 409 Conflict - "Cannot cancel a completed booking"

**Edge Case 2:** Customer tries to cancel someone else's booking.
- **Implementation:** Verify customerId matches authenticated user
- **Guard:** OwnershipGuard on DELETE /bookings/:id

### 5.5 Service Deletion with Active Bookings

**Edge Case:** Owner deletes a service that has upcoming bookings.

**Implementation:**
- Use soft delete (isActive = false)
- Service remains queryable for historical bookings
- Upcoming bookings still reference service name via denormalization
- Alternative: Hard delete rejected to prevent breaking booking history

### 5.6 Invalid Time Ranges

**Edge Case:** Owner defines availability with startTime >= endTime.

**Implementation:**
- Database CHECK constraint: startTime < endTime
- Application validation in DTO validator

**Error:** 400 Bad Request - "Start time must be before end time"

### 5.7 Duplicate Availability Entries

**Edge Case:** Owner tries to define availability for the same day twice.

**Implementation:**
- Database UNIQUE(businessProfileId, dayOfWeek)
- Application rejects with 409 Conflict

**Error:** 409 Conflict - "Availability already exists for this day"

### 5.8 Service Duration Alignment

**Edge Case:** Slot duration doesn't align with service duration.

**Implementation:**
- When generating available slots, ensure enough time between bookings
- If service is 60 min, startTime to startTime+60min must be free
- No overlapping bookings

### 5.9 Inactive Services

**Edge Case:** Customer tries to book a service owner deactivated.

**Implementation:**
- Check `isActive = true` when fetching service
- Return 404 if service is inactive
- Prevents booking after service removal

### 5.10 Owner Accessing Another Owner's Resources

**Edge Case:** Owner A tries to view/modify Owner B's services or availability.

**Implementation:**
- OwnershipGuard verifies businessProfileId matches authenticated owner's profile
- Return 403 Forbidden if not owner

### 5.11 Customer Viewing Another Customer's Bookings

**Edge Case:** Customer A tries to view Customer B's bookings.

**Implementation:**
- Filter bookings by customerId = authenticated user
- GET /my-bookings only returns own bookings
- OwnershipGuard on cancellation

### 5.12 Non-existent Resource Access

**Edge Case:** Request for deleted or invalid resource ID.

**Implementation:**
- Always check resource exists before operations
- Return 404 Not Found with clear message

### 5.13 Owner Marking Booking as Completed on Past Date

**Edge Case:** Realistic edge case - marking very old bookings.

**Implementation:**
- Allow marking any status booking as COMPLETED (no time check)
- Business logic: owner can mark as completed/no-show up to 30 days after

### 5.14 Owner Viewing Another Owner's Bookings

**Edge Case:** Owner A tries to view Owner B's bookings.

**Implementation:**
- GET /bookings/owner/upcoming filters by authenticated owner's businessProfileId
- Only shows bookings for that owner's services

---

## 6. Assumptions & Design Decisions

### 6.1 Ambiguities in Brief & Decisions Made

| Ambiguity | Decision | Rationale |
|-----------|----------|-----------|
| "Weekly availability" - does it repeat forever? | Yes, recurring each week | Most practical for ongoing business. Can add blackout dates later. |
| Can owner modify availability on specific dates? | No, only weekly pattern | Brief says "weekly availability". Date-specific blackouts excluded from MVP. |
| Can customer add notes to booking? | Yes, optional field | Nice-to-have for communication |
| What happens to bookings when service is deleted? | Soft delete; bookings remain queryable | Prevents data loss; preserves history |
| Can owner update booking notes? | No, only status (completed/no-show) | Clear boundary: owner controls fulfillment, customer books |
| Payment handling? | Not implemented | Brief doesn't mention it |
| Email notifications? | Not implemented | Brief doesn't mention it |
| Timezone handling? | Assume single timezone (server local) | Brief doesn't mention timezones. Can add TZ column to Users later |
| Can owner cancel customer bookings? | No, only mark no-show | Separates intent: customer cancels, owner records no-show |
| How far in future can bookings be made? | No limit enforced | Practical: can add configurable max-days-ahead later |

### 6.2 Data Consistency Decisions

1. **Slot Generation**: Available slots generated on-the-fly from availability + bookings, not pre-generated
   - Pro: Flexible, space-efficient
   - Con: Slight latency on GET /available-slots
   
2. **Service Name Denormalization**: Store service name on booking at time of creation
   - Pro: Service can be deleted; booking still shows service name
   - Con: Slight redundancy
   - Implementation: Populate serviceName in booking query

3. **No Payment Table**: Scope excluded; would add in Phase 2
   - Pro: Simpler initial implementation
   - Con: Pricetracking harder

---

## 7. Error Response Format

All errors return structured JSON:

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "Slot falls outside business hours",
  "timestamp": "ISO8601",
  "path": "/bookings"
}
```

HTTP Status Codes:
- **200** - Success (GET, PUT, POST with data)
- **201** - Created
- **204** - No Content (DELETE)
- **400** - Bad Request (validation, business rule)
- **401** - Unauthorized (missing/invalid token)
- **403** - Forbidden (insufficient permissions/ownership)
- **404** - Not Found
- **409** - Conflict (double-booking, duplicate availability)
- **500** - Internal Server Error

---

## 8. Future Enhancements (Out of Scope)

1. Timezone support per business
2. Blackout dates / holidays
3. Recurring bookings
4. Payment processing & invoices
5. Email notifications
6. SMS reminders
7. Review/rating system
8. Waitlist for full slots
9. Admin dashboard
10. Bulk availability import

---

## 9. Testing Strategy

### Unit Test Coverage

1. **BookingService.createBooking()**
   - Happy path: valid booking created
   - Edge case: double-booking prevented
   - Edge case: booking outside availability rejected

2. **BookingService.getAvailableSlots()**
   - Happy path: returns correct slot list
   - Edge case: no availability for day returns empty
   - Edge case: respects service duration

3. **AuthService.register()**
   - Happy path: user registered with hashed password
   - Edge case: duplicate email rejected
   - Edge case: invalid password rejected

### Integration Tests (mentioned in README but not required for this submission)

---

## 10. Deployment Considerations

1. **Environment Variables:** DB_URL, JWT_SECRET, JWT_EXPIRATION
2. **Database Migrations:** Prisma migrate used for schema changes
3. **Error Tracking:** App returns structured errors; can add Sentry later
4. **Rate Limiting:** Not implemented; add express-rate-limit if needed
5. **CORS:** Configure for frontend domain in production

---

**Document Version:** 1.0  
**Last Updated:** 2026-07-04
