const express = require("express")
const session = require("express-session")
const cors = require("cors")
const fs = require("fs").promises
const path = require("path")

const app = express()
const PORT = process.env.PORT || 5000

// Data file paths
const USERS_FILE = path.join(__dirname, "data", "users.json")
const EXPENSES_FILE = path.join(__dirname, "data", "expenses.json")
const BUDGETS_FILE = path.join(__dirname, "data", "budgets.json")

// Middleware
app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  }),
)

app.use(express.json())

app.use(
  session({
    secret: "expense-tracker-secret-key",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false, // Set to true in production with HTTPS
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  }),
)

// Initialize data files
async function initializeDataFiles() {
  try {
    await fs.mkdir(path.join(__dirname, "data"), { recursive: true })

    // Initialize users file
    try {
      await fs.access(USERS_FILE)
    } catch {
      await fs.writeFile(USERS_FILE, JSON.stringify([]))
    }

    // Initialize expenses file
    try {
      await fs.access(EXPENSES_FILE)
    } catch {
      await fs.writeFile(EXPENSES_FILE, JSON.stringify([]))
    }

    try {
      await fs.access(BUDGETS_FILE)
    } catch {
      await fs.writeFile(BUDGETS_FILE, JSON.stringify([]))
    }
  } catch (error) {
    console.error("Error initializing data files:", error)
  }
}

// Helper functions
async function readJsonFile(filePath) {
  try {
    const data = await fs.readFile(filePath, "utf8")
    return JSON.parse(data)
  } catch (error) {
    console.error(`Error reading ${filePath}:`, error)
    return []
  }
}

async function writeJsonFile(filePath, data) {
  try {
    await fs.writeFile(filePath, JSON.stringify(data, null, 2))
  } catch (error) {
    console.error(`Error writing ${filePath}:`, error)
  }
}

// Authentication middleware
function requireAuth(req, res, next) {
  if (req.session && req.session.userId) {
    next()
  } else {
    res.status(401).json({ error: "Authentication required" })
  }
}

// Routes
app.post("/api/login", async (req, res) => {
  const { username, password } = req.body

  if (!username || !password) {
    return res.status(400).json({ error: "Username and password required" })
  }

  const users = await readJsonFile(USERS_FILE)
  const user = users.find((u) => u.username === username && u.password === password)

  if (user) {
    req.session.userId = user.id
    req.session.username = user.username
    res.json({ success: true, user: { id: user.id, username: user.username } })
  } else {
    res.status(401).json({ error: "Invalid credentials" })
  }
})

app.post("/api/register", async (req, res) => {
  const { username, password } = req.body

  if (!username || !password) {
    return res.status(400).json({ error: "Username and password required" })
  }

  const users = await readJsonFile(USERS_FILE)

  if (users.find((u) => u.username === username)) {
    return res.status(400).json({ error: "Username already exists" })
  }

  const newUser = {
    id: Date.now().toString(),
    username,
    password, // In production, hash this password
  }

  users.push(newUser)
  await writeJsonFile(USERS_FILE, users)

  req.session.userId = newUser.id
  req.session.username = newUser.username

  res.json({ success: true, user: { id: newUser.id, username: newUser.username } })
})

app.post("/api/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: "Could not log out" })
    }
    res.json({ success: true })
  })
})

app.get("/api/me", requireAuth, (req, res) => {
  res.json({
    user: {
      id: req.session.userId,
      username: req.session.username,
    },
  })
})

app.get("/api/expenses", requireAuth, async (req, res) => {
  const expenses = await readJsonFile(EXPENSES_FILE)
  const userExpenses = expenses.filter((expense) => expense.userId === req.session.userId)
  res.json(userExpenses)
})

