<div align="center">

# 🏦 Bank Management System

### A Full-Stack Banking Application built from the ground up

*Frontend • Backend • Database — designed, coded, and debugged as a semester-long journey*

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-000000?style=for-the-badge&logo=flask&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white)

</div>

---

## 📖 About the Project

The **Bank Management System** is a full-stack web application that simulates real-world core banking operations — accounts, transactions, loans, and secure authentication — all wired together with a proper REST API and a relational database backend.

This project was built as a semester-long effort to move beyond theory and actually *build* a system the way it would be done in industry: a clean separation between frontend, backend, and database, with real security practices instead of shortcuts.

---

## ✨ Features

- 🔐 **Secure Authentication** — password hashing with bcrypt, no plaintext credentials
- 💳 **Account Management** — create, update, and view customer accounts
- 💸 **Transactions** — deposits, withdrawals, and transfers with balance validation
- 📊 **Relational Database** — 11 interconnected tables modeling a real banking schema
- 🌐 **REST API** — clean endpoints connecting frontend requests to backend logic
- 🔗 **API Bridge Layer** — a dedicated `api.js` file handling all frontend-to-backend communication
- 🛡️ **CORS Configured** — set up to work smoothly with local development (VS Code Live Server)

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | HTML5, CSS3, JavaScript |
| **Backend** | Python (Flask) |
| **Database** | MySQL |
| **Security** | bcrypt password hashing, prepared statements |
| **Tools** | VS Code, Live Server, MySQL Workbench |

---

## 🏗️ System Architecture

```
┌─────────────────┐        ┌──────────────────┐        ┌─────────────────┐
│   Frontend       │ ──────▶│   Backend (Flask) │──────▶│   MySQL Database │
│  HTML / CSS / JS │◀────── │   REST API         │◀────── │   11 Tables      │
└─────────────────┘        └──────────────────┘        └─────────────────┘
        ▲
        │
   api.js bridge
   (handles all
   fetch calls)
```

---

## 🎓 What I Learned This Semester

This project wasn't just about writing code — it was about understanding *why* things are built the way they are. Here's what this semester actually taught me:

### 🗄️ Database Design & SQL
- Designing a normalized, multi-table relational schema instead of one flat table
- Writing multi-row `INSERT` statements and structuring realistic sample data
- Understanding **ACID properties** and why transactions matter in financial systems
- Using `SELECT FOR UPDATE` for concurrency control to prevent race conditions
- Adding **indexes** and optimizing queries for performance
- Working with **views**, **triggers**, and **stored procedures**

### 🔒 Database Security
- Learning how **SQL injection** attacks actually work
- Switching to **prepared statements** to eliminate injection risk
- Applying the **principle of least privilege** for database user permissions
- Understanding why proper user roles matter beyond just "it works"

### 🐍 Backend Development
- Structuring a Flask application with clear separation of concerns
- Building REST API endpoints that connect cleanly to a database
- Implementing **bcrypt** for password hashing instead of storing plaintext
- Handling **CORS** so a separately-served frontend can talk to the backend

### 🎨 Frontend Development
- Connecting raw HTML/CSS/JS to a real backend instead of just static pages
- Building a dedicated bridge layer (`api.js`) to keep API calls organized
- Handling asynchronous requests and displaying real data dynamically

### 🧠 Bigger Picture Lessons
- How a real system is layered: **frontend → API → backend logic → database**
- Why planning a schema *before* writing code saves hours of pain later
- Debugging isn't a sign of failure — it's most of the actual engineering work
- The difference between "it runs" and "it's built correctly"

---

## 🚀 Getting Started

### Prerequisites
- Python 3.x installed
- MySQL Server installed and running
- VS Code with the Live Server extension (recommended)

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/bank-management-system.git
cd bank-management-system

# Set up a virtual environment
python -m venv venv
source venv/bin/activate   # On Windows: venv\Scripts\activate

# Install backend dependencies
pip install -r requirements.txt

# Set up the database
mysql -u root -p < database/schema.sql
```

### Running the Project

```bash
# Start the backend server
python app.py

# Open index.html with Live Server (or your browser of choice)
```

---

## 📂 Project Structure

```
bank-management-system/
├── backend/
│   ├── app.py
│   ├── routes/
│   └── models/
├── frontend/
│   ├── index.html
│   ├── css/
│   └── js/
│       └── api.js
├── database/
│   └── schema.sql
└── README.md
```

---

## 🔮 Future Improvements

- [ ] Add JWT-based session tokens
- [ ] Build an admin dashboard for bank staff
- [ ] Add loan approval workflows
- [ ] Deploy to a cloud platform with a hosted MySQL instance
- [ ] Add unit tests for backend routes

---

<div align="center">

### 👨‍💻 Author

**Zahoor Ahmad**
1st Year Computer Science Student

*Built as part of a semester-long journey into full-stack development and database systems.*

⭐ If you found this project helpful, consider giving it a star!

</div>
