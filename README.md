# RedM Crafting Ledger

## Project Overview
This application serves as a local-first crafting ledger designed for RedM general store management. It provides a relational approach within a browser-based database to handle multi-tiered, recursive crafting recipes.

## Technical Stack
- Frontend Framework: React, TypeScript
- Build Tool: Vite
- Styling: Tailwind CSS v4
- Persistence: Dexie.js (IndexedDB)
- Hosting Target: Static Hosting (e.g., Netlify)

## Data Architecture
The application utilizes a local-first persistence model via IndexedDB. Data backups and migrations are handled through JSON import and export functions.

The database schema consists of two primary tables to separate base items from crafted assemblies:
- Items: Stores both raw materials and crafted items, including base cost, labor time, and yield quantity.
- Requirements: Stores the relational mapping between crafted items and their required ingredients, enabling recursive recipe resolution.

## Core Features
- Item and Recipe Manager: Interfaces for creating and modifying items. Crafted items support dynamic ingredient assignment. Downstream calculations automatically update when dependencies are modified.
- Bulk Order Builder: A calculator for generating itemized breakdowns. It flattens nested recipes into a single summary consisting of raw materials required, step-by-step intermediate crafts, and a financial summary (material cost, labor value, profit margin).
- Data Portability: Complete database export and import functionality via JSON files.

## Development Setup

Ensure Node.js is installed. To initialize the repository and run the application locally:

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the local development server:
   ```bash
   npm run dev
   ```

3. Build the application for production:
   ```bash
   npm run build
   ```

4. Run code linting:
   ```bash
   npm run lint
   ```
