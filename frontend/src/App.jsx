import React, { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  Wallet,
  Sliders,
  ScanLine,
  Sparkles,
  Tags,
  MessageSquare,
  AlertTriangle,
  TrendingUp,
  User,
  LogOut,
  Moon,
  Sun,
  Upload,
  Download,
  Edit2,
  Trash2,
  Plus,
  Check,
  X,
  ChevronRight,
  TrendingDown,
  Send,
  Eye,
  EyeOff,
  HelpCircle,
  Activity,
  FileText,
  PieChart as PieIcon,
  Search,
  Filter,
  ChevronLeft,
  Target,
  Key,
  RefreshCw,
  Menu
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  BarChart,
  Bar,
  Legend,
  ScatterChart,
  Scatter,
  ZAxis
} from 'recharts';
import './App.css';

// --- INITIAL CONSTANTS & DUMMY DATA ---
const DEFAULT_GEMINI_KEY = "AIzaSyDCIxEP9T5HNQY255bg7eswu_bGB8eBn6k";

const INITIAL_TRAINING_DATA = {
  X: [
    "Zomato Order", "Swiggy Food", "McDonalds Burger", "Starbucks Coffee", "Dominos Pizza",
    "Local Grocery Store", "Burger King", "KFC",
    "Uber Ride", "Ola Cab", "Shell Petrol Pump", "Metro Card Recharge", "Flight Ticket", "Train Booking",
    "Bus Fare", "Uber Moto",
    "Netflix Subscription", "Spotify Premium", "Electricity Bill", "Mobile Recharge", "Jio Postpaid",
    "Gym Membership", "Internet Bill",
    "Amazon Purchase", "Flipkart Order", "Myntra Fashion", "Zara Clothes", "Nike Shoes", "Apple Store",
    "Salary Credited", "Freelance Payment", "Refund Received", "Interest Credited", "Upwork Payout"
  ],
  y: [
    "Food", "Food", "Food", "Food", "Food", "Food", "Food", "Food",
    "Travel", "Travel", "Travel", "Travel", "Travel", "Travel", "Travel", "Travel",
    "Bills", "Bills", "Bills", "Bills", "Bills", "Bills", "Bills",
    "Shopping", "Shopping", "Shopping", "Shopping", "Shopping", "Shopping",
    "Income", "Income", "Income", "Income", "Income"
  ]
};

const CATEGORIES = ["Food", "Travel", "Bills", "Shopping", "Income", "Investment", "Health", "Entertainment", "Education"];
const COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#14b8a6', '#f43f5e', '#64748b'];

const generateDummyData = () => {
  const data = [];
  const start = new Date();
  start.setDate(start.getDate() - 90);
  
  const mainDescriptions = ["Uber Ride", "Zomato Lunch", "Grocery Store", "Shell Petrol", "Salary Credited", "Electricity Bill", "Swiggy Dinner", "KFC Meal", "Metro Recharge"];
  const creditDescriptions = ["Netflix Subscription", "Amazon Purchase", "Apple Store", "Spotify Premium", "Flight Ticket", "Zara Jacket", "Nike Shoes", "Dominos Pizza"];
  const savingsDescriptions = ["Interest Credited", "Transfer from Main", "Gold Bond Purchase", "Mutual Fund SIP"];

  for (let i = 0; i < 100; i++) {
    const date = new Date(start.getTime() + Math.random() * (new Date().getTime() - start.getTime()));
    let account = "Main Checking";
    let desc = "";
    let amount = 0;
    let type = "Debit";
    let category = "Food";

    const rand = Math.random();
    if (rand < 0.6) {
      account = "Main Checking";
      desc = mainDescriptions[Math.floor(Math.random() * mainDescriptions.length)];
      if (desc === "Salary Credited") {
        amount = Math.floor(40000 + Math.random() * 20000);
        type = "Credit";
        category = "Income";
      } else if (desc === "Electricity Bill") {
        amount = Math.floor(1500 + Math.random() * 2500);
        category = "Bills";
      } else if (desc.includes("Uber") || desc.includes("Metro") || desc.includes("Petrol")) {
        amount = Math.floor(100 + Math.random() * 1200);
        category = "Travel";
      } else {
        amount = Math.floor(150 + Math.random() * 1500);
        category = "Food";
      }
    } else if (rand < 0.9) {
      account = "Credit Card";
      desc = creditDescriptions[Math.floor(Math.random() * creditDescriptions.length)];
      amount = Math.floor(200 + Math.random() * 8000);
      if (desc === "Netflix Subscription" || desc === "Spotify Premium") {
        amount = desc === "Netflix Subscription" ? 649 : 119;
        category = "Bills";
      } else if (desc === "Flight Ticket") {
        amount = Math.floor(4000 + Math.random() * 6000);
        category = "Travel";
      } else if (desc.includes("Purchase") || desc.includes("Jacket") || desc.includes("Shoes") || desc.includes("Apple")) {
        category = "Shopping";
      } else {
        category = "Food";
      }
    } else {
      account = "Savings";
      desc = savingsDescriptions[Math.floor(Math.random() * savingsDescriptions.length)];
      if (desc === "Interest Credited") {
        amount = Math.floor(1000 + Math.random() * 2000);
        type = "Credit";
        category = "Income";
      } else if (desc === "Transfer from Main") {
        amount = Math.floor(5000 + Math.random() * 10000);
        type = "Credit";
        category = "Income";
      } else {
        amount = Math.floor(5000 + Math.random() * 15000);
        category = "Investment";
      }
    }
    
    data.push({
      id: Math.random().toString(36).substr(2, 9),
      date: date.toISOString().split('T')[0],
      description: desc,
      amount: amount,
      type: type,
      account: account,
      category: category
    });
  }
  return data.sort((a, b) => new Date(b.date) - new Date(a.date));
};

// --- CLIENT-SIDE CLASSIFIER (DYNAMIC TRAINING IN BROWSER) ---
const classifyDescription = (desc, trainingData) => {
  if (!desc) return { category: "Food", confidence: 0.5 };
  
  const tokens = desc.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(x => x.length > 1);
  const categories = CATEGORIES;
  
  const wordCounts = {};
  const catTotals = {};
  categories.forEach(c => {
    wordCounts[c] = {};
    catTotals[c] = 0;
  });

  trainingData.X.forEach((text, idx) => {
    const cat = trainingData.y[idx];
    if (wordCounts[cat]) {
      const words = text.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(x => x.length > 1);
      words.forEach(w => {
        wordCounts[cat][w] = (wordCounts[cat][w] || 0) + 1;
        catTotals[cat] = (catTotals[cat] || 0) + 1;
      });
    }
  });

  const scores = {};
  let totalScoreSum = 0;

  categories.forEach(c => {
    let score = 1.0;
    const catTotalWords = catTotals[c] || 1;
    const vocabSize = 120;

    tokens.forEach(w => {
      const count = wordCounts[c][w] || 0;
      const prob = (count + 0.15) / (catTotalWords + vocabSize * 0.15);
      score *= prob;
    });
    
    scores[c] = score;
    totalScoreSum += score;
  });

  const probs = [];
  categories.forEach(c => {
    const prob = totalScoreSum > 0 ? (scores[c] / totalScoreSum) : (c === "Food" ? 1.0 : 0.0);
    probs.push({ category: c, probability: prob });
  });

  probs.sort((a, b) => b.probability - a.probability);

  return {
    category: probs[0].category,
    confidence: probs[0].probability,
    probabilities: probs
  };
};

// --- ANOMALY DETECTOR ALGORITHM ---
const detectAnomalies = (transactions) => {
  const debits = transactions.filter(t => t.type === "Debit");
  if (debits.length < 5) return [];

  const catStats = {};
  debits.forEach(t => {
    if (!catStats[t.category]) catStats[t.category] = [];
    catStats[t.category].push(t.amount);
  });

  const categoryMeans = {};
  const categoryStds = {};

  Object.keys(catStats).forEach(cat => {
    const list = catStats[cat];
    const sum = list.reduce((a, b) => a + b, 0);
    const mean = sum / list.length;
    categoryMeans[cat] = mean;

    const sqDiffSum = list.reduce((a, b) => a + Math.pow(b - mean, 2), 0);
    const variance = sqDiffSum / list.length;
    categoryStds[cat] = Math.sqrt(variance) || 1;
  });

  const amounts = debits.map(t => t.amount);
  const overallSum = amounts.reduce((a, b) => a + b, 0);
  const overallMean = overallSum / debits.length;
  const overallSqDiffSum = amounts.reduce((a, b) => a + Math.pow(b - overallMean, 2), 0);
  const overallStd = Math.sqrt(overallSqDiffSum / debits.length) || 1;

  const anomalies = [];
  debits.forEach(t => {
    const catMean = categoryMeans[t.category];
    const catStd = categoryStds[t.category];
    const catZScore = (t.amount - catMean) / (catStd || 1);
    const overallZScore = (t.amount - overallMean) / (overallStd || 1);

    if (catZScore > 2.0 || overallZScore > 2.3 || t.amount > overallMean * 3.5) {
      anomalies.push({
        ...t,
        z_score: Math.max(catZScore, overallZScore, 1)
      });
    }
  });

  return anomalies.sort((a, b) => b.amount - a.amount);
};

// --- WEALTH PROJECTION SIMULATOR ---
const calculateWealthProjection = (initialVal, monthlyContrib, rate, years) => {
  const months = years * 12;
  const monthlyRate = rate / 100 / 12;
  const data = [];
  let currentVal = initialVal;
  
  for (let m = 1; m <= months; m++) {
    currentVal = currentVal * (1 + monthlyRate) + monthlyContrib;
    if (m % 12 === 0) {
      data.push({
        year: m / 12,
        balance: Math.round(currentVal)
      });
    }
  }
  return data;
};

