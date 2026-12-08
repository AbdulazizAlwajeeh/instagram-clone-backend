# InstaClone Backend

A NestJS-based migration and replacement for the original Supabase backend.

## 🛠️ Tech Stack

* **Framework:** [NestJS] - Modular server-side architecture
* **ORM:** [TypeORM] - Entity mapping & database queries
* **Database:** [PostgreSQL] - Primary relational database
* **Language:** [TypeScript] - Type-safe backend development
* **Testing:** [Supertest] - End-to-end API testing

## 🏗️ Key Highlights

* **Global Guard-First Security**: Enforces authentication globally via `JwtAuthGuard`, paired with `@Public()` route overrides and custom `@GetUser()` payload extractors.
* **End-to-End Integration Testing**: Achieved ~90% coverage backed by a `Jest` and `Supertest` E2E test suite featuring automated database state cleanup and authentication helpers.
* **Environment-Aware Configuration**: Centralized database and JWT settings via `@nestjs/config` tailored per deployment environment.
* **Built-In OpenAPI / Swagger Docs**: Automatically generates interactive API documentation.
* **Strict Payload Validation**: Enforces global DTO whitelisting (`forbidNonWhitelisted`) to actively reject unexpected properties.
* **Contract Compatibility**: Preserves the original Supabase `{ errorCode }` error schema via typed AuthErrorCode enums, allowing existing frontend clients to migrate with zero changes to error-handling logic.

## Prerequisites

Before you begin, ensure you have the following installed:
* **Node.js** (v18+ recommended)
* **npm** or **yarn**
* **PostgreSQL** (local instance or cloud-hosted target database)
* Access to your original **Supabase Project** (for schema extraction)
* **Supabase CLI** (optional - if you need to pull the entire schema i.e. triggers and functions etc..)

## Project Setup

### 1. Generate the Database Schema
Run the following command to pull your existing schema down from Supabase:

```bash
npx typeorm-model-generator -h [YOUR_SUPABASE_HOST] -d postgres -u postgres.[YOUR_PROJECT_ID] -x [YOUR_SUPABASE_DB_PASSWORD] -p 6543 -e postgres -o [THE_PATH_TO_STORE_THE_SCHEMA]
```

> [!TIP]
> The bracketed values `[...]` above are placeholders. You can find your specific credentials in your **Supabase Dashboard** under **Connect** -> **Direct Connection String** -> **Transaction Pooler**.

> [!NOTE]
> 1- Unless you specify `-s public, auth`, only the public schema is included.
> 2- This only includes tables, columns, indices, PKs and FKs, to get the entire schema:
>
>   ```bash
>   # 1. Authenticate and initialize a local Supabase config
>   npx supabase login
>   npx supabase init
>
>   # 2. Link to your remote project
>   npx supabase link --project-ref [YOUR_PROJECT_ID]
>
>   # 3. Dump the full SQL schema
>   npx supabase db dump -f schema.sql
>   ```

### 2. Configure the Database Connection
Once the schema is pulled, update your connection configurations in `AppModule` (you can refer to the repository's initial commit for structural reference). Provide your target database credentials here to push and apply your schema.
