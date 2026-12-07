# Campus Companion

### A Smart Academic Management Platform

Campus Companion is a web-based academic management system designed to help students manage their academic activities in one centralized platform. It provides tools for managing assignments, study materials, notes, attendance, CGPA, class routines, campus events, and announcements.

The goal of this project is to make academic life more organized, accessible, and efficient.

## Live Demo

- **Live Website:** https://campuscompanion001.netlify.app/
- **GitHub Repository:** https://github.com/tisha076/Campus_companion

## Features

### Student Features
- Student registration and login
- Personalized student dashboard
- Profile management
- Assignment management
- Study notes management
- Study materials
- Attendance tracking
- CGPA calculation
- Class routine
- Campus events
- Announcements
- Lost and found information

### Teacher and Admin Features
- Role-based access
- Academic information management
- Assignment and announcement management
- Campus information management

*Feature availability depends on the assigned user role.*

## Technologies Used

### Frontend
- React
- TypeScript
- Vite
- Axios
- CSS

### Backend
- Node.js
- Express.js
- JavaScript
- REST API

### Database
- MySQL
- TiDB Cloud

### Authentication and Security
- JSON Web Token (JWT)
- bcryptjs
- Environment variables

### Deployment
- Netlify — Frontend hosting
- Render — Backend hosting
- TiDB Cloud — Database hosting

## System Architecture

The application follows a client-server architecture.

1. **Frontend:** React provides the user interface.
2. **API Communication:** Axios sends HTTP requests to the backend.
3. **Backend:** Node.js and Express.js handle application logic and API requests.
4. **Database:** TiDB Cloud stores application data using a MySQL-compatible database.

## Project Structure

```text
Campus_companion/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── routes/
│   ├── middleware/
│   └── server.js
│
├── src/
│   ├── components/
│   ├── services/
│   ├── assets/
│   ├── App.tsx
│   └── main.tsx
│
├── public/
├── index.html
├── package.json
├── vite.config.ts
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/tisha076/Campus_companion.git
```

### 2. Open the Project

```bash
cd Campus_companion
```

### 3. Install Dependencies

Install the frontend dependencies:

```bash
npm install
```

Install backend dependencies if the backend has its own package.json:

```bash
cd backend
npm install
cd ..
```

### 4. Configure Environment Variables

Create a `.env` file inside the backend folder.

Configure the following variables with your own database credentials:

```env
DB_HOST=your_database_host
DB_PORT=4000
DB_USER=your_database_username
DB_PASSWORD=your_database_password
DB_NAME=campus_companion
DB_SSL=true
JWT_SECRET=your_jwt_secret
CLIENT_URL=your_frontend_url
```

For local development, configure the database SSL and CA certificate settings according to your database setup.

For the frontend, configure:

```env
VITE_API_URL=http://localhost:5000/api
```

**Important:** Never upload passwords, database credentials, JWT secrets, or private certificates to GitHub.

### 5. Run the Application

Start the backend in one terminal:

```bash
npm start
```

Start the frontend in another terminal:

```bash
npm run dev
```

Open the local frontend address displayed by Vite, usually:

```text
http://localhost:5173/
```

## Database

Campus Companion uses a MySQL-compatible relational database hosted on TiDB Cloud.

The database stores information related to:

- Users and authentication
- Assignments
- Attendance
- Academic results
- CGPA courses and semesters
- Study notes and materials
- Class routines
- Campus events
- Announcements

## Security

- Passwords are hashed using bcryptjs.
- JWT is used for authentication.
- Environment variables are used to store sensitive configuration.
- Role-based access helps control access to application features.
- Database connections use TLS when configured.

## Future Improvements

- Email notifications
- Mobile application support
- Advanced academic analytics
- Improved student-teacher communication
- Additional reporting features

## Author

**Campus Companion — Academic Management System**

Developed as an academic project.

## License

This project was developed for academic and educational purposes.