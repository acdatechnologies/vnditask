# ACDA WORKSPACE - Backend (Node.js + Express + MongoDB)

## Setup
1. Ensure MongoDB is running locally (`mongodb://127.0.0.1:27017/acda_workspace`) or set `MONGODB_URI` in `.env` for MongoDB Atlas.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server (auto-seeds initial data if empty):
   ```bash
   npm run dev
   ```
4. To reset and re-seed the database:
   ```bash
   node src/seed.js --force
   ```
