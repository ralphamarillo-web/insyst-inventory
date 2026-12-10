# InSyst

Inventory management system built with the MERN stack (MongoDB, Express, React, Node.js).

## Structure
- server: Express and Mongoose backend (config, models, middleware, controllers, routes)
- client: React frontend built with Vite
- documentation: activity PDFs

## Setup
1. In server, create a .env file with MONGODB_URI (and optionally PORT, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD).
2. In server, run npm install.
3. In client, run npm install, then npm run build.
4. In server, run npm start and open http://localhost:3000.

## Development
- server: npm run dev (port 3000)
- client: npm run dev (port 5173, proxies /api to the server)