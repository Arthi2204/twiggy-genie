# Twiggy Genie – System Architecture

## 1. Project Overview

Twiggy Genie is an AI-powered food ordering assistant that helps users discover restaurants, explore food menus, customize combos, and manage orders.

## 2. Technology Stack

- Frontend: HTML, CSS, JavaScript
- Backend: Python
- Framework: FastAPI
- Database: SQLite
- AI Integration: MCP Server

## 3. System Architecture

The project follows a frontend-backend architecture.

### Frontend
- HTML for webpage structure.
- CSS for styling and responsive design.
- JavaScript for user interactions and API communication.

### Backend
- Python and FastAPI handle API requests.
- Restaurant and menu information is retrieved from the database.
- Cart and order operations are handled through backend endpoints.

### Database
- SQLite stores restaurant, dish, cart, and order information.

### MCP Server
- Provides tools for AI assistant integration with food ordering functionality.

- <img width="824" height="964" alt="image" src="https://github.com/user-attachments/assets/08278f3e-cdc7-4b1c-bfe4-a1118a10792b" />

## 4. Data Model

The application uses SQLite to manage food ordering data.

### Main Entities

- Users: Stores user authentication tokens.
- Restaurants: Stores restaurant information.
- Dishes: Stores menu items and prices.
- Cart Items: Stores selected dishes and quantities for each user.
- Order Confirmations: Stores order confirmation IDs, total prices, and order statuses.

### Entity Relationships

- A user can have multiple cart items.
- Each cart item refers to a dish.
- A restaurant provides multiple dishes.
- A user can create multiple order confirmations.
- Each order confirmation has a status such as pending, confirmed, or cancelled.

## 5. Main Features

1. Restaurant Search
2. Restaurant Menu Display
3. Famous Dish Highlighting
4. Classic, Combo and Special Options
5. 20% Discount Offers
6. Buy One Get One Offers
7. Cart Management
8. Order Preview
9. Order Placement
10. Order Tracking
11. Order Cancellation
12. User Reviews and Feedback

## 6. Order Workflow

User → Frontend → FastAPI Backend → SQLite Database

The backend processes restaurant searches, menu requests, cart updates, and order operations.

## 7. Design Trade-offs

- SQLite is used for lightweight database management.
- FastAPI provides API development and request handling.
- JavaScript connects the frontend with backend APIs.
- Demo data is used for menu items and promotional offers.
- Real payment processing is not implemented.

## 8. Limitations

- Restaurant and menu information is based on the available dataset.
- Some offers use demonstration data.
- No real payment transactions are supported.
