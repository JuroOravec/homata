# Homata - Implementation Status

## Implemented

- [x] **Project Foundation**

  - [x] Next.js 14+ with TypeScript and App Router
  - [x] PostgreSQL + Prisma with complete data models
  - [x] NextAuth.js authentication (credentials, OAuth-ready)
  - [x] Tailwind CSS + shadcn/ui components
  - [x] next-intl bilingual support (English/Slovak)
  - [x] File storage abstraction (local, S3-ready)

- [x] **Dashboard**

  - [x] Balance overview across all bank accounts
  - [x] Upcoming reminders widget
  - [x] Recent tasks widget
  - [x] Pending repairs widget

- [x] **Bank Accounts**

  - [x] CRUD operations
  - [x] Masked account numbers (last 4 digits only)
  - [x] Multi-currency support
  - [x] Account type categorization

- [x] **Cards**

  - [x] CRUD operations
  - [x] Masked card numbers (last 4 digits only, NO PIN/CCV)
  - [x] Expiry date tracking with warnings
  - [x] Link to bank accounts

- [x] **Documents**

  - [x] File upload (images, PDFs, documents)
  - [x] Categories and tags
  - [x] Search by title and category
  - [x] Download functionality

- [x] **Data Models** (Prisma schema ready, UI pending)
  - [x] Workspace & WorkspaceUser (multi-tenant support)
  - [x] Home & HomeUser (multi-home per workspace)
  - [x] Person (household members)
  - [x] Property & TaxDeclaration
  - [x] Task, Repair, Reminder, LifeEvent
  - [x] InventoryItem

---

## Not Yet Implemented

### Phase 1.5: Authentication & Security

- [ ] **Email Verification**

  - [ ] Add email verification to registration flow
  - [ ] Database schema: `emailVerified`, `emailVerificationToken` fields
  - [ ] Temporal workflow for sending verification emails
  - [ ] Email service integration (Resend recommended)
  - [ ] Verification token generation and validation
  - [ ] Verification page/route
  - [ ] Resend verification email functionality

- [ ] **Two-Factor Authentication (2FA/MFA)**
  - [ ] Database schema: `twoFactorEnabled`, `twoFactorSecret`, `backupCodes` fields
  - [ ] Install `otplib` and `qrcode` packages
  - [ ] TOTP setup flow (generate secret, QR code)
  - [ ] 2FA verification during login
  - [ ] Backup codes generation and storage
  - [ ] Email-based 2FA codes (alternative to TOTP)
  - [ ] 2FA enable/disable in settings
  - [ ] NextAuth integration for 2FA flow

### Phase 2.5: Workspace & Home Selection

- [ ] **Workspace/Home Selector UI**

  - [ ] Add workspace dropdown in sidebar (above or below nav items)
  - [ ] Add home dropdown in sidebar (shows homes within selected workspace)
  - [ ] Store selected workspace/home in session or cookies
  - [ ] Create "Add Home" flow within a workspace
  - [ ] Similar UX to Notion/ClickUp workspace switchers

- [ ] **Home Management**
  - [ ] CRUD for homes within a workspace
  - [ ] Invite users to workspace (creates WorkspaceUser)
  - [ ] Grant home access to workspace members (creates HomeUser)

### Phase 3: Task Management

- [ ] **Tasks**

  - [ ] CRUD operations
  - [ ] One-off tasks
  - [ ] Seasonal/recurring tasks
  - [ ] Life event tasks (e.g., "7yo going to school")
  - [ ] Priority and status management
  - [ ] Due date tracking

- [ ] **Repairs**

  - [ ] CRUD operations
  - [ ] Location tracking (bathroom, kitchen, etc.)
  - [ ] Cost estimation vs actual cost
  - [ ] Contractor information
  - [ ] Status workflow (pending → scheduled → completed)
  - [ ] Neighbor coordination flag (for future sharing)

- [ ] **Reminders**

  - [ ] CRUD operations
  - [ ] Payment reminders
  - [ ] Expiry alerts (cards, warranties, documents)
  - [ ] Custom reminders
  - [ ] Link to bank accounts and life events

- [ ] **Life Events**
  - [ ] CRUD operations
  - [ ] Link to persons
  - [ ] Generate related tasks automatically

### Phase 4: Property & Inventory

- [ ] **Properties (Nehnutelnosti)**

  - [ ] CRUD operations
  - [ ] Address and cadastral info
  - [ ] Purchase price and current value
  - [ ] List vlastnictva (LV) tracking

- [ ] **Tax Declarations (Danove priznanie)**

  - [ ] CRUD operations
  - [ ] Municipality selection (Bratislava, etc.)
  - [ ] Filing status and deadlines
  - [ ] Link to property documents

- [ ] **Inventory**

  - [ ] CRUD operations
  - [ ] Category and location tracking
  - [ ] Purchase date and price
  - [ ] Warranty expiry alerts
  - [ ] Photo attachments
  - [ ] Link receipt documents

- [ ] **Persons (Household Members)**
  - [ ] CRUD operations
  - [ ] Relationship tracking
  - [ ] Birth date and age calculation
  - [ ] Link documents (IDs, medical, etc.)
  - [ ] Life events timeline

### Phase 5: Polish & Future

- [ ] **Search Enhancements**

  - [ ] Full-text search across all entities
  - [ ] AI-powered document text extraction
  - [ ] Semantic search with embeddings
  - [ ] Photo search by content (like Google Photos)

- [ ] **Calendar View**

  - [ ] Reminders on calendar
  - [ ] Task due dates
  - [ ] Repair schedules
  - [ ] Life events timeline

- [ ] **Export & Backup**

  - [ ] Export data to JSON/CSV
  - [ ] Document backup/restore

- [ ] **Multi-User & Sharing**

  - [ ] Invite users to home
  - [ ] Role-based permissions (owner/member/guest)
  - [ ] Share repair lists with neighbors

- [ ] **Notifications**
  - [ ] Email notifications for reminders
  - [ ] Push notifications (PWA)

### Developer Tooling

- [ ] **Localization Linter**
  - [ ] Set up pre-commit hook that triggers JS linter
  - [ ] Scan all `.tsx`/`.jsx` files for unlocalized text in JSX
  - [ ] Use JSX parser (e.g., @babel/parser) or custom parsing:
    - Track React `{}` delimiters (start/end of JS expressions)
    - Ignore single and double quoted strings inside JS expressions
    - Continue searching within backtick template literal interpolations
  - [ ] Flag hardcoded text content between JSX tags
  - [ ] Allowlist for exceptions (e.g., `&nbsp;`, punctuation-only)

---

## Original Requirements Checklist

From initial prompt:

| Requirement                                  | Status                        |
| -------------------------------------------- | ----------------------------- |
| Upload persons, taxes, etc.                  | Data model ready, UI pending  |
| Track repairs (e.g., fix toilet)             | Data model ready, UI pending  |
| Track tasks (one-off, seasonal, life events) | Data model ready, UI pending  |
| Bank accounts (masked numbers)               | **Done**                      |
| Cards with expiry (no PIN/CCV)               | **Done**                      |
| Nehnutelnost → Danove priznanie Bratislava   | Data model ready, UI pending  |
| Dashboard balance across accounts            | **Done**                      |
| Multi-home/multi-person model                | Data model ready              |
| Search documents by keywords                 | Basic search done, AI pending |
| Reminders for payments                       | Data model ready, UI pending  |
| Inventory of owned things                    | Data model ready, UI pending  |
