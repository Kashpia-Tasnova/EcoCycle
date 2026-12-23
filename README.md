# 🌱 EcoCycle – Smart Waste Collection & Recycling Platform

EcoCycle is a smart waste collection and recycling platform designed to make waste management easier, more organized, and environmentally friendly. It connects customers, operators, and administrators through a centralized platform for managing waste collection requests, recycling activities, and payments.

## 🌐 Live Demo

- **Frontend (Vercel):** https://ecocycle-client-pi.vercel.app
- **Backend API (Vercel):** https://ecocycle-server-mu.vercel.app
- **GitHub Repository:** https://github.com/Kashpia-Tasnova/EcoCycle

## 🔐 Demo Login Credentials

### 👑 Administrator Account

- **Email:** `ecocycle@admin.com`
- **Password:** `Admin@123`

### 🚛 Operator Account

- **Email:** `abir@ecocycle.com`
- **Password:** `12345678`

### 👤 Customer Account

- **Email:** `[YOUR_CUSTOMER_EMAIL]`
- **Password:** `[YOUR_CUSTOMER_PASSWORD]`

## ✨ Features

### 👤 Customer

- Register and log in using email and password.
- Google authentication.
- Manage personal profile information.
- Submit waste collection requests.
- Select multiple waste categories.
- Upload waste images.
- View and track collection requests.
- View payment history.
- Make payments through Stripe.
- Access the AI-powered recycling assistant.

### 🛠️ Administrator

- Secure administrator authentication.
- Admin dashboard with platform statistics.
- Manage waste categories.
- Add, update, and manage waste category pricing.
- Manage service areas.
- Create, update, activate, and deactivate operators.
- Assign service areas to operators.
- Manage waste collection requests.
- Manage recycling center information.

### 🚛 Operator

- Dedicated operator account and role.
- Operator accounts are created by administrators.
- Service-area assignment is managed by administrators.

## 🧰 Technology Stack

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS
- Lucide React
- Motion
- shadcn/ui
- React Hot Toast

### Backend
- Node.js
- Express.js
- TypeScript
- MongoDB
- Better Auth
- JSON Web Token (JWT)

### Authentication & Security
- Better Auth
- Email and password authentication
- Google OAuth
- JWT-based authentication
- Role-based access control

### Payment & Storage
- Stripe
- Cloudinary
- Multer

### AI Integration
- Google Gemini AI

### Deployment
- Vercel

## 🏗️ Project Structure

```text
EcoCycle/
│
├── client/
│   ├── app/
│   ├── components/
│   ├── lib/
│   ├── public/
│   ├── package.json
│   └── ...
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── scripts/
│   │   ├── services/
│   │   └── types/
│   ├── package.json
│   └── ...
│
└── README.md