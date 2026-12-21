# Ease Home CRM — Project Documentation

## 1. Project summary

Ease Home CRM is a browser-based application for managing real-estate inventory and the complete customer enquiry lifecycle. It combines property records, customer requirements, site visits, follow-ups, bookings, registrations, media work, reporting, notifications, and permission control in one application.

The application is a conventional three-layer JavaScript system:

1. React renders the user interface and manages client-side state.
2. Node.js and Express expose authenticated REST API endpoints.
3. Supabase PostgreSQL stores users, permissions, properties, enquiries, workflow history, and operational records.

There is no AI service, AI SDK, generated-content service, or external AI runtime in the application.

## 2. Architecture

```mermaid
flowchart LR
    U[Browser user] --> R[React application]
    R -->|JSON over /api| E[Node.js + Express API]
    E --> A[JWT authentication]
    E --> P[Role and capability checks]
    E --> V[Business validation]
    E --> M[(Supabase PostgreSQL)]
    E --> F[Local media uploads]
    M --> C[CRM tables]
    C --> R
```

### Request lifecycle

1. The browser calls an `/api` endpoint.
2. Express verifies the signed session cookie.
3. Permission middleware checks the user's role and capability level.
4. The route validates and normalizes the submitted data.
5. The PostgreSQL driver executes parameterized queries against the relevant table.
6. The API returns JSON to React.
7. React refreshes the current view and counters.

## 3. Project mind map

```mermaid
mindmap
  root((Ease Home CRM))
    People
      Super Admin
      Admin
      Manager
      Telecaller
    CRM Operations
      Masters
        Lead Via
        Builders
        Brokers
        Locations
        Telecaller Status
        Amenities
        Zone
        Facing
        Districts
        Registration
        Tax
        Stamp Duty
        Social Media
      Property Inspection
      Leads
    Property Pipeline
      Available Property
      Interested
      Property Notifications
      Not Interested
      Site Visit
      Customer Not Came
      Site Visit Done
      Booking
      Registration
    Work Management
      Today Follow-ups
      Pending Follow-ups
      Customer History
      Notifications
    Media
      Media List
      Media Report
    Reports
      Builder Wise
      Inspection
      Customer Status
      Marketing Performance
    Administration
      Security Settings
      Role Permissions
      White-label Setup
```

## 4. Folder structure

```text
crm/
├── api/
│   └── index.js                  # Serverless API entry point
├── database/
│   ├── migrate.js                # PostgreSQL schema migration runner
│   ├── schema.sql                # CRM tables, constraints, indexes and RLS
│   ├── seed.js                   # Local sample data loader
│   └── wait.js                   # Waits for PostgreSQL during setup
├── docs/
│   └── PROJECT_DOCUMENTATION.md  # This document
├── server/
│   ├── auth.js                   # JWT cookie/session middleware
│   ├── demo-store.js             # Source data used by the local seed
│   ├── index.js                  # Express routes and business rules
│   └── db.js                     # PostgreSQL connection pool
├── src/
│   ├── api.js                    # Browser API helper
│   ├── App.jsx                   # React application and CRM views
│   ├── main.jsx                  # React entry point
│   └── styles.css                # Responsive site styling
├── docker-compose.yml            # Local PostgreSQL container
├── index.html                    # Browser document
├── package.json                  # Dependencies and scripts
├── vercel.json                   # Existing hosting routing configuration
└── vite.config.js                # React/Vite build configuration
```

## 5. Languages and libraries

### JavaScript

JavaScript is used throughout the frontend and backend. The repository uses ES modules (`import` and `export`) instead of mixing module formats.

### React

React renders the login screen, dashboard, navigation, tables, property cards, filters, forms, notifications, charts, security matrix, reports, and modals.

### Node.js and Express

Node.js runs the server. Express provides routing, middleware, validation, static-file delivery, upload handling, and JSON responses.

### Supabase PostgreSQL

Supabase PostgreSQL is the application database. The Node API connects through the official `pg` driver using Supabase's server-side pooler connection string. Tables in the exposed `public` schema have Row Level Security enabled, while the trusted Node API keeps database credentials and authorization logic off the browser.

