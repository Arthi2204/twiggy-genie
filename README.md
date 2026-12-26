# 🍔 Twiggy Genie – AI Food Ordering Assistant

🔗 **Live Demo:** https://twiggy-genie-frontend-nr9p.onrender.com

Twiggy Genie is an AI-powered food ordering assistant that helps users discover restaurants, explore menus, manage their carts, and place and track food orders.

## 🚀 Features

- Restaurant search by city
- Restaurant menu browsing
- Add items to cart
- Remove items from cart
- Order preview and confirmation
- Order tracking
- Order cancellation
- Token-based authentication
- Responsive frontend interface

## 🛠️ Tech Stack

**Backend**
- Python
- FastAPI
- SQLite

**Frontend**
- HTML
- CSS
- JavaScript

**Tools**
- Git
- GitHub
- VS Code

## 📁 Project Structure

```text
twiggy-genie/
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── seed_data.py
│   ├── restaurants.json
│   ├── dishes.json
│   └── frontend/
│       ├── index.html
│       ├── style.css
│       └── script.js
├── .gitignore
└── README.md
```

## ⚙️ How to Run Locally

### 1. Clone the repository

```bash
git clone https://github.com/Arthi2204/twiggy-genie.git
cd twiggy-genie
```

### 2. Install dependencies

```bash
pip install fastapi uvicorn
```

### 3. Start the backend

```bash
python -m uvicorn backend.main:app --reload
```

Backend API: http://127.0.0.1:8000

API documentation: http://127.0.0.1:8000/docs

### 4. Start the frontend

```bash
python -m http.server 5501 --directory backend/frontend
```

Frontend: http://127.0.0.1:5501/index.html

## 🤖 MCP Server

`backend/mcp_server.py` provides tools to search restaurants, view menus, manage the cart, and preview, place, track and cancel orders.

## 🔐 Environment Configuration

An example environment file is provided as `.env.example`.

Copy the example file and configure the required environment variables before running the project.

Never commit real API keys, passwords, or secret values.

## 🧪 Test Access

- No fixed username or password is required.
- The application generates an authentication token for testing.
- Restaurant search and food ordering features can be tested using the live demo.

## ✅ Feature Status

| Feature | Status |
|---|---|
| Restaurant Search | Working |
| Menu Browsing | Working |
| Cart Management | Working |
| Order Preview | Working |
| Order Placement | Working |
| Order Tracking | Working |
| Order Cancellation | Working |
| MCP Integration | Implemented; runtime testing pending |

## ⚠️ Current Limitations

Some menu items and offers are frontend demo data. Orders for these are stored only in the browser.

## 🎯 Project Goal

To create a simple and user-friendly food ordering experience through an AI-powered assistant.

## 🧪 Testing

- Restaurant search tested.
- Menu display tested.
- Cart add and remove tested.
- Order preview and placement tested.
- Order tracking and cancellation tested.

## 🤖 AI Usage Log

AI tools were used for debugging, code suggestions, documentation improvements, and development guidance. All project components were reviewed and tested by the developer.

## 👩‍💻 Developer

**Aarthi K**

GitHub: https://github.com/Arthi2204
