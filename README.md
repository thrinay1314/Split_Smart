# SplitSmart - Group Expense Splitting with UPI Settlements

SplitSmart is a production-ready, MERN stack application built for group expense tracking and bill splitting, with college students and roommates in mind. It supports custom splits (Equal, Exact, Percentage, and Shares), automatic running balance ledger tracking, a Greedy Debt Simplification engine, mobile-first UPI deep-linking, manual and UPI settlement verification loops, and local statement exporting (PDF and CSV).

---

## Folder Structure

```
.
├── backend/
│   ├── config/              # Database connection configuration
│   ├── controllers/         # Request handling logic (Auth, Groups, Expenses, Settlements)
│   ├── middleware/          # JWT protection and global error handlers
│   ├── models/              # Mongoose database models (User, Group, Expense, Settlement)
│   ├── routes/              # Express endpoint routings
│   ├── utils/               # Algorithmic engines and schedulers (DebtSimplifier, Scheduler)
│   ├── tests/               # Unit testing scripts
│   ├── server.js            # Main backend server entry point
│   ├── package.json         # Backend node modules config
│   └── .env                 # Backend environment secrets
│
├── frontend/
│   ├── public/              # Static assets
│   ├── src/
│   │   ├── assets/          # Icons and images
│   │   ├── components/      # Shared React components (Navbar, PrivateRoute, Modals)
│   │   ├── context/         # AuthContext API state provider
│   │   ├── pages/           # Screen views (LandingPage, Login, Register, Dashboard, GroupPage, Profile)
│   │   ├── utils/           # Axios client configurations
│   │   ├── App.jsx          # Route configurations
│   │   ├── main.jsx         # App mounting entry point
│   │   └── index.css        # Tailwind directive configuration
│   ├── vite.config.js       # Vite build configuration
│   ├── package.json         # Frontend node modules config
│   └── .env                 # Frontend environment configs
│
├── package.json             # Root-level monorepo script runner
└── README.md                # General project documentation
```

---

## Installation & Setup Instructions

### Prerequisites
* **Node.js** (v18.0.0 or higher recommended)
* **MongoDB** (Local `mongod` service or MongoDB Atlas URI)

### Local Deployment Steps

1. **Clone the project & go to root folder**
   ```bash
   cd "C:\Users\MEDHA TRUST\Desktop\Project"
   ```

2. **Install all dependencies**
   Use the monorepo utility script to install backend and frontend packages concurrently:
   ```bash
   npm run install-all
   ```

3. **Configure Environment Variables**
   
   * **Backend Configuration (`backend/.env`)**:
     Create a `.env` inside the `backend` folder:
     ```env
     PORT=5000
     NODE_ENV=development
     MONGO_URI=mongodb://127.0.0.1:27017/splitsmart
     JWT_SECRET=supersecretjwtkeychangeitinproduction
     JWT_EXPIRE=30d
     ```
   
   * **Frontend Configuration (`frontend/.env`)**:
     Create a `.env` inside the `frontend` folder:
     ```env
     VITE_API_URL=http://localhost:5000/api
     ```

4. **Running locally (Development mode)**
   To spin up the Node API server and Vite React development server concurrently, run the following at the workspace root:
   ```bash
   npm run dev
   ```
   * The **Frontend** will be hosted at `http://localhost:5173` (or the next available port).
   * The **Backend** API server will run at `http://localhost:5000`.

5. **Building for Production**
   If you want to validate the production bundle for deployment:
   ```bash
   npm run build --prefix frontend
   ```

---

## API Documentation

### 1. Authentication Endpoints

* **Register User**
  * `POST /api/auth/register`
  * Body: `{ "name": "Alice", "email": "alice@gmail.com", "password": "securepassword", "upiId": "alice@upi", "phone": "9876543210" }`
  * Response: Returns user details and JWT Token.

* **Login User**
  * `POST /api/auth/login`
  * Body: `{ "email": "alice@gmail.com", "password": "securepassword" }`
  * Response: Returns user details and JWT Token.

* **Get Current Profile** (Requires JWT Auth header)
  * `GET /api/auth/me`
  * Response: User object details.

* **Update User Profile** (Requires JWT Auth header)
  * `PUT /api/auth/profile`
  * Body: `{ "name": "Alice M", "upiId": "alicenew@upi", "phone": "9998887776", "password": "newpassword123" }`
  * Response: Updated user details and renewed JWT Token.

---

### 2. Group Management Endpoints

* **Create Group** (Requires JWT Auth header)
  * `POST /api/groups`
  * Body: `{ "name": "Flatmates", "description": "Shared apartment rent and groceries" }`
  * Response: Group object with generated unique alphanumeric invite code.

* **List User's Groups** (Requires JWT Auth header)
  * `GET /api/groups`
  * Response: Array of groups, including user's specific running net balance for each group.

* **Get Group Details** (Requires JWT Auth header)
  * `GET /api/groups/:id`
  * Response: Populated group members list, invite code, and creator data.

* **Join Group** (Requires JWT Auth header)
  * `POST /api/groups/join`
  * Body: `{ "inviteCode": "GRP-X89A12" }`
  * Response: Joined group details.