### HTML and CSS

The page shell is standard HTML5. The responsive desktop and mobile layouts are written in CSS without a component-style framework.

## 6. User roles

| Role | Purpose |
| --- | --- |
| Super Admin | Full system control, team accounts, permissions, data changes, branding, and protected deletion actions |
| Admin | Operational administration based on the access selected by Super Admin |
| Manager | Team and pipeline management based on the access selected by Super Admin |
| Telecaller | Customer enquiry entry, assigned lead work, follow-ups, calls, and permitted views |

Super Admin assigns one of three levels for each controlled capability:

- No access
- View only
- View and edit

Capabilities include CRM Operations, customer enquiries, property details, security, reports, and brand settings.

## 7. Functional modules

### 7.1 Authentication and accounts

- Email and password login
- Show or hide password
- Signed JWT session in an HTTP-only cookie
- Password hashing with bcrypt
- Logout and session expiry
- Super Admin team-account management

### 7.2 Dashboard

- Active lead count
- Available property count
- Interested enquiry count
- Pending follow-up count
- Booking count
- Enquiry type chart
- Location distribution chart
- Telecaller activity chart
- Direct navigation from dashboard summary cards

### 7.3 Master data

- Lead sources
- Builders and brokers
- Nearby locations and full addresses
- Telecaller statuses
- Amenities
- Zones and facings
- Districts
- Registration, tax, and stamp-duty references
- Social-media reference data
- CSV import, export, and templates where enabled

### 7.4 Property inventory

- Apartment, plot, house, and commercial types
- Apartment unit quantity
- A single `length × breadth` area entry for non-apartment properties
- Automatic square-foot calculation
- Location, project code, project name, project type, facing, ownership, contact, expected price, and visit date
- Required image and video, supplied by URL or upload
- Property filters for location, type, facing, budget, and text search
- Card layout with image, price, size, location, owner, and media links
- Click a property card to edit it when the role has edit access
- Select properties before adding an enquiry

### 7.5 Customer enquiries

- Primary mobile number uniqueness
- Duplicate warning with assigned Telecaller information
- Name, mobile, email, alternate contact details, lead source, property type, preferred locations, amenities, facing, budget, and remarks
- Multiple preferred locations with removable selections
- Existing-property association
- Enquiry types and statuses including enquiry only, no response, details shared, DND, future buy, site visit, customer not came, site visit done, and not interested
- Site-visit date and time
- Automatic routing to the relevant enquiry view
- Call and email actions where contact data is available

### 7.6 Site visit workflow

- Schedule site visit date and time
- Move the enquiry into Site Visit without deleting its history
- Update the outcome to Customer Not Came or Site Visit Done
- Route the same customer record to the appropriate view
- Preserve full status and remark history

### 7.7 Follow-ups

- Add one or many enquiries to Today Follow-ups
- Pending and completed follow-up states
- DND handling
- Remarks, executive remarks, priority, date, and Telecaller
- Automatic follow-ups when budget, location, and property type match an available property
- Call action on records with a valid mobile number

### 7.8 Customer history

- Chronological status sequence
- Every saved status and remark
- Follow-up date
- Assigned Telecaller
- Update timestamp
- Call shortcut from the history view

### 7.9 Notifications

- New lead and enquiry update notifications
- Assigned Telecaller notifications
- Persistent pending-work notifications
- Counters in the notification center and navigation
- Read, read-all, close, and protected deletion behavior
- Property-notification delivery log for SMS and WhatsApp actions

### 7.10 Booking and registration

- Customer, property, price, booking amount, booking date, status, follow-up, and staff information
- Booking and registration dashboard counters
- Workflow views for pending, booked, and registered records

### 7.11 Media

- Media title, type, shoot date, upload date, social channels, status, and remarks
- Instagram, Facebook, and YouTube fields
- Media list and media report

### 7.12 Reports

- Builder-wise report
- Inspection report
- Customer-status report
- Marketing-performance report
- Category and date-range filters
- Printable breakdowns and charts

### 7.13 Brand settings

- Brand name
- Logo initials
- Logo upload
- Primary and accent colors
- Live application branding

## 8. Supabase PostgreSQL tables

