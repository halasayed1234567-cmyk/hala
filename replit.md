# Point of Sale System

## Overview

This is a modern Point of Sale (POS) system designed for Arabic-speaking retail businesses. It offers a complete retail management solution including product management, sales processing, inventory tracking, and administrative features. The system features a right-to-left (RTL) interface for Arabic language support, barcode scanning, thermal receipt printing, and comprehensive sales analytics. Recent enhancements include a complete purchase invoice system with automatic inventory updates and a reorganized administrative interface for improved operational efficiency. **CRITICAL BUG FIX (Sept 2025)**: Resolved the inventory update issue where purchase invoices were not properly updating product quantities. The savePurchaseInvoice function now correctly updates both existing and new products, maintains consistent stock records, and properly logs all inventory movements. The project aims to provide a robust, user-friendly, and comprehensive POS solution tailored for the Arabic retail market.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
The system features a right-to-left (RTL) interface optimized for Arabic-speaking users, leveraging **shadcn/ui** components built on **Radix UI** for consistent, accessible design. **Tailwind CSS** is used for styling with custom CSS variables for theming. Printed receipts are optimized for 80mm thermal printers with RTL support and professional formatting using a monospace font.

### Technical Implementations
The frontend is built with **React** and **TypeScript**, using **Vite** for fast development. **TanStack Query** manages server state, **Wouter** handles routing, and **React Hook Form** with **Zod** provides type-safe form validation.
The backend is a **REST API** built with **Express.js** and **TypeScript**, employing a repository pattern for data access. Authentication for administrative functions is password-based, with client-side session management.

### Feature Specifications
- **Comprehensive Purchase Invoice System**: Manages supplier purchases, integrates with existing supplier management, and automatically updates inventory. Includes robust validation and an audit trail for stock movements.
- **Centralized Operations Settings**: Consolidates order management, data backup, annual reports, network synchronization, and license management into a single tabbed interface for streamlined administration.
- **Returns and Refunds System**: Allows processing of item returns with selective item returns, validation to prevent over-returns, automatic inventory updates, return receipt printing, and an audit trail.
- **Thermal Receipt Printing**: Optimized for 80mm thermal printers with RTL support for sales and return receipts.
- **Data Backup and Annual Reporting**: Exports all program data to JSON and calculates yearly revenue.
- **Network Synchronization System**: Supports multi-device data synchronization over a local area network (LAN) with real-time sync, conflict resolution, token-based authentication, and selective sync options.

### System Design Choices
- **Database**: **PostgreSQL** (hosted on **Neon Database**) is the primary database, managed with **Drizzle ORM** for type-safe operations and migrations.
- **API Design**: RESTful endpoints handle CRUD operations and specialized functions like search and analytics.
- **Middleware**: Custom logging middleware for API requests.
- **Security**: Token-based authentication for network synchronization, protection of sensitive data, and input validation on sync endpoints.

## External Dependencies

- **Database Services**:
    - **Neon Database**: Serverless PostgreSQL hosting.
    - **@neondatabase/serverless**: WebSocket-based database client.
- **UI Component Libraries**:
    - **Radix UI**: Unstyled, accessible UI primitives.
    - **shadcn/ui**: Pre-built components on Radix UI.
    - **Lucide React**: Icon library.
- **Development Tools**:
    - **Vite**: Build tool and development server.
    - **TypeScript**: Static type checking.
    - **Tailwind CSS**: Utility-first CSS framework.
- **Runtime Libraries**:
    - **TanStack Query**: Server state management.
    - **React Hook Form**: Form library.
    - **Zod**: Schema validation.
    - **date-fns**: Date utility library.
    - **Wouter**: Client-side routing.
- **Arabic Language Support**:
    - **Cairo Font**: Arabic web font.
    - **RTL Layout**: Right-to-left layout support.
    - **Arabic Localization**: UI text and formatting.