* **Get Running Ledger Balances** (Requires JWT Auth header)
  * `GET /api/groups/:id/balances`
  * Response: Running net balance calculations for every participant.

* **Get Simplified Balances** (Requires JWT Auth header)
  * `GET /api/groups/:id/simplify`
  * Response: Minimized list of settlements (creditor, debtor, amount) computed via the Greedy Debt Simplification Algorithm.

---

### 3. Expense Log Endpoints

* **Create Expense** (Requires JWT Auth header)
  * `POST /api/expenses`
  * Body:
    ```json
    {
      "group": "GROUP_OBJECT_ID",
      "description": "WiFi Bill",
      "amount": 1000,
      "category": "utilities",
      "payer": "USER_OBJECT_ID",
      "splitType": "equal",
      "splits": [
        { "user": "USER_ID_1" },
        { "user": "USER_ID_2" }
      ],
      "isRecurring": true,
      "recurringInterval": "monthly"
    }
    ```
  * Response: Created expense object with calculated split amounts.

* **Modify Expense** (Requires JWT Auth header)
  * `PUT /api/expenses/:id`
  * Body: `{ "description": "WiFi Bill (Updated)", "amount": 1100, ... }`
  * Response: Updated expense.

* **Delete Expense** (Requires JWT Auth header)
  * `DELETE /api/expenses/:id`
  * Response: Success confirmation message.

* **List Group Expenses** (Requires JWT Auth header)
  * `GET /api/expenses/group/:groupId`
  * Query Filters: `?search=wifi&category=utilities&payer=all&startDate=2026-06-01&endDate=2026-06-30`
  * Response: Array of matching expenses in reverse chronological order.

---

### 4. Settlement Verification Endpoints

* **Record Settlement Payment** (Requires JWT Auth header)
  * `POST /api/settlements`
  * Body: `{ "group": "GROUP_OBJECT_ID", "payee": "RECIPIENT_USER_ID", "amount": 500, "upiTxnId": "1234567890" }`
  * Response: Created pending settlement (marked `pending`).

* **Confirm Settlement Payment Receipt** (Requires JWT Auth header)
  * `PUT /api/settlements/:id/confirm`
  * Note: Can only be called by the `payee` of the settlement transaction.
  * Response: Marks the settlement as `completed` and applies the balance reduction to the group ledger.

* **List Group Settlements** (Requires JWT Auth header)
  * `GET /api/settlements/group/:groupId`
  * Response: Complete payment logs for verification.

---

## Core Algorithm - Greedy Debt Simplification

SplitSmart runs an optimized Greedy Graph Debt Simplification algorithm inside `backend/utils/debtSimplifier.js`. It reduces the number of transactions required to settle up.

### Algorithm Description
1. **Net Balance Computation**: For each participant $u$ in the group, we calculate the net balance:
   $$\text{Net Balance}_u = \sum \text{Paid By } u - \sum \text{Owed By } u + \sum \text{Received Settlements}_u - \sum \text{Paid Settlements}_u$$
2. **Classification**:
   * If $\text{Net Balance}_u > 0.01$, they are classified as **Creditors** (owed money).
   * If $\text{Net Balance}_u < -0.01$, they are classified as **Debtors** (owe money).
   * If between $-0.01$ and $0.01$, they are considered fully settled.
3. **Sorting**:
   * Debtors are sorted ascending (largest absolute debt first).
   * Creditors are sorted descending (largest credit first).
4. **Greedy Matching**:
   * Match the largest debtor $D$ with the largest creditor $C$.
   * Settlement transaction amount: $T = \min(|D.\text{balance}|, C.\text{balance})$.
   * Record transaction: $D$ pays $T$ to $C$.
   * Adjust balances: $D.\text{balance} \leftarrow D.\text{balance} + T$, $C.\text{balance} \leftarrow C.\text{balance} - T$.
   * Remove fully settled users ($|\text{balance}| < 0.01$), otherwise re-insert them maintaining the sorted order.
5. **Termination**: Repeat until both lists are empty. This guarantees that all debts are settled in at most $N-1$ transactions (where $N$ is the number of participants).

---

## Render Deployment Guide

When deploying SplitSmart to [Render](https://render.com), configure your services as follows to handle the monorepo structure:

### 1. Backend Service (Web Service)
* **Root Directory**: `backend` *(This isolates the backend environment)*
* **Build Command**: `npm install`
* **Start Command**: `node server.js`
* **Environment Variables**:
  * `NODE_VERSION`: `20` *(Ensures a modern Node runtime is used)*
  * `MONGO_URI`: `mongodb+srv://...` *(Your MongoDB Atlas connection URI)*
  * `JWT_SECRET`: `your_jwt_secret_key`
  * `PORT`: `10000` *(Render sets this automatically, but good to declare)*
  * `NODE_ENV`: `production`

### 2. Frontend Service (Static Site)
* **Root Directory**: `frontend` *(This isolates the frontend environment)*
* **Build Command**: `npm install && npm run build`
* **Publish Directory**: `dist`
* **Environment Variables**:
  * `NODE_VERSION`: `20`
  * `VITE_API_URL`: `https://your-backend-subdomain.onrender.com/api` *(Your live backend URL)*