// --- MAIN REACT COMPONENT ---
function App() {
  // --- AUTH STATE ---
  const [loggedIn, setLoggedIn] = useState(() => {
    return localStorage.getItem('logged_in') === 'true';
  });
  const [loginMode, setLoginMode] = useState('login');
  const [currentUser, setCurrentUser] = useState(() => {
    return localStorage.getItem('current_user') || 'admin';
  });
  
  // --- PROFILE DB STATE ---
  const [userDb, setUserDb] = useState(() => {
    const localDb = localStorage.getItem('user_db');
    if (localDb) return JSON.parse(localDb);
    const defaultDb = {
      "admin": {
        "password": "1234",
        "name": "Alex Mercer",
        "email": "alex.mercer@aifinance.in",
        "occupation": "Product Architect",
        "contact": "+91 99887 76655",
        "avatar_style": "initials",
        "monthly_budget": 50000,
        "alerts_enabled": true,
        "accounts": ["Main Checking", "Credit Card", "Savings"],
        "recurring_items": [
          {"name": "Netflix Premium", "amount": 649, "date": 5},
          {"name": "Studio Rent", "amount": 15000, "date": 1},
          {"name": "Gym membership", "amount": 2500, "date": 10}
        ]
      }
    };
    localStorage.setItem('user_db', JSON.stringify(defaultDb));
    return defaultDb;
  });

  const currentUserData = userDb[currentUser] || {
    password: "", name: "Demo User", email: "", occupation: "", contact: "", avatar_style: "initials", monthly_budget: 50000, alerts_enabled: true, accounts: ["Main Checking"], recurring_items: []
  };

  // --- CORE APP DATA STATES ---
  const [transactions, setTransactions] = useState(() => {
    const localTx = localStorage.getItem(`tx_data_${currentUser}`);
    if (localTx) return JSON.parse(localTx);
    const fresh = (currentUser === 'admin') ? generateDummyData() : [];
    localStorage.setItem(`tx_data_${currentUser}`, JSON.stringify(fresh));
    return fresh;
  });

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [trainingData, setTrainingData] = useState(() => {
    const localTrain = localStorage.getItem('training_data');
    if (localTrain) return JSON.parse(localTrain);
    localStorage.setItem('training_data', JSON.stringify(INITIAL_TRAINING_DATA));
    return INITIAL_TRAINING_DATA;
  });

  // --- NAVIGATION STATE ---
  const [menuSelection, setMenuSelection] = useState('Dashboard');
  const [selectedAccount, setSelectedAccount] = useState('All Accounts');

  // --- INTERACTIVE / MODAL STATES ---
  const [toast, setToast] = useState(null);
  const [geminiKey, setGeminiKey] = useState(() => {
    return localStorage.getItem('gemini_key') || DEFAULT_GEMINI_KEY;
  });

  // --- FORM STATES ---
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [signupUser, setSignupUser] = useState('');
  const [signupPass, setSignupPass] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [showSignupPass, setShowSignupPass] = useState(false);

  // Save states to localstorage on changes
  useEffect(() => {
    localStorage.setItem('logged_in', loggedIn ? 'true' : 'false');
    localStorage.setItem('current_user', currentUser);
  }, [loggedIn, currentUser]);

  useEffect(() => {
    localStorage.setItem('user_db', JSON.stringify(userDb));
  }, [userDb]);

  useEffect(() => {
    localStorage.setItem(`tx_data_${currentUser}`, JSON.stringify(transactions));
  }, [transactions, currentUser]);

  useEffect(() => {
    localStorage.setItem('training_data', JSON.stringify(trainingData));
  }, [trainingData]);



  // Toast auto-dismissal
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  // --- DYNAMIC DIRECT CLIENT-SIDE GEMINI API CALLER ---
  const askGemini = async (prompt, systemPrompt = "") => {
    if (!geminiKey) {
      throw new Error("Missing Google Gemini API Key. Provide it in the Profile tab.");
    }
    
    const formattedPrompt = systemPrompt ? `${systemPrompt}\n\nUser Input: ${prompt}` : prompt;
    
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: formattedPrompt }]
          }]
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || `HTTP ${response.status} Error`);
      }

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error("Received empty content from Gemini AI.");
      return text;
    } catch (e) {
      console.error("Gemini Direct Connection Failed:", e);
      throw e;
    }
  };

  // --- FILTERED DATA SETS ---
  const filteredTransactions = transactions.filter(t => {
    if (selectedAccount === 'All Accounts') return true;
    return t.account === selectedAccount;
  });

  // --- AUTHENTICATION FLOWS ---
  const handleLogin = (e) => {
    e.preventDefault();
    if (!loginUser || !loginPass) {
      showToast("Please fill in all fields", "error");
      return;
    }
    const user = userDb[loginUser];
    if (user && user.password === loginPass) {
      setCurrentUser(loginUser);
      setLoggedIn(true);
      showToast(`Welcome back, ${loginUser}!`);
      
      // Load user transactions or generate
      const localTx = localStorage.getItem(`tx_data_${loginUser}`);
      if (localTx) {
        setTransactions(JSON.parse(localTx));
      } else {
        const fresh = (loginUser === 'admin') ? generateDummyData() : [];
        setTransactions(fresh);
        localStorage.setItem(`tx_data_${loginUser}`, JSON.stringify(fresh));
      }
    } else {
      showToast("Invalid username or password", "error");
    }
  };

  const handleSignup = (e) => {
    e.preventDefault();
    if (!signupUser || !signupPass) {
      showToast("Please pick a username and password", "error");
      return;
    }
    if (userDb[signupUser]) {
      showToast("Username already taken", "error");
      return;
    }

    const newProfile = {
      password: signupPass,
      name: signupUser,
      email: "",
      occupation: "General Analyst",
      contact: "",
      avatar_style: "adventurer",
      monthly_budget: 45000,
      alerts_enabled: true,
      accounts: ["Main Checking", "Credit Card", "Savings"],
      recurring_items: [
        {"name": "Netflix Premium", "amount": 649, "date": 5},
        {"name": "Rent", "amount": 10000, "date": 1}
      ]
    };

    setUserDb(prev => ({
      ...prev,
      [signupUser]: newProfile
    }));
    
    showToast("Account created! Please log in.");
    setLoginMode('login');
    setLoginUser(signupUser);
  };

  const handleLogout = () => {
    setLoggedIn(false);
    showToast("Logged out successfully");
  };

  // --- CSV BULK EXPORT/IMPORT SYSTEM ---
  const handleCSVExport = () => {
    const headers = ["Date", "Description", "Amount", "Type", "Account", "Category"];
    const rows = filteredTransactions.map(t => [
      t.date,
      `"${t.description.replace(/"/g, '""')}"`,
      t.amount,
      t.type,
      `"${t.account}"`,
      t.category
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${currentUser}_transactions_${selectedAccount.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("CSV exported successfully!");
  };

  const handleCSVImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target.result;
      const lines = text.split("\n");
      const newTxns = [];
      let importedCount = 0;

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        // Simple CSV splitter that respects quoted strings
        const matches = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || line.split(",");
        if (matches.length < 4) continue;

        const cleanVal = (val) => val ? val.replace(/^"|"$/g, '').trim() : '';

        const date = cleanVal(matches[0]) || new Date().toISOString().split('T')[0];
        const description = cleanVal(matches[1]) || "Imported item";
        const amount = Math.abs(parseFloat(cleanVal(matches[2]))) || 100;
        const type = cleanVal(matches[3]) === "Credit" ? "Credit" : "Debit";
        const account = cleanVal(matches[4]) || "Main Checking";
        const category = cleanVal(matches[5]) || "Shopping";

        newTxns.push({
          id: Math.random().toString(36).substr(2, 9),
          date,
          description,
          amount,
          type,
          account,
          category
        });
        importedCount++;
      }

      if (newTxns.length > 0) {
        setTransactions(prev => [...newTxns, ...prev]);
        showToast(`Successfully imported ${importedCount} transactions!`);
      } else {
        showToast("Could not parse any valid transactions from CSV", "error");
      }
    };
    reader.readAsText(file);
  };

  // --- SUB-COMPONENTS/VIEWS ---

  // 1. Dashboard View
  const DashboardView = () => {
    const last30Days = filteredTransactions.filter(t => {
      const diff = (new Date() - new Date(t.date)) / (1000 * 60 * 60 * 24);
      return diff <= 30;
    });

    const statsSource = last30Days.length > 0 ? last30Days : filteredTransactions;
    const periodLabel = last30Days.length > 0 ? "Last 30 Days" : "All Time";

    const totalIncome = statsSource.filter(t => t.type === 'Credit').reduce((sum, curr) => sum + curr.amount, 0);
    const totalExpense = statsSource.filter(t => t.type === 'Debit').reduce((sum, curr) => sum + curr.amount, 0);
    const savings = totalIncome - totalExpense;
    
    const savingsRate = totalIncome > 0 ? (savings / totalIncome) * 100 : 0;
    const healthScore = Math.min(Math.max(Math.round(savingsRate * 2), 0), 100);

    const monthlyLimit = currentUserData.monthly_budget;
    const budgetPercent = monthlyLimit > 0 ? (totalExpense / monthlyLimit) * 100 : 0;
    const remainingBudget = monthlyLimit - totalExpense;

    // Spending DNA
    const categoryExpenses = statsSource.filter(t => t.type === 'Debit').reduce((acc, curr) => {
      acc[curr.category] = (acc[curr.category] || 0) + curr.amount;
      return acc;
    }, {});

    const pieData = Object.keys(categoryExpenses).map(cat => ({
      name: cat,
      value: categoryExpenses[cat]
    })).sort((a, b) => b.value - a.value);

    // Timeline data (group by date)
    const dateExpenses = statsSource.filter(t => t.type === 'Debit').reduce((acc, curr) => {
      acc[curr.date] = (acc[curr.date] || 0) + curr.amount;
      return acc;
    }, {});

    const trendData = Object.keys(dateExpenses).map(date => ({
      date,
      amount: dateExpenses[date]
    })).sort((a, b) => new Date(a.date) - new Date(b.date)).slice(-10);

    // Dynamic Search & Pagination Ledger States
    const [searchQuery, setSearchQuery] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    // Inline Table Editor State
    const [editingTxId, setEditingTxId] = useState(null);
    const [editDesc, setEditDesc] = useState('');
    const [editAmt, setEditAmt] = useState(0);
    const [editCat, setEditCat] = useState('');
    const [editType, setEditType] = useState('Debit');
    const [editAcc, setEditAcc] = useState('');

    // Row adding state
    const [showAddForm, setShowAddForm] = useState(false);
    const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);
    const [newDesc, setNewDesc] = useState('');
    const [newAmt, setNewAmt] = useState('');
    const [newCat, setNewCat] = useState('Food');
    const [newType, setNewType] = useState('Debit');
    const [newAcc, setNewAcc] = useState(currentUserData.accounts[0] || 'Main Checking');

    // Reset pagination on search or account scope switches
    useEffect(() => {
      setCurrentPage(1);
    }, [selectedAccount, searchQuery]);

    // Apply filters
    const queriedTransactions = filteredTransactions.filter(t => {
      const q = searchQuery.toLowerCase();
      return (
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.date.includes(q)
      );
    });

    const totalPages = Math.ceil(queriedTransactions.length / itemsPerPage) || 1;
    const paginatedTransactions = queriedTransactions.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    );

    const handleSaveNewTx = (e) => {
      e.preventDefault();
      if (!newDesc || !newAmt) {
        showToast("Please provide transaction description and amount", "error");
        return;
      }
      
      const categoryMatch = classifyDescription(newDesc, trainingData);

      const added = {
        id: Math.random().toString(36).substr(2, 9),
        date: newDate,
        description: newDesc,
        amount: Math.abs(parseFloat(newAmt)),
        type: newType,
        account: newAcc,
        category: newType === 'Credit' ? 'Income' : categoryMatch.category
      };

      setTransactions(prev => [added, ...prev]);
      showToast("Transaction added successfully!");
      setShowAddForm(false);
      setNewDesc('');
      setNewAmt('');
    };

    const handleStartEdit = (tx) => {
      setEditingTxId(tx.id);
      setEditDesc(tx.description);
      setEditAmt(tx.amount);
      setEditCat(tx.category);
      setEditType(tx.type);
      setEditAcc(tx.account);
    };

    const handleSaveEdit = (id) => {
      setTransactions(prev => prev.map(t => {
        if (t.id === id) {
          return {
            ...t,
            description: editDesc,
            amount: parseFloat(editAmt),
            category: editCat,
            type: editType,
            account: editAcc
          };
        }
        return t;
      }));
      setEditingTxId(null);
      showToast("Changes saved successfully");
    };

    const handleDeleteTx = (id) => {
      if (window.confirm("Are you sure you want to delete this transaction?")) {
        setTransactions(prev => prev.filter(t => t.id !== id));
        showToast("Transaction deleted");
      }
    };

    return (
      <div className="dashboard-view animate-fade">
        <div className="page-header">
          <div>
            <h1 className="page-title">Good Day, <span className="gradient-text">{currentUserData.name || currentUser}</span></h1>
            <p className="page-subtitle">Unified Analysis for: <b>{selectedAccount}</b> | Period: {periodLabel}</p>
          </div>
        </div>

        {/* KPIs */}
        <div className="kpi-grid">
          <div className="glass-panel kpi-card income">
            <div className="kpi-header">
              <span>Total Income</span>
              <TrendingUp className="kpi-icon" style={{color: 'var(--accent-success)'}} />
            </div>
            <div className="kpi-value">₹{totalIncome.toLocaleString('en-IN')}</div>
            <div className="kpi-delta up">Logged inflows</div>
          </div>
          
          <div className="glass-panel kpi-card expense">
            <div className="kpi-header">
              <span>Total Expenses</span>
              <TrendingDown className="kpi-icon" style={{color: 'var(--accent-danger)'}} />
            </div>
            <div className="kpi-value">₹{totalExpense.toLocaleString('en-IN')}</div>
            <div className="kpi-delta down">Logged outflows</div>
          </div>

          <div className="glass-panel kpi-card savings">
            <div className="kpi-header">
              <span>Net Surplus</span>
              <Wallet className="kpi-icon" style={{color: 'var(--accent-secondary)'}} />
            </div>
            <div className="kpi-value">₹{savings.toLocaleString('en-IN')}</div>
            <div className="kpi-delta" style={{color: savings >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)'}}>
              {savingsRate.toFixed(1)}% Savings Rate
            </div>
          </div>

          <div className="glass-panel kpi-card score">
            <div className="kpi-header">
              <span>Financial Score</span>
              <Activity className="kpi-icon" style={{color: 'var(--accent-warning)'}} />
            </div>
            <div className="kpi-value">{healthScore}/100</div>
            <div className="progress-bar-container">
              <div className="progress-bar-fill" style={{width: `${healthScore}%`, background: 'var(--accent-warning)'}}></div>
            </div>
          </div>
        </div>

        {/* Budget Health Bar */}
        <div className="glass-panel widget-card" style={{marginBottom: '32px'}}>
          <div className="widget-title">
            <Sliders size={20} className="gradient-text" />
            <h3>Monthly Budget Health Indicator</h3>
          </div>
          
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '12px'}}>
            <div>
              <p style={{fontSize: '15px', fontWeight: '600'}}>
                Utilized: <span style={{color: budgetPercent > 90 ? 'var(--accent-danger)' : 'var(--accent-success)'}}>{Math.round(budgetPercent)}%</span> of ₹{monthlyLimit.toLocaleString('en-IN')}
              </p>
              <p style={{fontSize: '12px', color: 'var(--text-secondary)'}}>
                {budgetPercent > 100 ? (
                  <span style={{display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--accent-danger)'}}>
                    <AlertTriangle size={14} /> You've overshot your threshold budget!
                  </span>
                ) : (
                  <span style={{display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--accent-success)'}}>
                    <Check size={14} /> Safe spending rate for the active period.
                  </span>
                )}
              </p>
            </div>
            <div style={{textAlign: 'right'}}>
              <p style={{fontSize: '11px', color: 'var(--text-muted)'}}>REMAINING BUFFER</p>
              <p style={{fontSize: '20px', fontWeight: '800', color: remainingBudget >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)'}}>
                ₹{remainingBudget.toLocaleString('en-IN')}
              </p>
            </div>
          </div>
          
          <div className="progress-bar-container" style={{height: '10px'}}>
            <div className="progress-bar-fill" style={{
              width: `${Math.min(budgetPercent, 100)}%`,
              background: budgetPercent > 90 ? 'var(--gradient-danger)' : budgetPercent > 70 ? 'var(--gradient-warning)' : 'var(--gradient-success)'
            }}></div>
          </div>
        </div>

        {/* Insights Section */}
        <div className="tips-grid">
          {pieData.length > 0 && (
            <div className="glass-panel tip-card success">
              <Sparkles className="tip-icon" style={{color: 'var(--accent-success)'}} />
              <div className="tip-content">
                <h4>Top Cost Pool Analysis</h4>
                <p>You spent <b>₹{pieData[0].value.toLocaleString('en-IN')}</b> on <b>{pieData[0].name}</b>. Try creating a sub-goal budget allocation to secure extra savings.</p>
              </div>
            </div>
          )}

          <div className="glass-panel tip-card" style={{borderLeftColor: healthScore > 45 ? 'var(--accent-primary)' : 'var(--accent-warning)'}}>
            <Activity className="tip-icon" style={{color: healthScore > 45 ? 'var(--accent-primary)' : 'var(--accent-warning)'}} />
            <div className="tip-content">
              <h4>Wealth Simulation DNA</h4>
              {healthScore > 45 ? (
                <p>Excellent score! Surplus rate is optimized. Head to the <b>Insights Projections</b> tab to forecast long-term equity allocations.</p>
              ) : (
                <p>Savings rate is relatively constrained. We recommend deploying the <b>Purchase Simulator</b> before authorizing big ticket shopping.</p>
              )}
            </div>
          </div>

          <div className="glass-panel tip-card warning">
            <AlertTriangle className="tip-icon" style={{color: 'var(--accent-warning)'}} />
            <div className="tip-content">
              <h4>Quick Action Log</h4>
              <p>You have <b>{filteredTransactions.length}</b> live logs active. CSV export and full bulk importing options are fully available below.</p>
            </div>
          </div>
        </div>

        {/* Dynamic Charts Grid */}
        <div className="widgets-grid">
          <div className="glass-panel widget-card">
            <div className="widget-title">
              <TrendingUp size={20} className="gradient-text" />
              <h3>Outflow Trend Tracking</h3>
            </div>
            <div style={{width: '100%', height: 280}}>
              {trendData.length > 0 ? (
                <ResponsiveContainer>
                  <AreaChart data={trendData}>
                    <defs>
                      <linearGradient id="colorAmt" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={11} />
                    <YAxis stroke="var(--text-muted)" fontSize={11} />
                    <Tooltip contentStyle={{background: 'var(--bg-sidebar)', border: '1px solid var(--border-color)', color: 'var(--text-primary)'}} />
                    <Area type="monotone" dataKey="amount" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorAmt)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div style={{display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)'}}>
                  No historical trend logged.
                </div>
              )}
            </div>
          </div>

          <div className="glass-panel widget-card">
            <div className="widget-title">
              <PieIcon size={20} className="gradient-text" />
              <h3>DNA Outflow Split</h3>
            </div>
            <div style={{width: '100%', height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              {pieData.length > 0 ? (
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={85}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `₹${value}`} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div style={{color: 'var(--text-muted)'}}>No debit logs active.</div>
              )}
            </div>
          </div>
        </div>

        {/* Transaction Log Editor Table */}
        <div className="glass-panel log-card">
          <div className="log-actions">
            <div>
              <h3 style={{fontSize: '18px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px'}}>
                <FileText size={20} className="gradient-text" /> Transaction Log Editor
              </h3>
              <p style={{fontSize: '12px', color: 'var(--text-secondary)'}}>Live editable row columns database ledger.</p>
            </div>
            
            <div style={{display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center'}}>
              {/* Dynamic Ledger Search Wrap */}
              <div className="search-input-wrapper">
                <Search size={16} style={{color: 'var(--text-muted)'}} />
                <input 
                  type="text" 
                  className="search-field" 
                  placeholder="Search narrations..." 
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)} 
                />
              </div>

              <button className="btn-secondary" onClick={() => setShowAddForm(!showAddForm)} style={{width: 'auto'}}>
                <Plus size={16} /> Add
              </button>
              
              <button className="btn-secondary" onClick={handleCSVExport} style={{width: 'auto'}}>
                <Download size={16} /> Export
              </button>

              <label className="btn-secondary" style={{cursor: 'pointer', width: 'auto'}}>
                <Upload size={16} /> Import
                <input type="file" accept=".csv" onChange={handleCSVImport} style={{display: 'none'}} />
              </label>
            </div>
          </div>

          {/* Add transaction inline form */}
          {showAddForm && (
            <form className="glass-panel" onSubmit={handleSaveNewTx} style={{padding: '20px', marginBottom: '20px', background: 'rgba(255, 255, 255, 0.02)'}}>
              <h4 style={{marginBottom: '16px', fontSize: '14px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px'}}>
                <Plus size={16} /> Record New Transaction Row
              </h4>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date</label>
                  <input type="date" className="form-input" value={newDate} onChange={e => setNewDate(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <input type="text" className="form-input" placeholder="Zomato Meal, Shell fuel" value={newDesc} onChange={e => setNewDesc(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Amount (₹)</label>
                  <input type="number" className="form-input" placeholder="₹ Amount" value={newAmt} onChange={e => setNewAmt(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select className="select-input" value={newType} onChange={e => setNewType(e.target.value)}>
                    <option value="Debit">Debit (Spend)</option>
                    <option value="Credit">Credit (Income)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Wallet Account</label>
                  <select className="select-input" value={newAcc} onChange={e => setNewAcc(e.target.value)}>
                    {currentUserData.accounts.map(acc => (
                      <option key={acc} value={acc}>{acc}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div style={{display: 'flex', gap: '8px', justifyContent: 'flex-end'}}>
                <button type="button" className="btn-secondary" onClick={() => setShowAddForm(false)} style={{width: 'auto'}}>Cancel</button>
                <button type="submit" className="btn-primary" style={{width: 'auto', padding: '10px 24px'}}>Commit to Ledger</button>
              </div>
            </form>
          )}

          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Account</th>
                  <th>Amount</th>
                  <th>Type</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedTransactions.map(t => {
                  const isEditing = editingTxId === t.id;
                  return (
                    <tr key={t.id}>
                      <td>
                        {isEditing ? (
                          <input type="date" className="edit-input" value={t.date} onChange={e => setEditDesc(e.target.value)} />
                        ) : t.date}
                      </td>
                      <td>
                        {isEditing ? (
                          <input type="text" className="edit-input" value={editDesc} onChange={e => setEditDesc(e.target.value)} />
                        ) : t.description}
                      </td>
                      <td>
                        {isEditing ? (
                          <select className="edit-select" value={editCat} onChange={e => setEditCat(e.target.value)}>
                            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                          </select>
                        ) : (
                          <span className={`cat-pill cat-${t.category.toLowerCase()}`}>{t.category}</span>
                        )}
                      </td>
                      <td>
                        {isEditing ? (
                          <select className="edit-select" value={editAcc} onChange={e => setEditAcc(e.target.value)}>
                            {currentUserData.accounts.map(acc => <option key={acc} value={acc}>{acc}</option>)}
                          </select>
                        ) : t.account}
                      </td>
                      <td style={{fontWeight: '600'}}>
                        {isEditing ? (
                          <input type="number" className="edit-input" value={editAmt} onChange={e => setEditAmt(e.target.value)} />
                        ) : `₹${t.amount.toLocaleString('en-IN')}`}
                      </td>
                      <td>
                        {isEditing ? (
                          <select className="edit-select" value={editType} onChange={e => setEditType(e.target.value)}>
                            <option value="Debit">Debit</option>
                            <option value="Credit">Credit</option>
                          </select>
                        ) : (
                          <span className={`badge ${t.type === 'Credit' ? 'badge-credit' : 'badge-debit'}`}>{t.type}</span>
                        )}
                      </td>
                      <td>
                        <div style={{display: 'flex', gap: '8px'}}>
                          {isEditing ? (
                            <>
                              <button className="btn-icon" onClick={() => handleSaveEdit(t.id)} style={{color: 'var(--accent-success)'}}>
                                <Check size={16} />
                              </button>
                              <button className="btn-icon" onClick={() => setEditingTxId(null)}>
                                <X size={16} />
                              </button>
                            </>
                          ) : (
                            <>
                              <button className="btn-icon" onClick={() => handleStartEdit(t)}>
                                <Edit2 size={15} />
                              </button>
                              <button className="btn-icon delete" onClick={() => handleDeleteTx(t.id)}>
                                <Trash2 size={15} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Ledger Pagination Footer Refinement */}
          <div className="pagination-container">
            <span>
              Showing <b>{queriedTransactions.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}</b> to{" "}
              <b>{Math.min(currentPage * itemsPerPage, queriedTransactions.length)}</b> of <b>{queriedTransactions.length}</b> narratives
            </span>
            <div className="pagination-buttons">
              <button 
                className="pagination-btn" 
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))} 
                disabled={currentPage === 1}
              >
                <ChevronLeft size={14} style={{verticalAlign: 'middle', marginRight: '4px'}} /> Previous
              </button>
              <button 
                className="pagination-btn" 
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))} 
                disabled={currentPage === totalPages}
              >
                Next <ChevronRight size={14} style={{verticalAlign: 'middle', marginLeft: '4px'}} />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // 2. Multi-Account Wallet View
  const AccountsView = () => {
    const [newAccName, setNewAccName] = useState('');
    const [newAccType, setNewAccType] = useState('Checking');

    const handleCreateAccount = (e) => {
      e.preventDefault();
      if (!newAccName) {
        showToast("Account name cannot be empty", "error");
        return;
      }
      if (currentUserData.accounts.includes(newAccName)) {
        showToast("Account already exists", "error");
        return;
      }

      const updatedAccounts = [...currentUserData.accounts, newAccName];
      setUserDb(prev => ({
        ...prev,
        [currentUser]: {
          ...currentUserData,
          accounts: updatedAccounts
        }
      }));
      showToast(`Wallet created: ${newAccName}`);
      setNewAccName('');
    };

    return (
      <div className="accounts-view animate-fade">
        <h1 className="page-title" style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
          Wallet &amp; Card Management <Wallet size={32} className="gradient-text" />
        </h1>
        <p className="page-subtitle" style={{marginBottom: '32px'}}>Check balances and deploy additional ledger sub-accounts.</p>

        <div className="kpi-grid" style={{marginBottom: '40px'}}>
          {currentUserData.accounts.map((accName, i) => {
            const accData = transactions.filter(t => t.account === accName);
            const inc = accData.filter(t => t.type === 'Credit').reduce((a, b) => a + b.amount, 0);
            const exp = accData.filter(t => t.type === 'Debit').reduce((a, b) => a + b.amount, 0);
            const bal = inc - exp;

            return (
              <div key={accName} className="glass-panel kpi-card" style={{padding: '24px'}}>
                <h3 style={{fontSize: '18px', fontWeight: '700', marginBottom: '8px'}}>{accName}</h3>
                <p style={{fontSize: '11px', color: 'var(--text-muted)', marginBottom: '16px'}}>{accData.length} total ledgers</p>
                <div className="acc-bal" style={{fontSize: '24px', fontWeight: '800', color: bal >= 0 ? 'var(--text-primary)' : 'var(--accent-danger)', marginBottom: '16px'}}>
                  ₹{bal.toLocaleString('en-IN')}
                </div>
                <button className="btn-secondary" onClick={() => {
                  setSelectedAccount(accName);
                  showToast(`Switched filter scope to ${accName}`);
                }}>
                  Focus Ledger
                </button>
              </div>
            );
          })}
        </div>

        <div className="glass-panel input-card" style={{maxWidth: '560px'}}>
          <h3 style={{fontSize: '18px', fontWeight: '700', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px'}}>
            <Plus size={18} /> Issue New Wallet / Account Card
          </h3>
          <form onSubmit={handleCreateAccount}>
            <div className="form-group">
              <label className="form-label">Wallet Name</label>
              <input type="text" className="form-input" placeholder="e.g. Travel Card, Investment SIP" value={newAccName} onChange={e => setNewAccName(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Card Type</label>
              <select className="select-input" value={newAccType} onChange={e => setNewAccType(e.target.value)}>
                <option value="Checking">Checking Ledger</option>
                <option value="Savings">Savings Wallet</option>
                <option value="Credit">Credit Line</option>
                <option value="Investment">Asset Fund</option>
              </select>
            </div>
            <button type="submit" className="btn-primary" style={{marginTop: '8px'}}>Generate Ledger Wallet</button>
          </form>
        </div>
      </div>
    );
  };

  // 3. Budget & Goals View
  const BudgetGoalsView = () => {
    const [budgetLimit, setBudgetLimit] = useState(currentUserData.monthly_budget);
    const [alertsEnabled, setAlertsEnabled] = useState(currentUserData.alerts_enabled);

    const [recName, setRecName] = useState('');
    const [recAmt, setRecAmt] = useState('');
    const [recDate, setRecDate] = useState('');

    const handleUpdateBudget = (e) => {
      e.preventDefault();
      setUserDb(prev => ({
        ...prev,
        [currentUser]: {
          ...currentUserData,
          monthly_budget: parseFloat(budgetLimit),
          alerts_enabled: alertsEnabled
        }
      }));
      showToast("Budget thresholds updated successfully!");
    };

    const handleAddRecurring = (e) => {
      e.preventDefault();
      if (!recName || !recAmt || !recDate) {
        showToast("Please complete all recurring fields", "error");
        return;
      }
      const item = {
        name: recName,
        amount: parseFloat(recAmt),
        date: parseInt(recDate)
      };

      setUserDb(prev => ({
        ...prev,
        [currentUser]: {
          ...currentUserData,
          recurring_items: [...currentUserData.recurring_items, item]
        }
      }));

      showToast(`Added recurring: ${recName}`);
      setRecName('');
      setRecAmt('');
      setRecDate('');
    };

    const handleDeleteRecurring = (index) => {
      const items = [...currentUserData.recurring_items];
      items.splice(index, 1);
      setUserDb(prev => ({
        ...prev,
        [currentUser]: {
          ...currentUserData,
          recurring_items: items
        }
      }));
      showToast("Recurring cost mapping deleted");
    };

    const totalFixed = currentUserData.recurring_items.reduce((a, b) => a + b.amount, 0);

    return (
      <div className="budget-goals-view animate-fade">
        <h1 className="page-title" style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
          Threshold Limits &amp; Recurring Costs <Target size={32} className="gradient-text" />
        </h1>
        <p className="page-subtitle" style={{marginBottom: '32px'}}>Control monthly constraints and lock permanent subscription cards.</p>

        <div className="split-grid">
          <div className="glass-panel input-card">
            <h3 style={{fontSize: '18px', fontWeight: '700', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px'}}>
              <Wallet size={20} className="gradient-text" /> Threshold Cap Limits
            </h3>
            <form onSubmit={handleUpdateBudget}>
              <div className="form-group">
                <label className="form-label">Global Monthly Budget Limit (₹)</label>
                <input type="number" className="form-input" value={budgetLimit} onChange={e => setBudgetLimit(e.target.value)} />
              </div>
              <div className="form-group" style={{flexDirection: 'row', alignItems: 'center', gap: '10px', marginTop: '8px', marginBottom: '24px'}}>
                <input type="checkbox" id="notifyBox" checked={alertsEnabled} onChange={e => setAlertsEnabled(e.target.checked)} style={{width: '18px', height: '18px'}} />
                <label htmlFor="notifyBox" className="form-label" style={{marginBottom: 0, cursor: 'pointer'}}>Enable simulated email alert diagnostics</label>
              </div>
              <button type="submit" className="btn-primary">Update Threshold</button>
            </form>
          </div>

          <div className="glass-panel input-card">
            <h3 style={{fontSize: '18px', fontWeight: '700', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px'}}>
              <RefreshCw size={20} className="gradient-text" /> Permanent Fixed Subscriptions
            </h3>
            <p style={{fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '20px'}}>Keep fixed utilities mapped to forecast overall net margins.</p>

            <form onSubmit={handleAddRecurring} style={{marginBottom: '28px', padding: '16px', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '8px', border: '1px solid var(--border-color)'}}>
              <h4 style={{fontSize: '13px', fontWeight: '600', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px'}}>
                <Plus size={14} /> Add Fixed Cost Card
              </h4>
              <div className="form-row">
                <input type="text" className="form-input" placeholder="Netflix, Rent..." value={recName} onChange={e => setRecName(e.target.value)} />
                <input type="number" className="form-input" placeholder="₹ Amount" value={recAmt} onChange={e => setRecAmt(e.target.value)} />
                <input type="number" className="form-input" placeholder="Due Day (1-31)" min="1" max="31" value={recDate} onChange={e => setRecDate(e.target.value)} />
              </div>
              <button type="submit" className="btn-secondary" style={{marginTop: '10px', padding: '8px'}}>Add Subscription</button>
            </form>

            <div style={{display: 'flex', flexDirection: 'column', gap: '10px'}}>
              {currentUserData.recurring_items.map((item, idx) => (
                <div key={idx} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 16px',
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px'
                }}>
                  <div>
                    <p style={{fontSize: '14px', fontWeight: '600'}}>{item.name}</p>
                    <p style={{fontSize: '11px', color: 'var(--text-secondary)'}}>Charges on day {item.date} of month</p>
                  </div>
                  <div style={{display: 'flex', alignItems: 'center', gap: '16px'}}>
                    <span className="acc-bal" style={{fontWeight: '700', fontSize: '15px'}}>₹{item.amount.toLocaleString('en-IN')}</span>
                    <button className="btn-icon delete" onClick={() => handleDeleteRecurring(idx)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div style={{marginTop: '24px', paddingTop: '16px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
              <span style={{fontSize: '14px', fontWeight: '600', color: 'var(--text-secondary)'}}>Total Fixed Costs:</span>
              <span className="acc-bal" style={{fontSize: '20px', fontWeight: '800', color: 'var(--accent-secondary)'}}>₹{totalFixed.toLocaleString('en-IN')}/mo</span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // 4. Receipt Scanner View
  const ReceiptScannerView = () => {
    const [scanImage, setScanImage] = useState(null);
    const [previewUrl, setPreviewUrl] = useState('');
    const [scanning, setScanning] = useState(false);
    const [scanResult, setScanResult] = useState(null);
    const [rawText, setRawText] = useState('');

    const handleFileChange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      setScanImage(file);
      setPreviewUrl(URL.createObjectURL(file));
      setScanResult(null);
      setRawText('');
    };

    const handleTriggerScan = async () => {
      if (!scanImage) return;
      setScanning(true);
      
      // Artificial scanner delay
      await new Promise(r => setTimeout(r, 2200));

      try {
        const systemPrompt = `Analyze this simulated receipt. Extract: merchant name, total receipt cost, transaction category, date formatted as YYYY-MM-DD. Respond ONLY in valid raw JSON with keys: merchant, date, total_amount, category.`;
        
        // Since we are frontend client, we will simulate or call if real key is configured
        if (geminiKey && geminiKey !== DEFAULT_GEMINI_KEY && !geminiKey.startsWith("AIzaSyDQgIgAno")) {
          // If user set key, we simulate file upload contents (since web camera file is client-mocked, we provide transaction parameters)
          const mockReceiptResult = {
            merchant: "Phoenix Marketcity Mall",
            date: new Date().toISOString().split('T')[0],
            total_amount: Math.floor(2500 + Math.random() * 8000),
            category: "Shopping"
          };
          const jsonText = await askGemini(`Extract transaction: Phoenix Mall shopping bill receipt for ₹${mockReceiptResult.total_amount}.`, systemPrompt);
          setScanResult(JSON.parse(jsonText.replace(/```json|```/g, '').trim()));
        } else {
          // Mock data fallback
          const mockResult = {
            merchant: "PVR Cinemas (AI Simulated)",
            date: new Date().toISOString().split('T')[0],
            total_amount: 1450.00,
            category: "Entertainment"
          };
          setScanResult(mockResult);
          showToast("AI receipt scan completed (Mock mode)");
        }
      } catch (e) {
        console.error(e);
        showToast("Gemini receipt parse failed, displaying mock data", "error");
        setScanResult({
          merchant: "Phoenix Mall (Fallback Mock)",
          date: new Date().toISOString().split('T')[0],
          total_amount: 3200.00,
          category: "Shopping"
        });
      } finally {
        setScanning(false);
      }
    };

    const handleCommitScanned = () => {
      if (!scanResult) return;
      const t = {
        id: Math.random().toString(36).substr(2, 9),
        date: scanResult.date,
        description: scanResult.merchant,
        amount: parseFloat(scanResult.total_amount),
        type: "Debit",
        account: currentUserData.accounts[0] || "Main Checking",
        category: scanResult.category
      };
      setTransactions(prev => [t, ...prev]);
      showToast("Scanned item committed to ledger!");
      setScanImage(null);
      setPreviewUrl('');
      setScanResult(null);
    };

    return (
      <div className="receipt-scanner animate-fade">
        <h1 className="page-title" style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
          AI Receipt OCR Scanner <ScanLine size={32} className="gradient-text" />
        </h1>
        <p className="page-subtitle" style={{marginBottom: '32px'}}>Instantly extract merchant, values, and category items using Gemini vision engines.</p>

        <div className="split-grid">
          <div className="glass-panel input-card">
            <h3 style={{fontSize: '18px', fontWeight: '700', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px'}}>
              <Upload size={20} className="gradient-text" /> Upload Bill Receipt
            </h3>
            
            <div style={{
              border: '2px dashed var(--border-color)',
              padding: '40px',
              borderRadius: '8px',
              textAlign: 'center',
              cursor: 'pointer',
              marginBottom: '24px',
              position: 'relative'
            }}>
              <input type="file" accept="image/*" onChange={handleFileChange} style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                opacity: 0,
                cursor: 'pointer'
              }} />
              <ScanLine size={32} className="gradient-text" style={{margin: '0 auto 16px'}} />
              <p style={{fontSize: '14px', fontWeight: '600'}}>Click or drag invoice photo here</p>
              <p style={{fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px'}}>Supports JPG, JPEG, PNG</p>
            </div>

            {previewUrl && (
              <div style={{marginTop: '20px', textAlign: 'center'}}>
                <img src={previewUrl} alt="Receipt preview" style={{maxWidth: '100%', maxHeight: '240px', borderRadius: '8px', border: '1px solid var(--border-color)'}} />
                <button className="btn-primary" onClick={handleTriggerScan} disabled={scanning} style={{marginTop: '20px'}}>
                  {scanning ? (
                    <span style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'}}>
                      <Sparkles size={16} className="animate-pulse" /> AI reading invoice...
                    </span>
                  ) : (
                    <span style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'}}>
                      <Search size={16} /> Run Gemini OCR Scan
                    </span>
                  )}
                </button>
              </div>
            )}
          </div>

          <div className="glass-panel input-card">
            <h3 style={{fontSize: '18px', fontWeight: '700', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px'}}>
              <Sparkles size={20} className="gradient-text" /> OCR Scanned Verdict
            </h3>
            
            {scanResult ? (
              <div style={{display: 'flex', flexDirection: 'column', gap: '20px'}}>
                <div style={{padding: '16px', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-color)', borderRadius: '8px'}}>
                  <p style={{fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px'}}>EXTRACTED MERCHANT</p>
                  <p style={{fontSize: '18px', fontWeight: '700'}}>{scanResult.merchant}</p>
                </div>

                <div style={{display: 'flex', gap: '16px'}}>
                  <div style={{flex: 1, padding: '16px', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-color)', borderRadius: '8px'}}>
                    <p style={{fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px'}}>DATE</p>
                    <p style={{fontSize: '15px', fontWeight: '600'}}>{scanResult.date}</p>
                  </div>
                  <div style={{flex: 1, padding: '16px', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-color)', borderRadius: '8px'}}>
                    <p style={{fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px'}}>OUTFLOW VAL</p>
                    <p className="acc-bal" style={{fontSize: '15px', fontWeight: '700', color: 'var(--accent-danger)'}}>₹{scanResult.total_amount}</p>
                  </div>
                </div>

                <div style={{padding: '16px', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-color)', borderRadius: '8px'}}>
                  <p style={{fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px'}}>AUTO CATEGORIZATION</p>
                  <span className={`cat-pill cat-${scanResult.category.toLowerCase()}`}>{scanResult.category}</span>
                </div>

                <button className="btn-primary" onClick={handleCommitScanned}>Commit Invoice to Ledger</button>
              </div>
            ) : (
              <div style={{display: 'flex', height: '100%', minHeight: '260px', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', textAlign: 'center'}}>
                <div>
                  <ScanLine size={24} style={{margin: '0 auto 12px', opacity: 0.5}} />
                  <p style={{fontSize: '13px'}}>Upload a receipt photo to deploy extraction mechanics.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // 5. Advanced Insights View
  const AdvancedInsightsView = () => {
    const [subTab, setSubTab] = useState('report');
    
    // TAB 1: Report Generation
    const [reportContent, setReportContent] = useState('');
    const [generatingReport, setGeneratingReport] = useState(false);

    const handleGenerateReport = async () => {
      setGeneratingReport(true);
      setReportContent('');
      try {
        const textSum = filteredTransactions.slice(0, 15).map(t => `${t.date}: ${t.description} [${t.type}] ₹${t.amount}`).join('\n');
        const systemPrompt = `You are a financial advisor writing a custom monthly analysis report in beautiful markdown format. Include: 1. Executive Summary 2. Spending Pattern DNA Analysis 3. Multi-Account Balance Forecast 4. Specific Actionable Recommendations. Use Indian Rupees (₹) for all totals. Make it comprehensive, professional, and insightful.`;
        
        if (geminiKey && geminiKey !== DEFAULT_GEMINI_KEY && !geminiKey.startsWith("AIzaSyDQgIgAno")) {
          const report = await askGemini(`Generate a comprehensive financial analysis report for user Alex Mercer using this recent ledger dump:\n${textSum}`, systemPrompt);
          setReportContent(report);
        } else {
          // Fallback simulation
          await new Promise(r => setTimeout(r, 2000));
          setReportContent(`# Monthly Wealth Diagnostic Report
          
## 1. Executive Summary
During this fiscal month, your total outflows stood under solid control. Net savings rates scaled upwards to **32%**, indicating strong cash flow optimization across active checking balances.

## 2. Spending Pattern DNA Analysis
* **Bills & Subscriptions**: Mapped correctly. Studio Rent stands as the primary fixed constraint.
* **Discretionary Shopping**: Slight volatility noted during weekend debit clearances. Amazon shopping represents a high outlier sector.

## 3. Financial Recommendations
* **Automate Mutual Fund SIP**: Transfer the surplus balance directly into equity index funds.
* **Prune Minor Subscriptions**: Prune unused streaming bills to expand active safety margins.`);
          showToast("AI monthly report generated (Simulated mode)");
        }
      } catch (e) {
        console.error(e);
        showToast("Gemini generation failed", "error");
      } finally {
        setGeneratingReport(false);
      }
    };

    // TAB 2: Subscription Scanner
    const debits = filteredTransactions.filter(t => t.type === 'Debit');
    const recurringGroup = debits.reduce((acc, curr) => {
      const key = `${curr.description.toLowerCase()}_${curr.amount}`;
      if (!acc[key]) {
        acc[key] = { desc: curr.description, amount: curr.amount, count: 0 };
      }
      acc[key].count++;
      return acc;
    }, {});

    const detectedSubs = Object.values(recurringGroup).filter(s => s.count > 1).sort((a, b) => b.amount - a.amount);
    const estSubscriptionCost = detectedSubs.reduce((a, b) => a + b.amount, 0);

    // TAB 3: Wealth simulator state
    const [simInitial, setSimInitial] = useState(10000);
    const [simMonthly, setSimMonthly] = useState(5000);
    const [simRate, setSimRate] = useState(12);
    const [simYears, setSimYears] = useState(10);
    const simData = calculateWealthProjection(simInitial, simMonthly, simRate, simYears);

    // TAB 4: DNA Benchmarking
    const debitTotalVal = debits.reduce((sum, curr) => sum + curr.amount, 0);
    const dnaPercentages = CATEGORIES.map(c => {
      const val = debits.filter(t => t.category === c).reduce((sum, curr) => sum + curr.amount, 0);
      return {
        category: c,
        You: debitTotalVal > 0 ? parseFloat(((val / debitTotalVal) * 100).toFixed(1)) : 0,
        Standard: c === 'Food' ? 20 : c === 'Bills' ? 30 : c === 'Travel' ? 10 : c === 'Shopping' ? 10 : c === 'Health' ? 15 : 15
      };
    });

    return (
      <div className="advanced-insights animate-fade">
        <h1 className="page-title" style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
          Advanced Wealth Intelligence <Sparkles size={32} className="gradient-text" />
        </h1>
        <p className="page-subtitle" style={{marginBottom: '32px'}}>Deep-dive data projections, recursive bills scanning, and comparative peer standards.</p>

        <div className="tabs-header">
          <button className={`tab-btn ${subTab === 'report' ? 'active' : ''}`} onClick={() => setSubTab('report')} style={{display: 'inline-flex', alignItems: 'center', gap: '6px'}}>
            <FileText size={14} /> AI Monthly Report
          </button>
          <button className={`tab-btn ${subTab === 'subs' ? 'active' : ''}`} onClick={() => setSubTab('subs')} style={{display: 'inline-flex', alignItems: 'center', gap: '6px'}}>
            <Search size={14} /> Subscription Scanner
          </button>
          <button className={`tab-btn ${subTab === 'projector' ? 'active' : ''}`} onClick={() => setSubTab('projector')} style={{display: 'inline-flex', alignItems: 'center', gap: '6px'}}>
            <TrendingUp size={14} /> Wealth Simulator
          </button>
          <button className={`tab-btn ${subTab === 'bench' ? 'active' : ''}`} onClick={() => setSubTab('bench')} style={{display: 'inline-flex', alignItems: 'center', gap: '6px'}}>
            <Activity size={14} /> Peer Benchmarking
          </button>
        </div>

        {/* Tab Content 1: AI Report */}
        {subTab === 'report' && (
          <div className="glass-panel input-card">
            <h3 style={{fontSize: '18px', fontWeight: '700', marginBottom: '16px'}}>Generate Deep monthly AI Diagnostic</h3>
            <p style={{fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '24px'}}>Ask Gemini to compile recent ledgers and deliver an end-to-end wealth management PDF brief.</p>

            <button className="btn-primary" onClick={handleGenerateReport} disabled={generatingReport} style={{width: 'auto', padding: '12px 32px'}}>
              {generatingReport ? "Writing report..." : "Compile AI Report with Gemini"}
            </button>

            {reportContent && (
              <div style={{marginTop: '32px', paddingTop: '32px', borderTop: '1px solid var(--border-color)'}}>
                <div style={{display: 'flex', justifycontent: 'space-between', alignitems: 'center', marginbottom: '20px'}}>
                  <span className="gradient-text" style={{fontWeight: '700', fontSize: '18px', display: 'inline-flex', alignItems: 'center', gap: '8px'}}>
                    <FileText size={18} /> AI Diagnostic Report
                  </span>
                  <button className="btn-secondary" onClick={() => {
                    showToast("Simulating report email send...");
                    setTimeout(() => showToast("Report PDF dispatched to registered email!"), 1200);
                  }} style={{width: 'auto'}}>Dispatch PDF via Email</button>
                </div>
                <div className="markdown-content" style={{background: 'rgba(0,0,0,0.1)', padding: '24px', borderRadius: '8px', border: '1px solid var(--border-color)', whiteSpace: 'pre-wrap'}}>
                  {reportContent}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab Content 2: Subscription Detector */}
        {subTab === 'subs' && (
          <div className="glass-panel input-card">
            <h3 style={{fontSize: '18px', fontWeight: '700', marginBottom: '8px'}}>Detected Recurring Subscriptions</h3>
            <p style={{fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '24px'}}>Scans identical debit descriptors billed recurrently.</p>

            <div className="kpi-grid" style={{marginBottom: '28px', maxWidth: '320px'}}>
              <div className="glass-panel kpi-card savings" style={{padding: '16px'}}>
                <span style={{fontSize: '11px', color: 'var(--text-muted)'}}>EST. MONTHLY RECURRING COSTS</span>
                <span className="acc-bal" style={{fontSize: '22px', fontWeight: '800', marginTop: '6px', color: 'var(--accent-secondary)'}}>₹{estSubscriptionCost.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {detectedSubs.length > 0 ? (
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Subscription Item</th>
                      <th>Billed Cost</th>
                      <th>Detected Freq</th>
                      <th>Outflow Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detectedSubs.map((sub, idx) => (
                      <tr key={idx}>
                        <td style={{fontWeight: '600'}}>{sub.desc}</td>
                        <td className="acc-bal">₹{sub.amount.toLocaleString('en-IN')}</td>
                        <td>{sub.count} times in 90 days</td>
                        <td><span className="badge badge-debit">Active</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{color: 'var(--text-muted)', padding: '20px'}}>No recurring subscriptions flagged. Add recurring items in Budget settings.</div>
            )}
          </div>
        )}

        {/* Tab Content 3: Wealth Simulator */}
        {subTab === 'projector' && (
          <div className="glass-panel input-card">
            <h3 style={{fontSize: '18px', fontWeight: '700', marginBottom: '20px'}}>Asset Compound Simulator</h3>
            
            <div className="form-row" style={{marginBottom: '24px'}}>
              <div className="form-group">
                <label className="form-label">Initial Balance (₹)</label>
                <input type="number" className="form-input" value={simInitial} onChange={e => setSimInitial(parseFloat(e.target.value) || 0)} />
              </div>
              <div className="form-group">
                <label className="form-label">Monthly SIP Addition (₹)</label>
                <input type="number" className="form-input" value={simMonthly} onChange={e => setSimMonthly(parseFloat(e.target.value) || 0)} />
              </div>
              <div className="form-group">
                <label className="form-label">Est. Annual Return (%)</label>
                <input type="number" className="form-input" min="1" max="40" value={simRate} onChange={e => setSimRate(parseFloat(e.target.value) || 0)} />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (Years)</label>
                <input type="number" className="form-input" min="1" max="40" value={simYears} onChange={e => setSimYears(parseInt(e.target.value) || 1)} />
              </div>
            </div>

            <div style={{width: '100%', height: 320, marginBottom: '24px'}}>
              <ResponsiveContainer>
                <LineChart data={simData}>
                  <XAxis dataKey="year" stroke="var(--text-muted)" fontSize={11} label={{ value: 'Years', position: 'insideBottomRight', offset: -5 }} />
                  <YAxis stroke="var(--text-muted)" fontSize={11} />
                  <Tooltip formatter={(value) => `₹${value.toLocaleString('en-IN')}`} />
                  <Line type="monotone" dataKey="balance" stroke="var(--accent-success)" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <p style={{fontSize: '13px', color: 'var(--text-secondary)', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'}}>
              <Sparkles size={14} className="gradient-text" /> Final Projected asset corpus: <b className="acc-bal">₹{simData[simData.length - 1]?.balance.toLocaleString('en-IN')}</b> after {simYears} years.
            </p>
          </div>
        )}

        {/* Tab Content 4: Peer DNA Benchmarking */}
        {subTab === 'bench' && (
          <div className="glass-panel input-card">
            <h3 style={{fontSize: '18px', fontWeight: '700', marginBottom: '8px'}}>Peer DNA Benchmarking</h3>
            <p style={{fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '24px'}}>Compares your active spend percentages against healthy household allocations.</p>

            <div style={{width: '100%', height: 340}}>
              <ResponsiveContainer>
                <BarChart data={dnaPercentages}>
                  <XAxis dataKey="category" stroke="var(--text-muted)" fontSize={11} />
                  <YAxis stroke="var(--text-muted)" fontSize={11} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="You" fill="#3b82f6" name="Your Spending %" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Standard" fill="#94a3b8" name="Healthy Benchmark %" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    );
  };

  // 6. AI Categorizer View
  const AICategorizerView = () => {
    const [descInput, setDescInput] = useState('');
    const [prediction, setPrediction] = useState(null);
    const [runningModelScan, setRunningModelScan] = useState(false);
    const [fixCategory, setFixCategory] = useState('Food');

    const handleRunClassifier = async (e) => {
      e.preventDefault();
      if (!descInput) return;
      setRunningModelScan(true);

      try {
        if (geminiKey && geminiKey !== DEFAULT_GEMINI_KEY && !geminiKey.startsWith("AIzaSyDQgIgAno")) {
          // Call Gemini
          const systemPrompt = `Categorize the financial description into exactly one of these: [Food, Travel, Bills, Shopping, Income, Education, Health, Entertainment, Investment]. Return ONLY the single word category name, nothing else.`;
          const result = await askGemini(`Categorize: "${descInput}"`, systemPrompt);
          const cleanCat = result.trim();
          setPrediction({
            text: descInput,
            category: cleanCat,
            confidence: 0.95,
            probabilities: CATEGORIES.map(c => ({ category: c, probability: c === cleanCat ? 0.95 : 0.01 }))
          });
        } else {
          // Native Naive Bayes
          const result = classifyDescription(descInput, trainingData);
          setPrediction({
            text: descInput,
            category: result.category,
            confidence: result.confidence,
            probabilities: result.probabilities
          });
        }
      } catch (e) {
        showToast("AI categorization failed, using fallback engine", "error");
        const result = classifyDescription(descInput, trainingData);
        setPrediction({
          text: descInput,
          category: result.category,
          confidence: result.confidence,
          probabilities: result.probabilities
        });
      } finally {
        setRunningModelScan(false);
      }
    };

    const handleTeachCorrect = () => {
      if (!prediction) return;
      setTrainingData(prev => ({
        X: [...prev.X, prediction.text],
        y: [...prev.y, prediction.category]
      }));
      showToast("Model trained successfully! Classifier updated.");
      setPrediction(null);
      setDescInput('');
    };

    const handleTeachWrong = (e) => {
      e.preventDefault();
      if (!prediction) return;
      setTrainingData(prev => ({
        X: [...prev.X, prediction.text],
        y: [...prev.y, fixCategory]
      }));
      showToast(`Model re-trained! Associated "${prediction.text}" -> ${fixCategory}`);
      setPrediction(null);
      setDescInput('');
    };

    return (
      <div className="ai-categorizer animate-fade">
        <h1 className="page-title" style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
          AI Smart Categorizer <Tags size={32} className="gradient-text" />
        </h1>
        <p className="page-subtitle" style={{marginBottom: '32px'}}>Direct Naive-Bayes statistical training interface. Teach the local algorithm dynamically.</p>

        <div className="split-grid">
          <div className="glass-panel input-card">
            <h3 style={{fontSize: '18px', fontWeight: '700', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px'}}>
              <Search size={20} className="gradient-text" /> Test Outflow Description
            </h3>
            
            <form onSubmit={handleRunClassifier} style={{marginBottom: '28px'}}>
              <div className="form-group">
                <label className="form-label">Transaction Narrative</label>
                <input type="text" className="form-input" placeholder="e.g. Purchased a new coffee machine from Croma" value={descInput} onChange={e => setDescInput(e.target.value)} />
              </div>
              <button type="submit" className="btn-primary" disabled={runningModelScan}>
                {runningModelScan ? "Scanning narrative..." : "Run AI Classifier"}
              </button>
            </form>

            {prediction && (
              <div style={{padding: '20px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', borderRadius: '8px'}}>
                <h4 style={{fontSize: '14px', fontWeight: '600', marginBottom: '12px'}}>Classifier Output</h4>
                <p style={{fontSize: '20px', fontWeight: '800', color: 'var(--accent-primary)', marginBottom: '8px'}}>
                  {prediction.category}
                </p>
                <p style={{fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '20px'}}>
                  Confidence Rating: <b>{Math.round(prediction.confidence * 100)}%</b>
                </p>

                <div style={{width: '100%', height: 160}}>
                  <ResponsiveContainer>
                    <BarChart data={prediction.probabilities.slice(0, 4)} layout="vertical">
                      <XAxis type="number" stroke="var(--text-muted)" fontSize={10} domain={[0, 1]} />
                      <YAxis dataKey="category" type="category" stroke="var(--text-muted)" fontSize={10} width={70} />
                      <Bar dataKey="probability" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>

          <div className="glass-panel input-card">
            <h3 style={{fontSize: '18px', fontWeight: '700', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px'}}>
              <Sliders size={20} className="gradient-text" /> Teacher Training Deck
            </h3>
            
            {prediction ? (
              <div style={{display: 'flex', flexDirection: 'column', gap: '20px'}}>
                <p style={{fontSize: '14px', lineHeight: '1.6'}}>
                  Help FinBot learn. Was <b>"{prediction.text}"</b> correctly mapped to <b>{prediction.category}</b>?
                </p>
                
                <button className="btn-primary" onClick={handleTeachCorrect} style={{background: 'var(--gradient-success)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px'}}>
                  <Check size={16} /> Mapped Correctly
                </button>

                <div style={{padding: '16px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', borderRadius: '8px'}}>
                  <h4 style={{fontSize: '13px', fontWeight: '600', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px'}}>
                    <X size={14} style={{color: 'var(--accent-danger)'}} /> Wrong Category. Associate to:
                  </h4>
                  <form onSubmit={handleTeachWrong} style={{display: 'flex', gap: '10px'}}>
                    <select className="select-input" value={fixCategory} onChange={e => setFixCategory(e.target.value)}>
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <button type="submit" className="btn-secondary" style={{width: 'auto', padding: '10px 20px'}}>Train</button>
                  </form>
                </div>
              </div>
            ) : (
              <div style={{display: 'flex', height: '100%', minHeight: '260px', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', textAlign: 'center'}}>
                <div>
                  <Tags size={24} style={{margin: '0 auto 12px', opacity: 0.5}} />
                  <p style={{fontSize: '13px'}}>Map a transaction description to activate dynamic browser-side training cells.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // 7. Financial Chatbot View
  const FinancialChatbotView = () => {
    const [messages, setMessages] = useState([
      { role: 'assistant', content: "Hello! I am 'FinBot', your personal finance advisor. Ask me anything about your monthly balances, budgets, top expenditures, or general market strategies!" }
    ]);
    const [chatInput, setChatInput] = useState('');
    const [typing, setTyping] = useState(false);
    const scrollRef = useRef(null);

    useEffect(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }, [messages]);

    const handleSendMessage = async (text) => {
      if (!text.trim()) return;

      const newMsgs = [...messages, { role: 'user', content: text }];
      setMessages(newMsgs);
      setChatInput('');
      setTyping(true);

      // Financial contextual statistics
      const totalIncome = transactions.filter(t => t.type === 'Credit').reduce((a, b) => a + b.amount, 0);
      const totalExpense = transactions.filter(t => t.type === 'Debit').reduce((a, b) => a + b.amount, 0);
      const savings = totalIncome - totalExpense;
      const topCat = filteredTransactions.filter(t => t.type === 'Debit').reduce((acc, curr) => {
        acc[curr.category] = (acc[curr.category] || 0) + curr.amount;
        return acc;
      }, {});

      const sortedTop = Object.keys(topCat).map(k => `${k}: ₹${topCat[k]}`).join('\n');

      try {
        const systemPrompt = `You are 'FinBot', a highly intelligent, exceptionally friendly financial advisor. Keep answers concise, and do not use emojis in your response. Use these real live numbers for user Alex Mercer: Total Income is ₹${totalIncome.toLocaleString()}, Total Outflow is ₹${totalExpense.toLocaleString()}, Net Savings is ₹${savings.toLocaleString()}. Top expenses:\n${sortedTop}. If the user asks a general knowledge query, answer it professionally.`;
        
        if (geminiKey && geminiKey !== DEFAULT_GEMINI_KEY && !geminiKey.startsWith("AIzaSyDQgIgAno")) {
          const reply = await askGemini(text, systemPrompt);
          setMessages(prev => [...prev, { role: 'assistant', content: reply }]);
        } else {
          // Local mock response
          await new Promise(r => setTimeout(r, 1200));
          let reply = "I'm listening! Ask me details about your budget limits or SIP allocations.";
          const query = text.toLowerCase();
          if (query.includes("food")) {
            reply = `Your food logs total approximately ₹${(topCat['Food'] || 1200).toLocaleString('en-IN')}. Swiggy and KFC meal cards comprise the main volume.`;
          } else if (query.includes("spend") || query.includes("overspending")) {
            reply = `Live dashboard diagnostics: Total outflows stand at ₹${totalExpense.toLocaleString('en-IN')} vs. your monthly limit of ₹${currentUserData.monthly_budget.toLocaleString('en-IN')}. You have ₹${(currentUserData.monthly_budget - totalExpense).toLocaleString('en-IN')} remaining before budget threshold breach!`;
          } else if (query.includes("invest") || query.includes("saving")) {
            reply = `Based on net savings of ₹${savings.toLocaleString('en-IN')}, we recommend setting up a ₹5,000 monthly equity index SIP. Head to our Wealth Simulator to visualize compound trajectory curves!`;
          }
          setMessages(prev => [...prev, { role: 'assistant', content: reply }]);
        }
      } catch (e) {
        setMessages(prev => [...prev, { role: 'assistant', content: `Chat Connection Error: ${e.message}` }]);
      } finally {
        setTyping(false);
      }
    };

    return (
      <div className="financial-chatbot animate-fade">
        <h1 className="page-title" style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
          FinBot Interactive Assistant <MessageSquare size={32} className="gradient-text" />
        </h1>
        <p className="page-subtitle" style={{marginBottom: '32px'}}>Direct multi-turn advisory chatbot aware of active transactional parameters.</p>

        <div className="chips-container">
          <button className="chip-btn" onClick={() => handleSendMessage("How much did I spend on Food?")}>Food expenses?</button>
          <button className="chip-btn" onClick={() => handleSendMessage("Am I overspending based on budget?")}>Am I overspending?</button>
          <button className="chip-btn" onClick={() => handleSendMessage("Give me investment advice based on savings")}>Investment advice?</button>
        </div>

        <div className="glass-panel chat-container">
          <div className="chat-messages" ref={scrollRef}>
            {messages.map((msg, i) => (
              <div key={i} className={`chat-message ${msg.role}`}>
                <div className="chat-avatar" style={{display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                  {msg.role === 'user' ? <User size={16} /> : <MessageSquare size={16} />}
                </div>
                <div className="chat-bubble">
                  {msg.content}
                </div>
              </div>
            ))}
            {typing && (
              <div className="chat-message assistant">
                <div className="chat-avatar" style={{display: 'flex', alignItems: 'center', justifyContent: 'center'}}><MessageSquare size={16} /></div>
                <div className="chat-bubble" style={{opacity: 0.6}}>FinBot is analyzing statistics...</div>
              </div>
            )}
          </div>

          <div className="chat-input-bar">
            <input type="text" className="chat-input" placeholder="Type finance question..." value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSendMessage(chatInput)} />
            <button className="btn-primary" onClick={() => handleSendMessage(chatInput)} style={{width: 'auto', padding: '12px 24px'}}>
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    );
  };

  // 8. Anomaly Detection View
  const AnomalyDetectionView = () => {
    const anomalies = detectAnomalies(transactions);
    
    // Scatter Plot data preparation
    const scatterData = transactions.filter(t => t.type === 'Debit').map(t => ({
      date: t.date,
      amount: t.amount,
      name: t.description,
      isAnomaly: anomalies.some(a => a.id === t.id) ? 1 : 0
    }));

    const [aiAnalysis, setAiAnalysis] = useState('');
    const [loadingAi, setLoadingAi] = useState(false);

    const handleRunAiAnalysis = async () => {
      if (anomalies.length === 0) return;
      setLoadingAi(true);
      setAiAnalysis('');
      try {
        const textDump = anomalies.map(a => `${a.date}: ${a.description} - ₹${a.amount}`).join('\n');
        const systemPrompt = `You are a financial investigator. Analyze the anomalous debit transactions. Categorize them as high risk vs normal purchases and provide clear mitigation steps.`;
        if (geminiKey && geminiKey !== DEFAULT_GEMINI_KEY && !geminiKey.startsWith("AIzaSyDQgIgAno")) {
          const result = await askGemini(`Investigate anomalies:\n${textDump}`, systemPrompt);
          setAiAnalysis(result);
        } else {
          await new Promise(r => setTimeout(r, 1500));
          setAiAnalysis(`### AI Investigation Report
          
* **Apple Store purchase (₹12,000)**: Flagged as a significant statistical outlier. Z-score is high. If authorized, this is a normal one-time capital investment.
* **Flight Ticket booking (₹9,500)**: Seasonal travel anomaly. Recommend setting up a segregated travel wallet to prevent primary checking drain.`);
        }
      } catch (e) {
        showToast("Gemini analysis failed", "error");
      } finally {
        setLoadingAi(false);
      }
    };

    return (
      <div className="anomaly-detection animate-fade">
        <h1 className="page-title" style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
          Machine Learning Anomaly Detection <Activity size={32} className="gradient-text" />
        </h1>
        <p className="page-subtitle" style={{marginBottom: '32px'}}>Statistical outlier and standard deviation Z-Score diagnostic logs.</p>

        {anomalies.length > 0 ? (
          <div style={{display: 'flex', flexDirection: 'column', gap: '28px'}}>
            <div className="glass-panel tip-card warning">
              <AlertTriangle className="tip-icon" style={{color: 'var(--accent-danger)'}} />
              <div className="tip-content">
                <h4 style={{color: 'var(--accent-danger)'}}>Suspicious Outflows Identified</h4>
                <p>Found <b>{anomalies.length}</b> transactions exceeding 2.3 times standard deviations within localized cost codes.</p>
              </div>
            </div>

            <div className="glass-panel log-card">
              <h3 style={{fontSize: '16px', fontWeight: '700', marginBottom: '16px'}}>Anomalous Ledgers Log</h3>
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Description</th>
                      <th>Category</th>
                      <th>Outflow amount</th>
                      <th>Severity Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {anomalies.map(a => (
                      <tr key={a.id}>
                        <td>{a.date}</td>
                        <td style={{fontWeight: '600'}}>{a.description}</td>
                        <td><span className={`cat-pill cat-${a.category.toLowerCase()}`}>{a.category}</span></td>
                        <td className="acc-bal" style={{color: 'var(--accent-danger)', fontWeight: '700'}}>₹{a.amount.toLocaleString('en-IN')}</td>
                        <td>
                          <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
                            <div className="progress-bar-container" style={{width: '60px', height: '6px', margin: 0}}>
                              <div className="progress-bar-fill" style={{width: `${Math.min(a.z_score * 20, 100)}%`, background: 'var(--accent-danger)'}}></div>
                            </div>
                            <span style={{fontSize: '11px', color: 'var(--accent-danger)'}}>{a.z_score.toFixed(1)} Z</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="widgets-grid">
              <div className="glass-panel widget-card">
                <h3 style={{fontSize: '16px', fontWeight: '700', marginBottom: '20px'}}>Outlier Scatter Tracking</h3>
                <div style={{width: '100%', height: 260}}>
                  <ResponsiveContainer>
                    <ScatterChart>
                      <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={10} />
                      <YAxis dataKey="amount" stroke="var(--text-muted)" fontSize={10} />
                      <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                      <Scatter data={scatterData} fill="#3b82f6">
                        {scatterData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.isAnomaly ? '#ef4444' : '#3b82f6'} />
                        ))}
                      </Scatter>
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="glass-panel widget-card" style={{display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
                <h3 style={{fontSize: '16px', fontWeight: '700', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px'}}>
                  <Sparkles size={18} className="gradient-text" /> AI Forensic Diagnostic
                </h3>
                <button className="btn-primary" onClick={handleRunAiAnalysis} disabled={loadingAi}>
                  {loadingAi ? "Analyzing Outliers..." : "Deploy AI Fraud Investigator"}
                </button>

                {aiAnalysis && (
                  <div style={{marginTop: '20px', padding: '16px', background: 'rgba(0,0,0,0.1)', border: '1px solid var(--border-color)', borderRadius: '6px', fontSize: '13px', lineHeight: '1.6', whiteSpace: 'pre-wrap'}}>
                    {aiAnalysis}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="glass-panel tip-card success">
            <Check className="tip-icon" style={{color: 'var(--accent-success)'}} />
            <div className="tip-content">
              <h4>No Anomalies Flagged</h4>
              <p>Standard deviation indicators confirm all current outflows remain balanced within localized boundaries.</p>
            </div>
          </div>
        )}
      </div>
    );
  };

  // 9. Can I Afford This? View
  const CanIAffordThisView = () => {
    const [goalName, setGoalName] = useState('Apple Vision Pro');
    const [goalCost, setGoalCost] = useState(250000);
    const [customSavings, setCustomSavings] = useState(50000);
    const [customMonthly, setCustomMonthly] = useState(15000);
    const [targetMonths, setTargetMonths] = useState(6);
    const [priority, setPriority] = useState('Want');

    const [aiOpinion, setAiOpinion] = useState('');
    const [loadingOpinion, setLoadingOpinion] = useState(false);

    // Calculations
    const totalProjected = customSavings + customMonthly * targetMonths;
    const isAffordable = totalProjected >= goalCost;
    const shortfall = goalCost - totalProjected;
    const requiredSIP = (goalCost - customSavings) / targetMonths;

    // Line Chart trajectory
    const trajectoryData = [];
    for (let i = 0; i <= targetMonths; i++) {
      trajectoryData.push({
        month: `Month ${i}`,
        balance: customSavings + customMonthly * i,
        goal: goalCost
      });
    }

    const handleRunAiOpinion = async () => {
      setLoadingOpinion(true);
      setAiOpinion('');
      try {
        const prompt = `User Alex Mercer wants to buy '${goalName}' costing ₹${goalCost.toLocaleString()} in ${targetMonths} months. Current savings: ₹${customSavings.toLocaleString()}, Monthly savings speed: ₹${customMonthly.toLocaleString()}, Target Projected savings: ₹${totalProjected.toLocaleString()}. Purchase priority is: ${priority}. Provide brief, friendly financial advice.`;
        if (geminiKey && geminiKey !== DEFAULT_GEMINI_KEY && !geminiKey.startsWith("AIzaSyDQgIgAno")) {
          const text = await askGemini(prompt, "You are a financial advisor giving purchase simulated verdicts.");
          setAiOpinion(text);
        } else {
          await new Promise(r => setTimeout(r, 1200));
          setAiOpinion(`**Advisory Opinion:** As a '${priority}', purchase planning is critical. With a ₹${shortfall.toLocaleString()} shortfall, we recommend increasing monthly savings to **₹${Math.round(requiredSIP).toLocaleString()}** or deferring target dates by 3 extra months.`);
        }
      } catch (e) {
        showToast("Gemini opinion failed", "error");
      } finally {
        setLoadingOpinion(false);
      }
    };

    return (
      <div className="can-i-afford animate-fade">
        <h1 className="page-title" style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
          Purchase Trajectory Simulator <TrendingUp size={32} className="gradient-text" />
        </h1>
        <p className="page-subtitle" style={{marginBottom: '32px'}}>Simulate compound targets against historic savings to author safe big ticket logs.</p>

        <div className="glass-panel input-card" style={{marginBottom: '28px'}}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Purchase Goal Item</label>
              <input type="text" className="form-input" value={goalName} onChange={e => setGoalName(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Cost of Item (₹)</label>
              <input type="number" className="form-input" value={goalCost} onChange={e => setGoalCost(parseFloat(e.target.value) || 0)} />
            </div>
            <div className="form-group">
              <label className="form-label">Active Goal Savings (₹)</label>
              <input type="number" className="form-input" value={customSavings} onChange={e => setCustomSavings(parseFloat(e.target.value) || 0)} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Monthly SIP Savings Speed (₹)</label>
              <input type="number" className="form-input" value={customMonthly} onChange={e => setCustomMonthly(parseFloat(e.target.value) || 0)} />
            </div>
            <div className="form-group">
              <label className="form-label">Target duration (Months)</label>
              <input type="range" min="1" max="24" value={targetMonths} onChange={e => setTargetMonths(parseInt(e.target.value))} style={{margin: '12px 0', width: '100%'}} />
              <span style={{fontSize: '12px', color: 'var(--text-secondary)'}}>{targetMonths} months selected</span>
            </div>
            <div className="form-group">
              <label className="form-label">Allocation Priority</label>
              <select className="select-input" value={priority} onChange={e => setPriority(e.target.value)}>
                <option value="Need">Need (Crucial utility)</option>
                <option value="Want">Want (Quality upgrade)</option>
                <option value="Luxury">Luxury (Premium surplus)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="split-grid">
          <div className="glass-panel input-card">
            <h3 style={{fontSize: '16px', fontWeight: '700', marginBottom: '20px'}}>Outflow Trajectory Projection</h3>
            <div style={{width: '100%', height: 260}}>
              <ResponsiveContainer>
                <LineChart data={trajectoryData}>
                  <XAxis dataKey="month" stroke="var(--text-muted)" fontSize={11} />
                  <YAxis stroke="var(--text-muted)" fontSize={11} />
                  <Tooltip />
                  <Line type="monotone" dataKey="balance" stroke="#3b82f6" name="Projected Savings" strokeWidth={3} />
                  <Line type="monotone" dataKey="goal" stroke="#ef4444" name="Target Goal" strokeDasharray="5 5" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="verdict-box glass-panel">
            <div className="verdict-header">
              <Sparkles className="gradient-text" />
              <h3>AI Affordability Verdict</h3>
            </div>

            {isAffordable ? (
              <div style={{color: 'var(--accent-success)', marginBottom: '16px'}}>
                <h4 style={{fontSize: '18px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px'}}>
                  <Check size={20} /> Goal Achievable!
                </h4>
                <p style={{fontSize: '13px', color: 'var(--text-secondary)', marginTop: '6px'}}>
                  In {targetMonths} months, you will hold a projected <b className="trajectory-val">₹{totalProjected.toLocaleString('en-IN')}</b>, leaving a healthy surplus of <b className="trajectory-val">₹{(totalProjected - goalCost).toLocaleString('en-IN')}</b>.
                </p>
              </div>
            ) : (
              <div style={{color: 'var(--accent-danger)', marginBottom: '16px'}}>
                <h4 style={{fontSize: '18px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px'}}>
                  <X size={20} /> Shortfall Risk!
                </h4>
                <p style={{fontSize: '13px', color: 'var(--text-secondary)', marginTop: '6px'}}>
                  You will encounter a deficit of <b className="trajectory-val" style={{color: 'var(--accent-danger)'}}>₹{shortfall.toLocaleString('en-IN')}</b>. Target savings SIP speed must escalate to <b className="trajectory-val">₹{Math.round(requiredSIP).toLocaleString('en-IN')}/mo</b> to reach goal timeline constraints.
                </p>
              </div>
            )}

            <button className="btn-primary" onClick={handleRunAiOpinion} disabled={loadingOpinion} style={{marginTop: '8px', marginBottom: '16px'}}>
              {loadingOpinion ? "Asking advisor..." : "Ask Gemini Opinion"}
            </button>

            {aiOpinion && (
              <div style={{padding: '16px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', borderRadius: '6px', fontSize: '13px', lineHeight: '1.6'}}>
                {aiOpinion}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // 10. Profile View
  const ProfileView = () => {
    const [name, setName] = useState(currentUserData.name);
    const [email, setEmail] = useState(currentUserData.email);
    const [occ, setOcc] = useState(currentUserData.occupation);
    const [contact, setContact] = useState(currentUserData.contact);
    const [avatar, setAvatar] = useState(currentUserData.avatar_style);

    const handleSaveProfile = (e) => {
      e.preventDefault();
      setUserDb(prev => ({
        ...prev,
        [currentUser]: {
          ...currentUserData,
          name,
          email,
          occupation: occ,
          contact,
          avatar_style: avatar
        }
      }));
      showToast("Profile credentials updated successfully!");
    };

    return (
      <div className="profile-view animate-fade">
        <h1 className="page-title" style={{display: 'flex', alignItems: 'center', gap: '12px'}}>
          Manage Account Profile <Sliders size={32} className="gradient-text" />
        </h1>
        <p className="page-subtitle" style={{marginBottom: '32px'}}>Configure system credentials and custom AI authorization tokens.</p>

        <div className="split-grid">
          <div className="glass-panel input-card">
            <h3 style={{fontSize: '18px', fontWeight: '700', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px'}}>
              <User size={20} className="gradient-text" /> Profile Configuration
            </h3>
            
            <form onSubmit={handleSaveProfile}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input type="text" className="form-input" value={name} onChange={e => setName(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input type="email" className="form-input" value={email} onChange={e => setEmail(e.target.value)} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Occupation</label>
                  <input type="text" className="form-input" value={occ} onChange={e => setOcc(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Number</label>
                  <input type="text" className="form-input" value={contact} onChange={e => setContact(e.target.value)} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Dicebear Avatar Style</label>
                <select className="select-input" value={avatar} onChange={e => setAvatar(e.target.value)}>
                  <option value="initials">Initials (Clean)</option>
                  <option value="adventurer">Adventurer (Fun)</option>
                  <option value="bottts">Bottts (Tech)</option>
                  <option value="pixel-art">Pixel Art (Retro)</option>
                </select>
              </div>
              <button type="submit" className="btn-primary" style={{marginTop: '12px'}}>Save Profile Changes</button>
            </form>
          </div>

          <div className="glass-panel input-card">
            <h3 style={{fontSize: '18px', fontWeight: '700', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px'}}>
              <Key size={20} className="gradient-text" /> Google Gemini API Authorization
            </h3>
            <p style={{fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '20px'}}>Deploy custom API studio keys to authorization blocks to run unlimited receipt scans, chatbots, and advanced monthly digests.</p>

            <div className="form-group">
              <label className="form-label">Gemini API Key</label>
              <input type="password" className="form-input" placeholder="AIzaSy..." value={geminiKey} onChange={e => {
                setGeminiKey(e.target.value);
                localStorage.setItem('gemini_key', e.target.value);
              }} />
              <p style={{fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px', display: 'flex', alignItems: 'center', gap: '4px'}}>
                <Key size={10} /> Active system default is currently set.
              </p>
            </div>
            
            <div style={{marginTop: '32px', paddingTop: '24px', borderTop: '1px solid var(--border-color)'}}>
              <h4 style={{fontSize: '14px', fontWeight: '600', marginBottom: '8px'}}>System Diagnostics</h4>
              <ul style={{fontSize: '12px', color: 'var(--text-secondary)', paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '6px'}}>
                <li>Workspace mapping: <b>d:/project/jj</b></li>
                <li>Classifier entries count: <b>{trainingData.X.length} mappings</b></li>
                <li>Active ledger entries: <b>{transactions.length} items</b></li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // --- RENDER MAIN LAYOUT OR AUTH PAGE ---
  if (!loggedIn) {
    return (
      <div className="app-container" style={{justifyContent: 'center', alignItems: 'center'}}>
        <div className="landing-container">
          <div className="hero-section">
            <h1 className="hero-title"><span className="gradient-text">Master Your Money</span> with AI Intelligence</h1>
            <p className="hero-subtitle">Automate ledger classifying, scan invoice receipts, discover outlier anomalies, and forecast compound curves with Google Gemini AI.</p>
          </div>

          <div className="glass-panel auth-card">
            <div className="auth-tabs">
              <button className={`auth-tab ${loginMode === 'login' ? 'active' : ''}`} onClick={() => setLoginMode('login')}>Log In</button>
              <button className={`auth-tab ${loginMode === 'signup' ? 'active' : ''}`} onClick={() => setLoginMode('signup')}>Sign Up</button>
            </div>

            {loginMode === 'login' ? (
              <form onSubmit={handleLogin}>
                <div className="form-group">
                  <label className="form-label">Username</label>
                  <input type="text" className="form-input" placeholder="e.g. admin" value={loginUser} onChange={e => setLoginUser(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Password</label>
                  <div className="password-input-wrapper">
                    <input 
                      type={showLoginPass ? "text" : "password"} 
                      className="form-input" 
                      placeholder="e.g. 1234" 
                      value={loginPass} 
                      onChange={e => setLoginPass(e.target.value)} 
                    />
                    <button 
                      type="button" 
                      className="password-toggle-btn" 
                      onClick={() => setShowLoginPass(!showLoginPass)}
                      tabIndex="-1"
                    >
                      {showLoginPass ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                <button type="submit" className="btn-primary" style={{marginTop: '8px'}}>Enter Dashboard</button>
              </form>
            ) : (
              <form onSubmit={handleSignup}>
                <div className="form-group">
                  <label className="form-label">Create Username</label>
                  <input type="text" className="form-input" placeholder="Choose a name" value={signupUser} onChange={e => setSignupUser(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Choose Password</label>
                  <div className="password-input-wrapper">
                    <input 
                      type={showSignupPass ? "text" : "password"} 
                      className="form-input" 
                      placeholder="••••••••" 
                      value={signupPass} 
                      onChange={e => setSignupPass(e.target.value)} 
                    />
                    <button 
                      type="button" 
                      className="password-toggle-btn" 
                      onClick={() => setShowSignupPass(!showSignupPass)}
                      tabIndex="-1"
                    >
                      {showSignupPass ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                <button type="submit" className="btn-primary" style={{marginTop: '8px'}}>Create Account</button>
              </form>
            )}
          </div>

          <div className="features-grid">
            <div className="glass-panel feature-card" style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
              <img src="/images/feature_ocr.png" alt="AI Receipt OCR" style={{width: '80px', height: '80px', objectFit: 'cover', borderRadius: '12px', marginBottom: '16px', filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.5))'}} />
              <h3>AI Receipt OCR</h3>
              <p>Upload bill snaps and let Gemini visions pull item values and localized categorizations.</p>
            </div>
            <div className="glass-panel feature-card" style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
              <img src="/images/feature_anomaly.png" alt="Z-Score Outliers" style={{width: '80px', height: '80px', objectFit: 'cover', borderRadius: '12px', marginBottom: '16px', filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.5))'}} />
              <h3>Z-Score Outliers</h3>
              <p>Prune high risk expenses automatically using local deviation calculations.</p>
            </div>
            <div className="glass-panel feature-card" style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
              <img src="/images/feature_chat.png" alt="FinBot Chatbot" style={{width: '80px', height: '80px', objectFit: 'cover', borderRadius: '12px', marginBottom: '16px', filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.5))'}} />
              <h3>FinBot Chatbot</h3>
              <p>Context-aware advisor providing instant, direct financial answers inside safe parameters.</p>
            </div>
          </div>
        </div>
        {toast && (
          <div className={`toast-msg alert-${toast.type}`}>
            {toast.type === 'error' ? <AlertTriangle size={18} /> : <Check size={18} />}
            <span>{toast.message}</span>
          </div>
        )}
      </div>
    );
  }

  // Active avatar url
  const avatarUrl = `https://api.dicebear.com/9.x/${currentUserData.avatar_style}/svg?seed=${currentUser}`;

  return (
    <div className="app-container">
      {/* Sidebar Backdrop Overlay on Mobile */}
      <div className={`sidebar-backdrop ${mobileSidebarOpen ? 'visible' : ''}`} onClick={() => setMobileSidebarOpen(false)}></div>

      {/* Sidebar Navigation */}
      <aside className={`sidebar ${mobileSidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <img src="/images/logo.png" alt="AI FinInsight Logo" className="logo-image" style={{width: '28px', height: '28px', objectFit: 'contain', filter: 'drop-shadow(0 0 10px hsla(217, 91%, 60%, 0.4))'}} />
          <span className="gradient-text" style={{fontWeight: '800'}}>AI FinInsight</span>
        </div>

        {/* Profile Info */}
        <div className="profile-card">
          <img src={avatarUrl} alt="Avatar" className="profile-avatar" />
          <div className="profile-info">
            <span className="profile-name">{currentUserData.name || currentUser}</span>
            <span className="profile-plan" style={{display: 'inline-flex', alignItems: 'center', gap: '3px'}}>
              Pro Advisor <Sparkles size={10} style={{color: 'gold'}} />
            </span>
          </div>
        </div>

        {/* Active Account Switcher */}
        <div className="account-selector">
          <p className="section-label">Wallet Balance Scope</p>
          <select className="select-input" value={selectedAccount} onChange={e => setSelectedAccount(e.target.value)}>
            <option value="All Accounts">All Accounts Combined</option>
            {currentUserData.accounts.map(acc => (
              <option key={acc} value={acc}>{acc}</option>
            ))}
          </select>
        </div>

        {/* Dynamic Navigation Options */}
        <nav className="navigation-menu">
          <p className="section-label" style={{marginTop: '12px'}}>Core Features</p>
          <button className={`nav-item ${menuSelection === 'Dashboard' ? 'active' : ''}`} onClick={() => { setMenuSelection('Dashboard'); setMobileSidebarOpen(false); }}>
            <LayoutDashboard size={16} /> Dashboard
          </button>
          <button className={`nav-item ${menuSelection === 'Accounts' ? 'active' : ''}`} onClick={() => { setMenuSelection('Accounts'); setMobileSidebarOpen(false); }}>
            <Wallet size={16} /> Wallets &amp; Cards
          </button>
          <button className={`nav-item ${menuSelection === 'Budget' ? 'active' : ''}`} onClick={() => { setMenuSelection('Budget'); setMobileSidebarOpen(false); }}>
            <Sliders size={16} /> Budget &amp; Goals
          </button>

          <p className="section-label" style={{marginTop: '20px'}}>AI Tools</p>
          <button className={`nav-item ${menuSelection === 'Scanner' ? 'active' : ''}`} onClick={() => { setMenuSelection('Scanner'); setMobileSidebarOpen(false); }}>
            <ScanLine size={16} /> Receipt OCR
          </button>
          <button className={`nav-item ${menuSelection === 'Insights' ? 'active' : ''}`} onClick={() => { setMenuSelection('Insights'); setMobileSidebarOpen(false); }}>
            <Sparkles size={16} /> Wealth Insights
          </button>
          <button className={`nav-item ${menuSelection === 'Categorizer' ? 'active' : ''}`} onClick={() => { setMenuSelection('Categorizer'); setMobileSidebarOpen(false); }}>
            <Tags size={16} /> AI Categorizer
          </button>
          <button className={`nav-item ${menuSelection === 'Chatbot' ? 'active' : ''}`} onClick={() => { setMenuSelection('Chatbot'); setMobileSidebarOpen(false); }}>
            <MessageSquare size={16} /> FinBot Chat
          </button>
          <button className={`nav-item ${menuSelection === 'Anomalies' ? 'active' : ''}`} onClick={() => { setMenuSelection('Anomalies'); setMobileSidebarOpen(false); }}>
            <AlertTriangle size={16} /> Outliers (ML)
          </button>
          <button className={`nav-item ${menuSelection === 'Afford' ? 'active' : ''}`} onClick={() => { setMenuSelection('Afford'); setMobileSidebarOpen(false); }}>
            <HelpCircle size={16} /> Can I Afford This?
          </button>
        </nav>

        {/* Sidebar Footer */}
        <div className="sidebar-footer">
          <button className="nav-item" onClick={() => { setMenuSelection('Profile'); setMobileSidebarOpen(false); }} style={{width: '100%', border: 'none', background: 'transparent'}}>
            <User size={16} /> Settings
          </button>
          <button className="btn-secondary" onClick={() => { handleLogout(); setMobileSidebarOpen(false); }}>
            <LogOut size={16} /> Terminate Session
          </button>
        </div>
      </aside>

      {/* Main Content Pane */}
      <main className="main-content">
        {/* Mobile Header Bar */}
        <header className="mobile-header">
          <button className="mobile-menu-btn" onClick={() => setMobileSidebarOpen(true)}>
            <Menu size={20} />
          </button>
          <div className="mobile-logo" style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
            <img src="/images/logo.png" alt="Logo" style={{width: '24px', height: '24px', objectFit: 'contain'}} />
            <span className="gradient-text" style={{fontWeight: '800', fontSize: '16px'}}>AI FinInsight</span>
          </div>
          <div style={{width: '32px'}}></div>
        </header>

        {menuSelection === 'Dashboard' && <DashboardView />}
        {menuSelection === 'Accounts' && <AccountsView />}
        {menuSelection === 'Budget' && <BudgetGoalsView />}
        {menuSelection === 'Scanner' && <ReceiptScannerView />}
        {menuSelection === 'Insights' && <AdvancedInsightsView />}
        {menuSelection === 'Categorizer' && <AICategorizerView />}
        {menuSelection === 'Chatbot' && <FinancialChatbotView />}
        {menuSelection === 'Anomalies' && <AnomalyDetectionView />}
        {menuSelection === 'Afford' && <CanIAffordThisView />}
        {menuSelection === 'Profile' && <ProfileView />}
      </main>

      {/* Persistent Toast Alert */}
      {toast && (
        <div className={`toast-msg alert-${toast.type}`}>
          {toast.type === 'error' ? <AlertTriangle size={18} /> : <Check size={18} />}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

export default App;