app.post("/api/expenses", requireAuth, async (req, res) => {
  const { description, amount, category, date, tags, notes } = req.body

  if (!description || !amount || !category) {
    return res.status(400).json({ error: "Description, amount, and category are required" })
  }

  const expenses = await readJsonFile(EXPENSES_FILE)

  const newExpense = {
    id: Date.now().toString(),
    userId: req.session.userId,
    description,
    amount: Number.parseFloat(amount),
    category,
    date: date || new Date().toISOString().split("T")[0],
    tags: tags || [],
    notes: notes || "",
    createdAt: new Date().toISOString(),
  }

  expenses.push(newExpense)
  await writeJsonFile(EXPENSES_FILE, expenses)

  res.json(newExpense)
})

app.put("/api/expenses/:id", requireAuth, async (req, res) => {
  const expenseId = req.params.id
  const { description, amount, category, date, tags, notes } = req.body
  const expenses = await readJsonFile(EXPENSES_FILE)

  const expenseIndex = expenses.findIndex(
    (expense) => expense.id === expenseId && expense.userId === req.session.userId,
  )

  if (expenseIndex === -1) {
    return res.status(404).json({ error: "Expense not found" })
  }

  expenses[expenseIndex] = {
    ...expenses[expenseIndex],
    description: description || expenses[expenseIndex].description,
    amount: amount ? Number.parseFloat(amount) : expenses[expenseIndex].amount,
    category: category || expenses[expenseIndex].category,
    date: date || expenses[expenseIndex].date,
    tags: tags !== undefined ? tags : expenses[expenseIndex].tags || [],
    notes: notes !== undefined ? notes : expenses[expenseIndex].notes || "",
    updatedAt: new Date().toISOString(),
  }

  await writeJsonFile(EXPENSES_FILE, expenses)
  res.json(expenses[expenseIndex])
})

app.delete("/api/expenses/:id", requireAuth, async (req, res) => {
  const expenseId = req.params.id
  const expenses = await readJsonFile(EXPENSES_FILE)

  const expenseIndex = expenses.findIndex(
    (expense) => expense.id === expenseId && expense.userId === req.session.userId,
  )

  if (expenseIndex === -1) {
    return res.status(404).json({ error: "Expense not found" })
  }

  expenses.splice(expenseIndex, 1)
  await writeJsonFile(EXPENSES_FILE, expenses)

  res.json({ success: true })
})

app.get("/api/budgets", requireAuth, async (req, res) => {
  const budgets = await readJsonFile(BUDGETS_FILE)
  const userBudgets = budgets.filter((budget) => budget.userId === req.session.userId)
  res.json(userBudgets)
})

app.post("/api/budgets", requireAuth, async (req, res) => {
  const { category, amount, period } = req.body

  if (!category || !amount || !period) {
    return res.status(400).json({ error: "Category, amount, and period are required" })
  }

  const budgets = await readJsonFile(BUDGETS_FILE)

  // Check if budget already exists for this category and user
  const existingBudgetIndex = budgets.findIndex(
    (budget) => budget.userId === req.session.userId && budget.category === category,
  )

  const budgetData = {
    id: existingBudgetIndex >= 0 ? budgets[existingBudgetIndex].id : Date.now().toString(),
    userId: req.session.userId,
    category,
    amount: Number.parseFloat(amount),
    period, // 'monthly' or 'yearly'
    createdAt: existingBudgetIndex >= 0 ? budgets[existingBudgetIndex].createdAt : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }

  if (existingBudgetIndex >= 0) {
    budgets[existingBudgetIndex] = budgetData
  } else {
    budgets.push(budgetData)
  }

  await writeJsonFile(BUDGETS_FILE, budgets)
  res.json(budgetData)
})

app.delete("/api/budgets/:id", requireAuth, async (req, res) => {
  const budgetId = req.params.id
  const budgets = await readJsonFile(BUDGETS_FILE)

  const budgetIndex = budgets.findIndex((budget) => budget.id === budgetId && budget.userId === req.session.userId)

  if (budgetIndex === -1) {
    return res.status(404).json({ error: "Budget not found" })
  }

  budgets.splice(budgetIndex, 1)
  await writeJsonFile(BUDGETS_FILE, budgets)

  res.json({ success: true })
})

// Start server
initializeDataFiles().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`)
  })
})
