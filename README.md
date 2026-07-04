# BookSlot Backend API

A NestJS appointment booking platform backend where business owners can offer services, manage availability, and customers can browse and book appointments.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Environment Setup](#environment-setup)
- [Database Setup](#database-setup)
- [Running the Application](#running-the-application)
- [Testing](#testing)
- [API Documentation](#api-documentation)
- [Project Structure](#project-structure)

---

## Prerequisites

Ensure you have the following installed:

- **Node.js** v18+ (recommended v20 LTS)
- **npm** v8+
- **PostgreSQL** v12+ (for database)
- **Git** (for version control)

### Verify Installation

```bash
node --version      # Should output v18.x.x or higher
npm --version       # Should output 8.x.x or higher
psql --version      # PostgreSQL client
```

---

## Installation

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/corenet-backend-test.git
cd corenet-backend-test
```

### 2. Install Dependencies

```bash
npm install
```

---

## Environment Setup

### 1. Create `.env` File

Copy the `.env.example` file to create your local `.env` file:

```bash
cp .env.example .env
```

### 2. Configure Environment Variables

Edit the `.env` file with your local settings:

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/bookslot_db

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRATION=3600

# Environment
NODE_ENV=development
```

**Important Security Notes:**
- Change `JWT_SECRET` to a random string in production
- Use strong database credentials
- Never commit `.env` to version control

---

## Database Setup

### 1. Create PostgreSQL Database

```bash
# Using psql
psql -U postgres
# Inside psql:
CREATE DATABASE bookslot_db;
\q
```

Or using your preferred PostgreSQL GUI tool (pgAdmin, DBeaver, etc.).

### 2. Run Prisma Migrations

This will create all tables based on the schema:

```bash
npm run prisma:migrate
```

You'll be prompted to name the migration (e.g., "init"). Press Enter to accept the default.

### 3. Generate Prisma Client

```bash
npm run prisma:generate
```

### Verify Database Setup

To view the database schema in Prisma Studio:

```bash
npx prisma studio
```

This opens a browser UI where you can inspect and interact with your database.

---

## Running the Application

### Development Mode (with auto-reload)

```bash
npm run start:dev
```

The API will be available at: `http://localhost:3000`

### Production Mode

```bash
npm run build
npm run start:prod
```

### Expected Output

```
[Nest] 2026-07-04 10:30:45 [NestFactory] Starting Nest application...
[Nest] 2026-07-04 10:30:45 [InstanceLoader] PrismaModule dependencies initialized
...
BookSlot API running on http://localhost:3000
```

---

## Testing

### Run All Tests

```bash
npm test
```

### Run Tests in Watch Mode

```bash
npm run test:watch
```

### Generate Coverage Report

```bash
npm run test:cov
```

### Test Files

The following test files are included:

- `src/auth/auth.service.spec.ts` - Authentication (register, login)
- `src/bookings/bookings.service.spec.ts` - Booking logic and edge cases
  - `createBooking()` - With edge case validation
  - `getAvailableSlots()` - Slot availability
  - `cancelBooking()` - Cancellation rules

### Expected Test Output

```
PASS  src/auth/auth.service.spec.ts
PASS  src/bookings/bookings.service.spec.ts

Test Suites: 2 passed, 2 total
Tests:       11 passed, 11 total
```

---

## API Documentation

### Base URL

```
http://localhost:3000
```

### Authentication

All endpoints except `/auth/*` require a JWT token in the `Authorization` header:

```
Authorization: Bearer <your_jwt_token>
```

### Core Endpoints

#### **Authentication**

- **POST** `/auth/register` - Register a new user (owner or customer)
- **POST** `/auth/login` - Login and get JWT token

#### **Business Profile** (Owner only)

- **POST** `/business-profile` - Create business profile
- **GET** `/business-profile` - Retrieve business profile
- **PUT** `/business-profile` - Update business profile

#### **Services** (Owner only)

- **POST** `/services` - Create a service
- **GET** `/services` - List owner's services
- **GET** `/services/:id` - Get service details
- **PUT** `/services/:id` - Update service
- **DELETE** `/services/:id` - Deactivate service

#### **Availability** (Owner only)

- **POST** `/availability` - Set weekly availability
- **GET** `/availability` - Get availability schedule
- **PUT** `/availability/:id` - Update availability
- **DELETE** `/availability/:id` - Remove availability

#### **Bookings** (Customer & Owner)

**Customer:**
- **POST** `/bookings` - Book an appointment
- **GET** `/bookings/my-bookings` - View own bookings
- **GET** `/bookings/available-slots/:serviceId?date=YYYY-MM-DD` - View available slots
- **POST** `/bookings/:id/cancel` - Cancel own booking

**Owner:**
- **GET** `/bookings/owner/upcoming` - View upcoming bookings for services
- **POST** `/bookings/owner/:id/complete` - Mark booking as completed
- **POST** `/bookings/owner/:id/no-show` - Mark booking as no-show

### Example Requests

#### Register a Customer

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "customer@example.com",
    "password": "SecurePass123",
    "role": "CUSTOMER",
    "firstName": "John",
    "lastName": "Doe"
  }'
```

#### Login

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "customer@example.com",
    "password": "SecurePass123"
  }'
```

Response:
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "email": "customer@example.com",
    "role": "CUSTOMER"
  }
}
```

#### Get Available Slots (with token)

```bash
curl -X GET "http://localhost:3000/bookings/available-slots/service-id?date=2026-12-25" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### Book an Appointment

```bash
curl -X POST http://localhost:3000/bookings \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "serviceId": "service-id",
    "bookingDate": "2026-12-25",
    "startTime": "10:00:00",
    "notes": "Optional notes"
  }'
```

---

## Project Structure

```
corenet-backend-test/
├── src/
│   ├── main.ts                          # Application entry point
│   ├── app.module.ts                    # Root module
│   │
│   ├── common/                          # Shared utilities
│   │   ├── decorators/
│   │   │   ├── roles.decorator.ts       # @Roles(OWNER, CUSTOMER)
│   │   │   └── current-user.decorator.ts # @CurrentUser()
│   │   ├── filters/
│   │   │   └── global-exception.filter.ts # Global error handler
│   │   └── guards/
│   │       ├── jwt-auth.guard.ts        # JWT validation
│   │       └── role.guard.ts            # Role-based access control
│   │
│   ├── auth/                            # Authentication module
│   │   ├── auth.module.ts
│   │   ├── auth.service.ts              # Login, register, JWT
│   │   ├── auth.controller.ts
│   │   ├── jwt.strategy.ts              # Passport JWT strategy
│   │   ├── dto/index.ts                 # DTOs
│   │   └── auth.service.spec.ts         # Unit tests
│   │
│   ├── prisma/                          # Database module
│   │   ├── prisma.module.ts
│   │   └── prisma.service.ts
│   │
│   ├── business-profile/                # Business owner profiles
│   │   ├── business-profile.module.ts
│   │   ├── business-profile.service.ts
│   │   ├── business-profile.controller.ts
│   │   └── dto/index.ts
│   │
│   ├── services/                        # Services offered by businesses
│   │   ├── services.module.ts
│   │   ├── services.service.ts
│   │   ├── services.controller.ts
│   │   └── dto/index.ts
│   │
│   ├── availability/                    # Weekly availability schedules
│   │   ├── availability.module.ts
│   │   ├── availability.service.ts
│   │   ├── availability.controller.ts
│   │   └── dto/index.ts
│   │
│   └── bookings/                        # Appointment bookings (core logic)
│       ├── bookings.module.ts
│       ├── bookings.service.ts          # All edge case handling
│       ├── bookings.controller.ts
│       ├── dto/index.ts
│       └── bookings.service.spec.ts     # Comprehensive unit tests
│
├── prisma/
│   ├── schema.prisma                    # Database schema
│   └── migrations/                      # Migration history
│
├── test/
│   └── booking.service.spec.ts          # Additional test file
│
├── .env.example                         # Environment template
├── .env                                 # Local environment (git-ignored)
├── package.json
├── tsconfig.json
├── jest.config.js
├── nest-cli.json
├── DESIGN.md                            # Design document
└── README.md                            # This file
```

---

## Key Features Implemented

### ✅ Authentication & Authorization
- JWT-based authentication with Passport.js
- Role-based access control (OWNER, CUSTOMER)
- Secure password hashing with bcryptjs

### ✅ Business Owner Capabilities
- Create and manage business profiles
- Define services with duration and pricing
- Set weekly availability (recurring schedule)
- View upcoming bookings
- Mark bookings as completed or no-show

### ✅ Customer Capabilities
- Browse available time slots
- Book appointments with validation
- Cancel own bookings
- View booking history

### ✅ Edge Case Handling
- **Double-booking prevention** via UNIQUE constraint + application validation
- **Past date prevention** - cannot book before today
- **Outside hours validation** - slot must fit within availability window
- **Cancellation rules** - cannot cancel completed/no-show bookings
- **Ownership verification** - users can only manage own resources
- **Service deactivation** - soft delete preserves booking history
- **Concurrency protection** - database constraints handle race conditions

### ✅ Data Validation
- DTO-based validation with class-validator
- Global validation pipe with whitelist
- Comprehensive error responses

### ✅ Testing
- Unit tests for critical services (AuthService, BookingsService)
- Edge case coverage (11+ test cases)
- Mocked Prisma for isolation

---

## Troubleshooting

### Database Connection Error

```
Error: connect ECONNREFUSED 127.0.0.1:5432
```

**Solution:**
- Ensure PostgreSQL is running: `sudo service postgresql start`
- Verify DATABASE_URL in `.env` is correct
- Check database exists: `psql -U postgres -l`

### JWT Token Invalid/Expired

**Solution:**
- Ensure `Authorization: Bearer <token>` header format
- Check JWT_SECRET matches your .env
- Token expires after JWT_EXPIRATION seconds

### Migration Fails

```
Error: failed to create database
```

**Solution:**
```bash
# Reset database and retry
npx prisma migrate reset
npm run prisma:migrate
```

### Tests Fail with Module Not Found

**Solution:**
```bash
# Regenerate Prisma client
npm run prisma:generate
npm test
```

---

## Performance Considerations

1. **Slot Generation** - Generated on-demand via algorithm, not pre-generated
2. **Indexing** - Database constraints optimize booking lookups
3. **Caching** - Can add Redis layer for frequently accessed services
4. **Pagination** - Can add to GET endpoints for large result sets

---

## Security Best Practices

1. ✅ Passwords hashed with bcryptjs (10 rounds)
2. ✅ JWT secrets never exposed in code
3. ✅ Role-based access control on all endpoints
4. ✅ Input validation on all DTOs
5. ✅ SQL injection prevented via Prisma ORM
6. ✅ CORS can be enabled per environment

### Production Checklist

- [ ] Change JWT_SECRET to strong random string
- [ ] Use strong database password
- [ ] Enable HTTPS/SSL
- [ ] Set NODE_ENV=production
- [ ] Configure CORS for frontend domain
- [ ] Add rate limiting
- [ ] Enable database backups
- [ ] Monitor logs and errors (Sentry)

---

## Future Enhancements

- [ ] Payment processing (Stripe integration)
- [ ] Email/SMS notifications
- [ ] Booking confirmations
- [ ] Review/rating system
- [ ] Timezone support
- [ ] Blackout dates and holidays
- [ ] Recurring bookings
- [ ] Admin dashboard
- [ ] Analytics and reporting

---

## Support & Questions

For issues or questions about this implementation, refer to:
- **DESIGN.md** - Comprehensive design decisions and edge case documentation
- **Source Code Comments** - Inline explanations of complex logic
- **Test Files** - Examples of correct usage

---

## License

This project is part of the Corenet Tech Ltd backend engineering assessment.

---

**Last Updated:** 2026-07-04  
**Node Version:** 18.x or higher  
**NestJS Version:** 10.2.0  
**TypeScript:** Strict Mode Enabled
