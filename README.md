# 🌱 EcoCycle – Smart Waste Collection & Recycling Platform

EcoCycle is a smart, web-based waste collection and recycling management platform designed to make waste disposal easier, improve recycling practices, and support a cleaner and greener environment.

The platform connects customers, waste collection operators, and administrators through a centralized system.

---

## 🌐 Live Application

| Service | URL |
|---|---|
| Frontend | https://ecocycle-client-pi.vercel.app |
| Backend API | https://ecocycle-server-mu.vercel.app |
| GitHub Repository | https://github.com/Kashpia-Tasnova/EcoCycle |

---

## ✨ Key Features

### 👤 Customer
- Register and log in using email and password.
- Sign in using Google.
- Manage personal profile information and profile image.
- Submit waste pickup requests.
- Select multiple waste categories.
- Select service areas and provide pickup details.
- Upload waste images.
- Track pickup request status.
- View payment history.
- Make payments through Stripe.
- Interact with the AI-powered recycling assistant.

### 🛡️ Administrator
- Secure administrator authentication.
- View dashboard statistics.
- Manage waste categories.
- Manage waste collection pricing.
- Create and manage operators.
- Assign service areas to operators.
- Manage service areas.
- Manage recycling centers.
- Monitor waste collection requests.

### 🚛 Operator
- Dedicated operator authentication.
- Role-based dashboard access.
- Assigned service area management.
- Waste collection workflow.
- Request status management.

---

## 🛠️ Technology Stack

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS
- Lucide React
- Motion
- Better Auth

### Backend
- Node.js
- Express.js
- TypeScript
- MongoDB
- Better Auth
- JSON Web Token (JWT)

### Third-Party Services
- Stripe – Online payment processing.
- Cloudinary – Image storage and management.
- Google OAuth – Google authentication.
- Gemini AI – AI-powered recycling assistant.
- Vercel – Application deployment.

---

## 📁 Project Structure

```text
EcoCycle/
│
├── client/
│   ├── app/
│   ├── components/
│   ├── lib/
│   ├── public/
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── scripts/
│   │   └── types/
│   └── package.json
│
└── README.md