| Collection | Main responsibility |
| --- | --- |
| `users` | Accounts, roles, password hashes, active state |
| `role_permissions` | Capability level for Admin, Manager, and Telecaller |
| `leads` | Customer contact details, requirements, assignment, and enquiry state |
| `lead_history` | Immutable chronological customer updates |
| `properties` | Property inventory, pricing, dimensions, ownership, and media |
| `followups` | Manual and property-match follow-up work |
| `bookings` | Booking and registration workflow |
| `visits` | Operational site-visit records |
| `inspections` | Property inspection work |
| `builders` / `brokers` | Partner directories |
| `nearby_locations` | Searchable city, town, locality, address, and pincode data |
| `master_items` | Reusable CRM master values |
| `telecaller_statuses` | Telecaller-specific workflow states |
| `media` | Media production and publishing records |
| `campaigns` | Marketing campaign records |
| `notification_logs` | SMS and WhatsApp property-notification history |
| `notifications` | Account-specific application notifications |
| `audit_logs` | Login and data-change audit events |

Every business table is scoped by `organization_id`. Primary keys, foreign keys, checks, unique constraints and indexes enforce integrity in PostgreSQL.

## 9. Important business rules

- Primary customer mobile numbers are normalized and unique per organization.
- Deleting a database record removes it from PostgreSQL; the React view refreshes after the operation.
- Only Super Admin can delete property-notification history.
- Only roles with property edit access can add or edit properties.
- Property image and video values are mandatory.
- Apartments require available units.
- Plot, house, and commercial properties require a combined length-by-breadth value; square feet are calculated automatically.
- Enquiry status changes route the record without removing its customer history.
- Future-buy requirements can create automatic property-match follow-ups.

## 10. API overview

| Method and path | Purpose |
| --- | --- |
| `POST /api/auth/login` | Start a session |
| `POST /api/auth/logout` | End a session |
| `GET /api/auth/me` | Read the signed-in account |
| `GET /api/health` | Verify Supabase PostgreSQL connectivity |
| `GET /api/dashboard` | Dashboard metrics |
| `GET/PATCH /api/permissions` | Read or update role permissions |
| `GET/POST/PATCH/DELETE /api/users` | Team account management |
| `GET /api/notifications` | Notification and pending-work list |
| `GET /api/leads/:id/history` | Complete customer history |
| `POST /api/leads/schedule-followups` | Add selected enquiries to today's work |
| `POST /api/uploads` | Upload property image or video |
| `GET/POST/PATCH/DELETE /api/:resource` | Standard CRM resource operations |
| `POST /api/:resource/import` | Bulk import a resource |

## 11. Local development workflow

1. Install dependencies with `npm install`.
2. Start PostgreSQL and prepare data with `npm run db:setup`.
3. Run `npm run dev` while changing React or Node files.
4. Run `npm run build` before review.
5. Start the production-style local server with `npm start`.
6. Verify [http://localhost:4173/api/health](http://localhost:4173/api/health) returns `database: postgresql`.

## 12. Environment configuration

```env
PORT=4173
DATABASE_URL=postgresql://ease_home:ease_home_dev@localhost:5432/ease_home_crm
DB_POOL_MAX=10
JWT_SECRET=replace-with-a-long-random-secret
NODE_ENV=development
```

Production must use the Supabase transaction pooler connection string, a small serverless connection pool, a strong unique JWT secret, HTTPS, database backups, RLS, and least-privilege API access.

## 13. Progressive Web App

The React client is installable as a Progressive Web App. `public/manifest.webmanifest` defines the install identity, standalone display, theme, icon and application shortcuts. `public/sw.js` maintains a versioned app-shell cache and explicitly excludes every `/api/` request. `src/main.jsx` registers the worker and provides install, update and offline status controls.

Offline support is limited to the previously loaded interface. Authentication, CRM record reads and mutations require a live connection, preventing stale private API data from being cached.

## 14. Current verification

The local project has been checked for:

- React production build
- Supabase PostgreSQL health response
- Super Admin login
- Dashboard data retrieval
- Property retrieval
- PostgreSQL create, update, and delete behavior

The project remains local until deployment is separately approved.
