<div align="center">

# AcademyOS

**A multi-tenant SaaS platform for running online academies and tutoring centers.**

Every academy gets its own storefront, domain, theme, students and payment accounts, all served from one codebase.

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS_11-E0234E?logo=nestjs&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js_16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB)
![GraphQL](https://img.shields.io/badge/GraphQL-E10098?logo=graphql&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-DC382D?logo=redis&logoColor=white)
![RabbitMQ](https://img.shields.io/badge/RabbitMQ-FF6600?logo=rabbitmq&logoColor=white)
![Nx](https://img.shields.io/badge/Nx-143055?logo=nx&logoColor=white)

</div>

## Contents

- [Overview](#overview)
- [Screenshots](#screenshots)
- [Features](#features)
- [Architecture](#architecture)
- [Engineering highlights](#engineering-highlights)
- [Tech stack](#tech-stack)
- [Repository structure](#repository-structure)
- [Getting started](#getting-started)
- [Scripts](#scripts)
- [Testing and quality](#testing-and-quality)
- [Conventions](#conventions)
- [License](#license)

## Overview

AcademyOS works like a store builder, but for education. A teacher or academy signs up, picks a theme,
customizes it visually, publishes courses and exams, and starts enrolling students on their own domain.

The platform has four audiences, each with its own application:

| Audience | Application | What they do |
|---|---|---|
| Academy owners and staff | `app-client` | Manage courses, students, exams, payments and the site design |
| Students and guardians | `app-storefront` | Browse, buy, learn, take exams, follow progress |
| Platform team | `app-admin` | Manage tenants, plans, themes, support and CRM |
| Visitors | `app-landing` | Learn about the product and sign up |

The interface is available in Arabic (RTL) and English (LTR).

## Screenshots

**Theme builder with live preview**

![Theme builder with the section list beside a live storefront preview](.github/assets/theme-builder.png)

| Academy dashboard | Mobile preview in the builder |
|---|---|
| ![Academy dashboard with activity, today's sessions and quick actions](.github/assets/dashboard.png) | ![Theme builder previewing the storefront at mobile width](.github/assets/theme-builder-mobile.png) |
| **Student storefront** | **Theme library** |
| ![Course page on a tenant storefront](.github/assets/course.png) | ![Published theme preview on desktop and mobile](.github/assets/themes.png) |
| **Class schedule** | **App marketplace** |
| ![Weekly class schedule by room and teacher](.github/assets/schedule.png) | ![Payment, messaging and live class integrations](.github/assets/apps.png) |
| **AI assistant (dark mode)** | **Weekly AI insights** |
| ![AI assistant answering a question with live academy metrics](.github/assets/ai-assistant.png) | ![Weekly analysis with a health score, notes and recommendations](.github/assets/weekly-insights.png) |
| **Community** | **Sign in** |
| ![Community feed for academy owners](.github/assets/community.png) | ![Dashboard sign-in page](.github/assets/login.png) |
| **Platform administration** | **AI usage across tenants** |
| ![Admin overview with growth metrics and subscription plans](.github/assets/admin-overview.png) | ![Token usage by day, model and academy](.github/assets/admin-ai-usage.png) |

## Features

**Multi-tenancy**
- A subdomain for each academy, plus verified custom domains
- Team members with roles and granular permissions
- Subscription plans with feature and usage limits enforced on the server

**Theme builder**
- Visual editor with live preview, section reordering, and draft and publish flow
- Eight storefront themes, each covering the full student journey
- Content translations for every tenant

**Learning**
- Courses, categories, instructors, reviews, certificates and progress tracking
- Encrypted adaptive video streaming (HLS) and an in-browser PDF viewer
- Class schedules, groups and attendance, with Zoom and Google Meet integration

**Assessment**
- Question banks, timed exams, practice mode and manual grading with rubrics
- AI-assisted essay grading
- Paper exams: printable answer sheets, scanning and automatic reading

**Commerce and growth**
- Stripe, PayPal and Paymob, plus reviewed manual transfers
- Coupons, offers and tuition subscriptions
- Affiliate program, marketing attribution, CRM, blog and community

**AI assistant**
- A dashboard assistant that streams its answers and works through typed tools over the tenant's own data
- Interchangeable AI providers behind a single interface

**Guardians and notifications**
- Guardian access with daily and monthly reports
- Reports and messages to guardians over WhatsApp or email
- Live in-app notifications for academy staff

## Architecture

```mermaid
flowchart LR
  subgraph Frontends["Next.js applications"]
    client["app-client<br/>Owner dashboard"]
    storefront["app-storefront<br/>Tenant sites"]
    landing["app-landing<br/>Marketing"]
    admin["app-admin<br/>Administration"]
  end

  subgraph Server["app-server (NestJS)"]
    api["API gateway<br/>/graphql"]
    adminApi["Admin gateway<br/>/admin/graphql"]
    rest["REST gateway<br/>/v1"]
    domains["Domain modules"]
    workers["Consumers and<br/>scheduled jobs"]
  end

  client --> api
  storefront --> api
  landing --> api
  admin --> adminApi
  client -. "live streams" .-> rest
  webhooks["Payment and meeting<br/>webhooks"] --> rest

  api --> domains
  adminApi --> domains
  rest --> domains
  domains --> mongo[("MongoDB")]
  domains --> redis[("Redis")]
  domains --> s3[("S3 storage")]
  domains --> mq[["RabbitMQ"]]
  mq --> workers
  workers --> domains
```

### How a storefront request is served

```mermaid
sequenceDiagram
  participant V as Visitor
  participant S as app-storefront
  participant A as app-server
  V->>S: GET academy.example.com
  S->>A: Resolve tenant by host
  A-->>S: Tenant, theme and page data
  S->>S: Load the tenant's theme layout
  S-->>V: Server-rendered page
  Note over S,A: Publishing a change revalidates the storefront cache by tag
```

## Engineering highlights

- **Two GraphQL schemas in one process.** Tenant and admin APIs are separate gateways with their own guards,
  while sharing the same domain modules.
- **One source of truth for contracts.** Enums and limits live in shared libraries used by the server and
  the frontends, so contract changes surface as type errors instead of runtime bugs.
- **Asynchronous by design.** Video transcoding, exam scanning, AI grading, webhooks and notifications run through
  RabbitMQ with dead-letter queues. Recurring work runs as scheduled Agenda jobs.
- **Scalable roles.** The same build runs as an API, a worker, or both, through the `APP_ROLE` variable.
- **Protected video.** Uploads are converted with FFmpeg to encrypted HLS renditions, and content keys are sealed at rest.
- **Typed live preview.** The builder and the storefront preview communicate through a fully typed
  message contract in `@academyos/preview-bridge`.
- **Guard coverage tests.** Dedicated tests check that API operations declare the permissions they require.

## Tech stack

| Area | Technologies |
|---|---|
| Language | TypeScript |
| Backend | NestJS 11, Apollo GraphQL, Mongoose, class-validator |
| Data and messaging | MongoDB, Redis, RabbitMQ, Agenda |
| Frontend | Next.js 16 (App Router), React 19, Tailwind CSS 4, TanStack Query, React Hook Form, Zod |
| Media | FFmpeg, hls.js, Sharp, pdf-lib, PDF.js, S3-compatible storage |
| Integrations | Stripe, PayPal, Paymob, Zoom, Google Meet, WhatsApp Cloud API |
| Tooling | Nx, npm workspaces, Jest, ESLint, Husky, commitlint, GitHub Actions |

## Repository structure

```
academyos/
├── apps/
│   ├── app-server        NestJS API and background workers
│   ├── app-client        Academy owner dashboard and theme builder
│   ├── app-storefront    Tenant websites and student area
│   ├── app-landing       Marketing site
│   └── app-admin         Platform administration
├── libs/
│   ├── enums             Every shared enum, plus EnumKey and EnumValue helpers
│   ├── constants         Limits, patterns and routes used by both sides
│   ├── frontend-shared   UI components, hooks and formatting helpers
│   └── preview-bridge    Message contract between the builder and the preview
└── scripts/              Environment setup and Git hooks
```

The server is organized by business domain rather than by technical layer:

```
apps/app-server/src/
├── domains/     Business logic, one folder per domain (courses, exams, billing, ...)
├── gateways/    Entry points: api-gateway, admin-gateway, rest-gateway
├── infra/       Database, Redis, RabbitMQ, Agenda, S3, AI and WhatsApp clients
└── shared/      Configuration, i18n, server-only constants and utilities
```

## Getting started

### Prerequisites

- Node.js 22 or newer
- MongoDB, Redis and RabbitMQ
- S3-compatible storage, only for file uploads

If you have Docker, this starts the three required services on their default ports:

```bash
docker run -d --name academyos-mongo -p 27017:27017 mongo:8
docker run -d --name academyos-redis -p 6379:6379 redis:7
docker run -d --name academyos-rabbitmq -p 5672:5672 rabbitmq:4
```

### Run locally

```bash
npm install
npm run setup
npm run dev
```

`npm run setup` creates a local env file for each app with random secrets. Existing files are never overwritten.
All available settings are documented in each app's `.env.example`. External integrations are optional.

| Application | URL |
|---|---|
| Dashboard | http://localhost:3000 |
| Storefront | http://localhost:3100 |
| Landing | http://localhost:3200 |
| Admin | http://localhost:3300 |
| API gateway | http://localhost:4000/graphql |
| Admin gateway | http://localhost:4000/admin/graphql |
| Health check | http://localhost:4000/health |

In development, open a tenant at `http://<subdomain>.lvh.me:3100`. The `lvh.me` domain always points to your machine.

To run a single application:

```bash
npx nx dev app-client
```

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Run all applications in watch mode |
| `npm run build` | Build all applications and libraries |
| `npm run build:libs` | Rebuild `enums` and `constants` after editing them |
| `npm run typecheck` | Type-check the whole workspace |
| `npm test` | Run the test suite |
| `npm run lint` | Lint the whole workspace |
| `npm run setup` | Create local env files |

## Testing and quality

- About 1,800 unit tests cover the server's business rules, permissions and integrations.
- End-to-end scenarios for a running server live in `apps/app-server/e2e`.
- Storefront builds fail if a theme is missing a page or contains untranslated text.
- Every pull request is type-checked, tested and built by GitHub Actions.

## Conventions

| Item | Format | Example |
|---|---|---|
| Branch | `type/description` | `feature/add-login` |
| Commit | `type(scope): description` | `feat(app-client): add course filters` |

Git hooks enforce both formats. Scopes match the application and library names.

## License

**All rights reserved.** This repository is public for viewing and evaluation only. Using, copying, modifying or
distributing the code requires prior written permission. See [LICENSE](LICENSE).
