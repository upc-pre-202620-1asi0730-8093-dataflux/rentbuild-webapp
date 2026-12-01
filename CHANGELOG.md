# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Notification bell with a unified inbox and read acknowledgements.
- Subscription checkout with Stripe test payments, email verification and password reset views.
- Keywords and author meta tags.

### Changed
- The RentBuild Platform owns the rental lifecycle: approving a request, registering a delivery and registering a return call the platform and reload the rental.

### Fixed
- Sign-in, sign-up, email verification and duplicate equipment code errors are shown in the selected language.
- Plans load when the plans page is opened directly.
- The profile phone number is validated.
- Equipment categories are requested only with an active session.

### Removed
- Automated test tooling.

## [2.0.0] - 2026-11-18

### Added
- Operational summary on the dashboard.
- Equipment history with rentals, incidents and maintenance.
- Rescheduling of pending rental requests.
- Confirmation before cancelling a subscription.
- Delivery and return dates validated with the Lima calendar.
- Specific rental request errors on the equipment detail.
- Spanish and English messages for the dashboard and the migrated flows.

### Fixed
- Deliveries outside the rental period are blocked.

## [1.0.0] - 2026-10-09

### Added
- First Vue version of the web application, organized by bounded contexts.
- IAM: sign-up by segment, sign-in and session management.
- Profiles: company profile view and edition.
- Inventory: equipment registration, list, search and availability.
- Rentals: rental requests, approvals, deliveries and returns.
- Maintenance: maintenance and incidents.
- Subscriptions: plans and subscription selection.
- Spanish and English languages, and a demo API with json-server.
