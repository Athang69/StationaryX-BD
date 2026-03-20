# StationaryX

Backend Deployed on https://stationaryx-bd.onrender.com/

A modern stationery management application built with **Node.js**, **Express**, **Prisma**, and **MongoDB**.  

---

## Tech Stack
- **Node.js** – Backend runtime  
- **Express.js** – Web framework  
- **Prisma** – ORM for database access  
- **MongoDB** – Database  
- **TypeScript** – Strongly typed JavaScript  

---

## Setup Locally

### 1. Clone the Repository
```bash
git clone https://github.com/aeonstechdevops/StationaryX-BD.git
```
```bash
cd StationaryX-BD
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env`
```bash
cp .env.example .env
```
Open .env and update the values

### 4. Setup Prisma
Generate the Prisma client:
```bash
npx prisma generate
```

If your MongoDB schema is not in sync, push the latest schema:
```bash
npx prisma db push
```

### 5. Run the Project
Build the project:
```bash
npm run build
```

Start the built project:
```bash
npm run start
```

Or run in development mode (auto-reload with hot reload):
```bash
npm run dev
```
