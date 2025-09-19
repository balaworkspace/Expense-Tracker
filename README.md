# Full-Stack Expense Tracker

A modern React + Express application for tracking personal expenses with session-based authentication and JSON file storage.

## Features

- **Authentication**: Session-based login/register system
- **Expense Management**: Add, view, and delete expenses
- **Categories**: Organize expenses by category
- **Statistics**: View total expenses, monthly totals, and averages
- **Responsive Design**: Works on desktop and mobile devices
- **Real-time Updates**: Instant UI updates when adding/deleting expenses

## Tech Stack

### Frontend
- **React 18** with Next.js 14 (App Router)
- **TypeScript** for type safety
- **Tailwind CSS** for styling
- **shadcn/ui** for UI components
- **Lucide React** for icons

### Backend
- **Express.js** for the REST API
- **express-session** for session management
- **CORS** for cross-origin requests
- **JSON file storage** for data persistence

## Project Structure

\`\`\`
├── app/                    # Next.js app directory
│   ├── layout.tsx         # Root layout with providers
│   ├── page.tsx           # Main page (login/dashboard)
│   └── globals.css        # Global styles
├── components/            # React components
│   ├── ui/               # shadcn/ui components
│   ├── login-form.tsx    # Authentication form
│   ├── dashboard.tsx     # Main dashboard
│   ├── add-expense-form.tsx  # Form to add expenses
│   └── expense-list.tsx  # List of expenses
├── lib/                  # Utilities and context
│   ├── auth-context.tsx  # Authentication context
│   └── api.ts           # API client utilities
└── server/              # Express backend
    ├── server.js        # Main server file
    ├── package.json     # Backend dependencies
    └── data/           # JSON data files (auto-created)
        ├── users.json   # User accounts
        └── expenses.json # Expense records
\`\`\`

## Getting Started

### Prerequisites
- Node.js 18+ installed
- npm or yarn package manager

### Backend Setup

1. Navigate to the server directory:
\`\`\`bash
cd server
\`\`\`

2. Install dependencies:
\`\`\`bash
npm install
\`\`\`

3. Start the Express server:
\`\`\`bash
npm run dev
\`\`\`

The backend will run on `http://localhost:5000`

### Frontend Setup

1. In the root directory, install dependencies:
\`\`\`bash
npm install
\`\`\`

2. Start the Next.js development server:
\`\`\`bash
npm run dev
\`\`\`

The frontend will run on `http://localhost:3000`

## API Endpoints

### Authentication
- `POST /api/login` - Login with username/password
- `POST /api/register` - Create new account
- `POST /api/logout` - Logout current session
- `GET /api/me` - Get current user info

### Expenses
- `GET /api/expenses` - Get user's expenses
- `POST /api/expenses` - Create new expense
- `DELETE /api/expenses/:id` - Delete expense

## Usage

1. **Register/Login**: Create an account or login with existing credentials
2. **Add Expenses**: Use the form to add new expenses with description, amount, category, and date
3. **View Statistics**: See your total expenses, monthly totals, and averages
4. **Manage Expenses**: View all expenses in a list and delete unwanted entries
5. **Categories**: Expenses are organized by categories like Food, Transportation, etc.

## Data Storage

The application uses JSON files for data persistence:
- `server/data/users.json` - Stores user accounts (username/password)
- `server/data/expenses.json` - Stores expense records linked to users

**Note**: In production, you should use a proper database and hash passwords for security.

## Security Features

- Session-based authentication with HTTP-only cookies
- CORS protection for cross-origin requests
- Protected API routes requiring authentication
- Client-side route protection based on auth state

## Development Notes

- The backend automatically creates data files on first run
- Sessions persist for 24 hours
- All API requests include credentials for session management
- Real-time UI updates without page refreshes
- Responsive design works on all screen sizes

## Future Enhancements

- Password hashing and validation
- Database integration (PostgreSQL, MongoDB)
- Expense editing functionality
- Data export features
- Advanced filtering and search
- Expense categories customization
- Budget tracking and alerts
\`\`\`

```json file="" isHidden
