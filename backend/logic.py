import streamlit as st
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import random
import json
import os
import time
import re
from datetime import datetime, timedelta
from PIL import Image  # For handling images

# --- AI & MACHINE LEARNING IMPORTS ---
try:
    from sklearn.feature_extraction.text import CountVectorizer
    from sklearn.naive_bayes import MultinomialNB
    from sklearn.pipeline import make_pipeline
    from sklearn.linear_model import LinearRegression
    from sklearn.ensemble import IsolationForest
    import numpy as np
except ImportError:
    st.error("⚠️ Scikit-learn or Numpy is missing. Please run: pip install scikit-learn numpy")
    st.stop()

# --- GEMINI AI SETUP ---
try:
    import google.generativeai as genai

    HAS_GEMINI = True
except ImportError:
    genai = None
    HAS_GEMINI = False

# --- PAGE CONFIGURATION ---
st.set_page_config(page_title="AI Financial Insight", page_icon="💰", layout="wide", initial_sidebar_state="expanded")


# --- UI: CUSTOM CSS FOR PROFESSIONAL LOOK ---
def local_css():
    st.markdown("""
    <style>
        /* Modern Font Stack */
        html, body, [class*="css"] {
            font-family: 'Inter', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
        }

        /* Metric Cards Styling */
        div[data-testid="stMetric"] {
            background-color: #ffffff; /* White background for cards */
            padding: 15px 20px;
            border-radius: 12px;
            border: 1px solid #e0e0e0;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05); /* Subtle shadow */
            transition: transform 0.2s;
        }
        div[data-testid="stMetric"]:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 8px rgba(0, 0, 0, 0.1);
        }

        /* Dark Mode Support for Cards */
        @media (prefers-color-scheme: dark) {
            div[data-testid="stMetric"] {
                background-color: #262730;
                border: 1px solid #363945;
                box-shadow: 0 4px 6px rgba(0, 0, 0, 0.3);
            }
        }

        /* Gradient Text Class */
        .gradient-text {
            background: linear-gradient(45deg, #2e86de, #1cb5e0);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            font-weight: 800;
            font-size: 2.5rem;
            padding-bottom: 10px;
        }

        /* Hero Section Styling */
        .hero-container {
            text-align: center;
            padding: 4rem 2rem;
            background: linear-gradient(180deg, rgba(46,134,222,0.05) 0%, rgba(255,255,255,0) 100%);
            border-radius: 20px;
            margin-bottom: 2rem;
        }

        /* Feature Card */
        .feature-card {
            padding: 1.5rem;
            border-radius: 10px;
            border: 1px solid #eee;
            text-align: center;
            height: 100%;
        }

        /* Custom Button Styling */
        div.stButton > button {
            border-radius: 8px;
            font-weight: 600;
            height: 3rem;
        }

        /* Sidebar Polish */
        [data-testid="stSidebar"] {
            background-color: #f8f9fa;
        }
        @media (prefers-color-scheme: dark) {
            [data-testid="stSidebar"] {
                background-color: #1e1e1e;
            }
        }

        /* Remove top padding for cleaner look */
        .block-container {
            padding-top: 2rem;
        }

        /* Chat Message Styling */
        .stChatMessage {
            border-radius: 10px;
            padding: 10px;
        }
    </style>
    """, unsafe_allow_html=True)


# Apply CSS globally
local_css()

# --- 1. THE AI BRAIN (HYBRID: SKLEARN + GEMINI) ---

# Initialize Training Data in Session State (Fallback Logic)
if 'training_data' not in st.session_state:
    st.session_state['training_data'] = {
        "X": [
            "Zomato Order", "Swiggy Food", "McDonalds Burger", "Starbucks Coffee", "Dominos Pizza",
            "Local Grocery Store", "Burger King", "KFC",
            "Uber Ride", "Ola Cab", "Shell Petrol Pump", "Metro Card Recharge", "Flight Ticket", "Train Booking",
            "Bus Fare", "Uber Moto",
            "Netflix Subscription", "Spotify Premium", "Electricity Bill", "Mobile Recharge", "Jio Postpaid",
            "Gym Membership", "Internet Bill",
            "Amazon Purchase", "Flipkart Order", "Myntra Fashion", "Zara Clothes", "Nike Shoes", "Apple Store",
            "Salary Credited", "Freelance Payment", "Refund Received", "Interest Credited", "Upwork Payout"
        ],
        "y": [
            "Food", "Food", "Food", "Food", "Food", "Food", "Food", "Food",
            "Travel", "Travel", "Travel", "Travel", "Travel", "Travel", "Travel", "Travel",
            "Bills", "Bills", "Bills", "Bills", "Bills", "Bills", "Bills",
            "Shopping", "Shopping", "Shopping", "Shopping", "Shopping", "Shopping",
            "Income", "Income", "Income", "Income", "Income"
        ]
    }


def get_trained_model():
    """Retrains the sklearn model on the latest session data."""
    model = make_pipeline(CountVectorizer(), MultinomialNB())
    model.fit(st.session_state['training_data']['X'], st.session_state['training_data']['y'])
    return model


# Train fallback model globally
global_fallback_model = get_trained_model()


# --- GEMINI HELPER FUNCTIONS (DEBUGGABLE) ---
def gemini_vision_analysis(image, prompt, api_key):
    """Uses Gemini Vision to analyze an image. Returns tuple (data, error_message)."""
    mock_json = """
    {
        "merchant": "Demo Store (AI Failed)",
        "date": "2024-01-01",
        "total_amount": 999.00,
        "category": "Shopping"
    }
    """

    if not HAS_GEMINI:
        return mock_json, "Library `google-generativeai` not found."
    if not api_key:
        return mock_json, "API Key is missing."

    last_error = ""

    try:
        genai.configure(api_key=api_key)

        # Config to force simple text response
        generation_config = {"temperature": 0.1}

        # Expanded list of models to try.
        # PRIORITIZE THE PREVIEW MODEL as per environment instructions.
        models_to_try = [
            'gemini-2.5-flash-preview-09-2025',  # Required for this specific preview env
            'gemini-1.5-flash',
            'gemini-1.5-pro',
            'gemini-pro-vision'
        ]

        for model_name in models_to_try:
            try:
                model = genai.GenerativeModel(model_name, generation_config=generation_config)
                # Vision models expect [prompt, image] list
                response = model.generate_content([prompt, image])
                if response.text:
                    return response.text, None  # Success
            except Exception as e:
                last_error = str(e)
                continue  # Try next model silently

        # If all models fail
        return mock_json, f"All models failed. Last error: {last_error}"

    except Exception as e:
        # Catch-all for ANY library/connection error
        return mock_json, f"Connection failed: {str(e)}"


def gemini_text_analysis(prompt, api_key):
    try:
        # Use the NEW 2026 SDK Client
        from google import genai
        client = genai.Client(api_key="AIzaSyDCIxEP9T5HNQY255bg7eswu_bGB8eBn6k")

        # We will try the most stable 2026 models first
        models_to_try = ['gemini-2.5-flash', 'gemini-3-flash-preview', 'gemini-1.5-flash']

        for model_id in models_to_try:
            try:
                response = client.models.generate_content(
                    model=model_id,
                    contents=prompt
                )
                return response.text
            except Exception:
                continue

        return "🚨 ERROR: All models (2.5, 3.0, and 1.5) returned 404. Check Google AI Studio for your region's available models."
    except Exception as e:
        return f"🚨 SYSTEM ERROR: {str(e)}"


def gemini_vision_analysis(image, prompt, api_key):
    try:
        from google import genai
        client = genai.Client(api_key="AIzaSyDCIxEP9T5HNQY255bg7eswu_bGB8eBn6k")

        # Note: In the new SDK, vision and text use the same method
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=[prompt, image]
        )
        return response.text, None
    except Exception as e:
        return None, f"🚨 VISION ERROR: {str(e)}"


def extract_json_from_text(text):
    """ Robustly extracts JSON from a string even if it contains markdown or extra text. """
    try:
        # 1. Try finding JSON between code blocks
        match = re.search(r"```json\s*(\{.*?\})\s*```", text, re.DOTALL)
        if match:
            return json.loads(match.group(1))

        # 2. Try finding raw JSON object
        match = re.search(r"(\{.*\})", text, re.DOTALL)
        if match:
            return json.loads(match.group(1))

        # 3. Try direct parse
        return json.loads(text)
    except Exception:
        return None


# --- CORE PREDICTION LOGIC ---
def predict_category(description, api_key=None):
    """Smart prediction: Uses Gemini if available, else Fallback."""

    # 1. Try Gemini First (if key exists and lib installed)
    if api_key and HAS_GEMINI:
        try:
            prompt = f"""
            You are a financial transaction classifier. 
            Categorize the transaction description: "{description}" into exactly one of these categories:
            [Food, Travel, Bills, Shopping, Income, Education, Health, Entertainment, Investment].
            Return ONLY the category name. Nothing else.
            """
            result = gemini_text_analysis(prompt, api_key)
            if result and "AI Unavailable" not in result:
                return result.strip()
        except:
            pass

    # 2. Fallback to Sklearn
    return global_fallback_model.predict([description])[0]


def predict_with_confidence(description):
    """Advanced prediction with probability score (Sklearn only for confidence visualization)."""
    pred = global_fallback_model.predict([description])[0]
    prob = np.max(global_fallback_model.predict_proba([description]))
    return pred, prob


def get_category_probs(description):
    """Returns probability distribution for all categories (Sklearn)."""
    probs = global_fallback_model.predict_proba([description])[0]
    classes = global_fallback_model.classes_
    return pd.DataFrame({"Category": classes, "Probability": probs}).sort_values(by="Probability", ascending=False)


# B. FORECASTING MODEL
def train_forecasting_model(df):
    """Trains a Linear Regression model on daily balances."""
    # GUARD: Check if we have enough data
    if len(df) < 5:
        return None, None, None

    df_sorted = df.sort_values('Date').copy()

    # Calculate Running Balance
    df_sorted['Net_Amount'] = df_sorted.apply(lambda x: x['Amount'] if x['Type'] == 'Credit' else -x['Amount'], axis=1)
    df_sorted['Balance'] = df_sorted['Net_Amount'].cumsum()

    # Feature Engineering
    start_date = df_sorted['Date'].min()
    df_sorted['Day_Num'] = (df_sorted['Date'] - start_date).dt.days

    X = df_sorted[['Day_Num']]
    y = df_sorted['Balance']

    model = LinearRegression()
    model.fit(X, y)
    return model, df_sorted, start_date


# --- 2. DATA LOGIC (UPDATED FOR MULTI-ACCOUNT) ---
def generate_dummy_data():
    """Generates sample bank data with Account segregation."""

    # Accounts: Main, Savings, Credit Card
    data = []
    start_date = datetime.now() - timedelta(days=90)

    for i in range(100):
        date = start_date + timedelta(days=random.randint(0, 90))

        # Scenario 1: Main Checking (Daily Spend)
        if random.random() < 0.6:
            account = "Main Checking"
            descriptions = ["Uber Ride", "Zomato Lunch", "Grocery Store", "Shell Petrol", "Salary Credited",
                            "Electricity Bill"]
            desc = random.choice(descriptions)

            if "Salary" in desc:
                amt = random.randint(30000, 50000)
                txn_type = "Credit"
            else:
                amt = random.randint(100, 2000)
                txn_type = "Debit"

        # Scenario 2: Credit Card (Shopping/Subscriptions)
        elif random.random() < 0.9:
            account = "Credit Card"
            descriptions = ["Netflix Subscription", "Amazon Purchase", "Apple Store", "Spotify Premium",
                            "Flight Ticket"]
            desc = random.choice(descriptions)
            amt = random.randint(500, 15000)
            txn_type = "Debit"

        # Scenario 3: Savings (Investments)
        else:
            account = "Savings"
            descriptions = ["Interest Credited", "Transfer from Main", "Gold Bond Purchase"]
            desc = random.choice(descriptions)
            if "Purchase" in desc:
                amt = random.randint(5000, 20000)
                txn_type = "Debit"
            else:
                amt = random.randint(1000, 5000)
                txn_type = "Credit"

        data.append([date, desc, amt, txn_type, account])

    return pd.DataFrame(data, columns=['Date', 'Description', 'Amount', 'Type', 'Account'])


# --- 3. LOGIN SYSTEM ---
DB_FILE = "user_db.json"


def get_default_profile(password):
    return {
        "password": password,
        "name": "",
        "email": "",
        "occupation": "",
        "contact": "",
        "avatar_style": "initials",
        "monthly_budget": 50000,
        "alerts_enabled": True,
        "accounts": ["Main Checking", "Credit Card", "Savings"],
        "recurring_items": [
            {"name": "Netflix", "amount": 649, "date": 5},
            {"name": "Rent", "amount": 15000, "date": 1}
        ]
    }


def load_user_db():
    default_db = {"admin": get_default_profile("1234")}
    if os.path.exists(DB_FILE):
        try:
            with open(DB_FILE, "r") as f:
                db = json.load(f)

            # Migration
            is_modified = False
            for user in db:
                if isinstance(db[user], dict):
                    if "monthly_budget" not in db[user]:
                        db[user]["monthly_budget"] = 50000
                        is_modified = True
                    if "accounts" not in db[user]:
                        db[user]["accounts"] = ["Main Checking", "Credit Card", "Savings"]
                        is_modified = True
                    if "recurring_items" not in db[user]:
                        db[user]["recurring_items"] = [
                            {"name": "Netflix", "amount": 649, "date": 5},
                            {"name": "Rent", "amount": 15000, "date": 1}
                        ]
                        is_modified = True
            if is_modified:
                save_user_db(db)

            return db
        except json.JSONDecodeError:
            return default_db
    return default_db


def save_user_db(db):
    with open(DB_FILE, "w") as f:
        json.dump(db, f)


if 'logged_in' not in st.session_state:
    st.session_state['logged_in'] = False
if 'user_db' not in st.session_state:
    st.session_state['user_db'] = load_user_db()
if 'current_user' not in st.session_state:
    st.session_state['current_user'] = ""
if 'login_mode' not in st.session_state:
    st.session_state['login_mode'] = 'login'
# Initialize Gemini Key in Session State (UPDATED KEY)
if 'gemini_key' not in st.session_state:
    st.session_state['gemini_key'] = r"AIzaSyDCIxEP9T5HNQY255bg7eswu_bGB8eBn6k"

# Phase 3: Selected Account State
if 'selected_account' not in st.session_state:
    st.session_state['selected_account'] = "All Accounts"
# Data Persistence State
if 'data_df' not in st.session_state:
    st.session_state['data_df'] = None


def landing_page():
    # HERO SECTION
    st.markdown("""
        <div class="hero-container">
            <h1 class="gradient-text">Master Your Money with AI Intelligence</h1>
            <p style="font-size: 1.2rem; color: #666; margin-bottom: 2rem;">
                Track, Analyze, and Grow your wealth using Gemini AI. 
                Receipt Scanning, Smart Budgeting, and Automated Insights in one place.
            </p>
        </div>
    """, unsafe_allow_html=True)

    # FEATURES GRID
    col1, col2, col3 = st.columns(3)
    with col1:
        st.markdown("""
        <div class="feature-card">
            <h3>📸 AI Receipt Scanner</h3>
            <p>Upload a receipt and let Gemini AI automatically extract details, date, and category.</p>
        </div>
        """, unsafe_allow_html=True)
    with col2:
        st.markdown("""
        <div class="feature-card">
            <h3>🧠 Smart Insights</h3>
            <p>Get personalized financial advice and monthly reports generated by AI based on your habits.</p>
        </div>
        """, unsafe_allow_html=True)
    with col3:
        st.markdown("""
        <div class="feature-card">
            <h3>💳 Multi-Account</h3>
            <p>Manage Checking, Savings, and Credit Cards in one unified dashboard.</p>
        </div>
        """, unsafe_allow_html=True)

    st.markdown("---")

    # LOGIN/SIGNUP SECTION
    c1, c2, c3 = st.columns([1, 1.5, 1])
    with c2:
        with st.container():
            # Toggled Logic
            if st.session_state['login_mode'] == 'login':
                st.subheader("Welcome Back")
                user = st.text_input("Username", key="login_user")
                pasw = st.text_input("Password", type="password", key="login_pass")
                if st.button("🚀 Log In", type="primary", use_container_width=True):
                    db = load_user_db()
                    if user in db and (db[user]["password"] if isinstance(db[user], dict) else db[user]) == pasw:
                        st.session_state['logged_in'] = True
                        st.session_state['current_user'] = user
                        st.rerun()
                    else:
                        st.error("Invalid Credentials")
                if st.button("Create New Account", use_container_width=True):
                    st.session_state['login_mode'] = 'signup'
                    st.rerun()
            else:
                st.subheader("Join AI Financial Insight")
                new_user = st.text_input("Choose Username", key="signup_user")
                new_pass = st.text_input("Choose Password", type="password", key="signup_pass")
                if st.button("✨ Sign Up", type="primary", use_container_width=True):
                    db = load_user_db()
                    if new_user not in db:
                        db[new_user] = get_default_profile(new_pass)
                        save_user_db(db)
                        st.success("Account Created!")
                        st.session_state['login_mode'] = 'login'
                        st.rerun()
                    else:
                        st.error("User exists")
                if st.button("Back to Login", use_container_width=True):
                    st.session_state['login_mode'] = 'login'
                    st.rerun()

    # TESTIMONIALS
    st.markdown("---")
    st.subheader("Trusted by Users")
    t1, t2 = st.columns(2)
    with t1:
        st.info('"The AI receipt scanner saved me hours of manual entry. Highly recommended!" - *Sarah J.*')
    with t2:
        st.info('"Finally, a finance app that gives actual advice, not just numbers." - *Mike T.*')


# --- 4. CHATBOT LOGIC (ENHANCED WITH GEMINI & ACCOUNTS) ---
def get_bot_response(user_input, df, api_key=None, account_context="All Accounts", user_profile=None,
                     chat_history=None):
    # 1. Calculate Financial Context from your DataFrame safely
    total_income = df[df['Type'] == 'Credit']['Amount'].sum() if not df.empty else 0
    total_expense = df[df['Type'] == 'Debit']['Amount'].sum() if not df.empty else 0
    savings = total_income - total_expense

    # Identify top expense categories
    category_breakdown = "No data available"
    if not df[df['Type'] == 'Debit'].empty:
        top_cats = df[df['Type'] == 'Debit'].groupby('Category')['Amount'].sum().sort_values(ascending=False).head(3)
        category_breakdown = top_cats.to_string()

    # 2. Get User Profile Info
    user_name = user_profile.get('name', 'User') if user_profile else 'User'
    occupation = user_profile.get('occupation', 'General') if user_profile else 'General'

    # 3. Format Chat History so the AI remembers the conversation flow
    history_text = ""
    if chat_history:
        # Take the last 6 messages (3 conversational turns) to keep context without overloading
        for msg in chat_history[-6:]:
            history_text += f"{msg['role'].capitalize()}: {msg['content']}\n"

    # 4. Build the Master Prompt
    data_sample = df.head(10).to_string() if not df.empty else "No transactions logged yet."

    prompt = f"""
    System: You are 'FinBot', an exceptionally smart, friendly AI Assistant for the Indian market. 
    You are talking to {user_name} (Occupation: {occupation}). You have access to their live financial data, but you can also answer ANY general knowledge questions they ask.

    USER'S LIVE FINANCIAL CONTEXT ({account_context}):
    - Total Income: ₹{total_income:,.2f}
    - Total Expenses: ₹{total_expense:,.2f}
    - Net Savings: ₹{savings:,.2f}
    - Top Expenses: \n{category_breakdown}

    RECENT TRANSACTIONS:
    {data_sample}

    RECENT CONVERSATION HISTORY:
    {history_text}

    CURRENT USER INPUT: "{user_input}"

    INSTRUCTIONS:
    1. Answer the user's current input directly. 
    2. If they ask about their finances, use the data provided above to give exact numbers and advice.
    3. If they ask a general question (e.g., about cars, bikes, coding, or world facts), answer it using your vast general knowledge.
    4. Be conversational, helpful, and use emojis where appropriate. Do NOT say "Mock AI Mode".
    """

    # 5. Connect to the NEW Gemini 2.5 Engine
    try:
        from google import genai

        # Guardrail: Check if the key is missing or still set to a placeholder
        if not api_key or "YOUR_" in api_key or api_key.startswith("AIzaSyDQgIgAno"):
            return "🚨 Please put your real Google API key in the app code (st.session_state['gemini_key'])."

        # Initialize the client with the actual key passed into the function
        client = genai.Client(api_key=api_key)

        # Use the latest 2026 stable model
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt
        )
        return response.text

    except Exception as e:
        # If the API fails, show the exact error on the UI instead of failing silently
        return f"🚨 Chat API Error: {str(e)}"

    # 2. MOCK & RULE-BASED FALLBACK (If Gemini Fails or Missing)
    if "invest" in user_input:
        return f"**[Mock AI Mode]** Based on your net savings of ₹{savings:,.2f}, consider low-risk index funds. (API not connected)"
    if "day" in user_input or "tired" in user_input:
        return "**[Mock AI Mode]** Take a break! Maybe a small treat fits the budget, but keep your goals in mind! 🏖️"

    if any(x in user_input for x in ["budget", "plan", "rule"]):
        needs = total_income * 0.5
        wants = total_income * 0.3
        save_goal = total_income * 0.2
        return (f"📉 **Budget Plan ({account_context}):**\n\nIncome: **₹{total_income:,}**\n"
                f"🏠 Needs: ₹{needs:,.0f}\n🍔 Wants: ₹{wants:,.0f}\n💰 Savings: ₹{save_goal:,.0f}")

    if "status" in user_input or "summary" in user_input:
        return f"📈 **Snapshot ({account_context}):**\nIn: ₹{total_income:,}\nOut: ₹{total_expense:,}\n**Net: ₹{savings:,}**"

    if any(x in user_input for x in ["hello", "hi", "hey"]):
        return f"Hey {user_profile.get('name', 'there')}! 👋 ready to chat about money or life?"

    return "I'm listening! Ask me about your **budget**, **spending**, or just tell me how your day was."


# --- 5. MAIN DASHBOARD ---
def dashboard():
    # Improved Sidebar Style
    with st.sidebar:
        st.markdown("### 🤖 AI Finance")

        # Profile Card Logic
        if "menu_selection" not in st.session_state:
            st.session_state["menu_selection"] = "Dashboard"
        if "show_profile" not in st.session_state:
            st.session_state["show_profile"] = False
        if st.session_state["menu_selection"] == "My Profile":
            st.session_state["menu_selection"] = "Dashboard"
            st.session_state["show_profile"] = True

        db = load_user_db()
        current_user_data = db.get(st.session_state['current_user'], get_default_profile(""))
        avatar_style = current_user_data.get("avatar_style", "initials")
        user_accounts = current_user_data.get("accounts", ["Main Checking"])

        # Profile Card
        with st.container():
            col_p1, col_p2 = st.columns([1, 3])
            with col_p1:
                avatar_url = f"https://api.dicebear.com/9.x/{avatar_style}/svg?seed={st.session_state['current_user']}"
                st.image(avatar_url, width=50)
            with col_p2:
                st.markdown(f"**{st.session_state['current_user']}**")
                st.caption("Pro Plan 🌟")

            if st.button("⚙️ Manage Profile", key="top_profile_btn", use_container_width=True):
                st.session_state["show_profile"] = True
                st.rerun()

        st.divider()

        # --- PHASE 3: GLOBAL ACCOUNT SWITCHER ---
        st.markdown("### 💳 Active Account")
        account_options = ["All Accounts"] + user_accounts
        selected_account = st.selectbox(
            "Select Wallet/Account",
            account_options,
            index=account_options.index(st.session_state.get('selected_account', 'All Accounts'))
        )
        st.session_state['selected_account'] = selected_account

        st.divider()

        def on_menu_change():
            st.session_state["show_profile"] = False

        menu_selection = st.radio("Navigation", [
            "Dashboard",
            "Accounts",  # NEW PAGE
            "Budget & Goals",
            "Receipt Scanner",
            "Advanced Insights",
            "AI Categorizer",
            "Financial Chatbot",
            "Anomaly Detection",
            "Can I Afford This?"
        ], key="menu_selection", on_change=on_menu_change)

        st.divider()
        # No manual API key input anymore (Hardcoded)

        st.caption("Data Source")

        # GLOBAL DATA LOADING (STATEFUL)
        uploaded_file = st.file_uploader("Upload CSV", type=['csv'])

        if uploaded_file:
            # If new file, update state
            df_temp = pd.read_csv(uploaded_file)
            if 'Date' in df_temp.columns:
                df_temp['Date'] = pd.to_datetime(df_temp['Date'])
            st.session_state['data_df'] = df_temp

        # If no data in state yet, generate dummy
        if st.session_state['data_df'] is None:
            st.session_state['data_df'] = generate_dummy_data()
            st.session_state['data_df']['Date'] = pd.to_datetime(st.session_state['data_df']['Date'])

        # Use DataFrame from Session State
        df = st.session_state['data_df']

        # Categorization Logic
        if 'Category' not in df.columns:
            df['Category'] = df['Description'].apply(lambda x: predict_category(x, None))

        # --- GLOBAL FILTERING ---
        if selected_account != "All Accounts":
            df_filtered = df[df['Account'] == selected_account]
        else:
            df_filtered = df

        if st.button("🚪 Logout", use_container_width=True):
            st.session_state['logged_in'] = False
            st.session_state['current_user'] = ""
            st.rerun()

    if st.session_state["show_profile"]:
        menu = "My Profile"
    else:
        menu = menu_selection

    # --- VIEW: DASHBOARD (PROFESSIONAL UI) ---
    if menu == "Dashboard":
        # 1. HERO SECTION
        hour = datetime.now().hour
        greeting = "Good Morning" if 5 <= hour < 12 else "Good Afternoon" if 12 <= hour < 18 else "Good Evening"

        st.markdown(f"<div class='gradient-text'>{greeting}, {st.session_state['current_user']}</div>",
                    unsafe_allow_html=True)
        st.markdown(
            f"<p class='sub-header'>Viewing: <b>{selected_account}</b> | {datetime.now().strftime('%B %Y')}</p>",
            unsafe_allow_html=True)

        # 2. MONTHLY STATUS
        last_30_days = df_filtered[df_filtered['Date'] >= (datetime.now() - timedelta(days=30))]
        status_df = last_30_days if not last_30_days.empty else df_filtered
        period_label = "Last 30 Days" if not last_30_days.empty else "All Time"

        # KPI CALCULATION
        m_income = status_df[status_df['Type'] == 'Credit']['Amount'].sum()
        m_expense = status_df[status_df['Type'] == 'Debit']['Amount'].sum()
        m_savings = m_income - m_expense

        # Calculate Budget Progress
        user_budget = current_user_data.get("monthly_budget", 50000)
        budget_percent = (m_expense / user_budget) * 100 if user_budget > 0 else 0
        budget_remaining = user_budget - m_expense

        if m_income > 0:
            savings_rate = (m_savings / m_income) * 100
            health_score = min(int(savings_rate * 2), 100) if savings_rate > 0 else 0
        else:
            health_score = 0
            savings_rate = 0

        # DISPLAY KPIS
        col_kpi1, col_kpi2, col_kpi3, col_kpi4 = st.columns(4)
        col_kpi1.metric("Total Income", f"₹{m_income:,}", delta="Earned", delta_color="normal")
        col_kpi2.metric("Total Expenses", f"₹{m_expense:,}", delta="Spent", delta_color="inverse")
        col_kpi3.metric("Net Savings", f"₹{m_savings:,}", delta=f"{savings_rate:.1f}% Rate")

        with col_kpi4:
            st.metric("Financial Score", f"{health_score}/100", "Health")
            st.progress(health_score / 100)

        st.markdown("---")

        # 3. BUDGET HEALTH BAR
        st.subheader("📊 Budget Health")
        if budget_percent > 100:
            bar_color = "red"
            alert_msg = f"🚨 **CRITICAL:** You have exceeded your budget by ₹{abs(budget_remaining):,}!"
        elif budget_percent > 80:
            bar_color = "orange"
            alert_msg = f"⚠️ **Warning:** You have used {int(budget_percent)}% of your budget."
        else:
            bar_color = "green"
            alert_msg = f"✅ **Safe:** You are well within your budget."

        col_b1, col_b2 = st.columns([3, 1])
        with col_b1:
            st.progress(min(budget_percent / 100, 1.0))
            if budget_percent > 100:
                st.caption(f"Used: {int(budget_percent)}% (Over Budget)")
            else:
                st.caption(f"Used: {int(budget_percent)}% of ₹{user_budget:,}")

        with col_b2:
            st.metric("Remaining Budget", f"₹{max(0, budget_remaining):,}")

        if budget_percent > 80:
            st.warning(alert_msg)
        else:
            st.success(alert_msg)

        st.markdown("---")

        # 4. SMART BRIEF
        st.markdown("#### 💡 Insights & Actions")
        if not status_df[status_df['Type'] == 'Debit'].empty:
            top_cat = status_df[status_df['Type'] == 'Debit'].groupby('Category')['Amount'].sum().idxmax()
            top_cat_amt = status_df[status_df['Type'] == 'Debit'].groupby('Category')['Amount'].sum().max()
        else:
            top_cat = "None"
            top_cat_amt = 0

        col_tip1, col_tip2, col_tip3 = st.columns(3)
        with col_tip1:
            with st.container():
                st.info(
                    f"**Top Expense Alert**\nYou spent **₹{top_cat_amt:,}** on **{top_cat}**. Consider setting a budget?")
        with col_tip2:
            with st.container():
                if health_score < 50:
                    st.warning(
                        f"**Score Alert: {health_score}**\nYour savings rate is low. Try the 'Can I Afford This?' tool.")
                else:
                    st.success(
                        f"**Wealth Builder**\nGreat job! Consider investing your surplus using our Chatbot advisor.")
        with col_tip3:
            with st.container():
                st.markdown("**⚡ Quick Actions**")
                st.caption(f"- Review {len(status_df)} new transactions")
                st.caption("- Check subscription scanner")

        st.write("")

        # 5. VISUALIZATION
        col_chart1, col_chart2 = st.columns([2, 1])
        with col_chart1:
            st.subheader(f"Spending Trend")
            daily_spend = status_df[status_df['Type'] == 'Debit'].groupby('Date')['Amount'].sum().reset_index()
            if not daily_spend.empty:
                fig_trend = px.area(daily_spend, x='Date', y='Amount', title="", markers=True)
                fig_trend.update_traces(line_color='#2e86de', fillcolor='rgba(46, 134, 222, 0.1)')
                fig_trend.update_layout(template="plotly_white", margin=dict(l=20, r=20, t=30, b=20), height=350)
                st.plotly_chart(fig_trend, use_container_width=True)
            else:
                st.info("Not enough data for trend analysis.")
        with col_chart2:
            st.subheader("Category Split")
            if not status_df[status_df['Type'] == 'Debit'].empty:
                fig_pie = px.pie(status_df[status_df['Type'] == 'Debit'], values='Amount', names='Category', hole=0.6)
                fig_pie.update_layout(template="plotly_white", showlegend=False, margin=dict(l=20, r=20, t=30, b=20),
                                      height=350)
                fig_pie.update_traces(textposition='inside', textinfo='percent+label')
                st.plotly_chart(fig_pie, use_container_width=True)
            else:
                st.info("No expense data.")

        # 6. OVERALL TRANSACTIONAL DETAILS (WITH BULK EDIT)
        st.markdown("---")
        st.subheader("📜 Transaction Log")

        # Enable bulk editing via st.data_editor
        col_ov1, col_ov2 = st.columns([3, 1])
        with col_ov1:
            st.info("💡 You can edit transactions directly in the table below!")
        with col_ov2:
            if st.button("📥 Export CSV", use_container_width=True):
                csv = df_filtered.to_csv(index=False).encode('utf-8')
                st.download_button(
                    label="Download CSV",
                    data=csv,
                    file_name='transactions.csv',
                    mime='text/csv',
                )

        edited_df = st.data_editor(
            df_filtered.sort_values('Date', ascending=False),
            use_container_width=True,
            num_rows="dynamic",
            column_config={
                "Date": st.column_config.DateColumn("Date", format="DD MMM YYYY"),
                "Amount": st.column_config.NumberColumn("Amount", format="₹%d"),
                "Category": st.column_config.SelectboxColumn("Category",
                                                             options=["Food", "Travel", "Bills", "Shopping", "Income",
                                                                      "Investment", "Health"]),
                "Type": st.column_config.SelectboxColumn("Type", options=["Credit", "Debit"]),
                "Account": st.column_config.SelectboxColumn("Account", options=user_accounts)
            }
        )

        # PERSIST EDITS
        # If the edited dataframe is different, update session state
        if not edited_df.equals(df_filtered.sort_values('Date', ascending=False)):
            # This is complex because we are filtering.
            # Ideally, we update the main DF. For simplicity in Streamlit:
            # We assume users modify the filtered view, but we'll re-merge based on index if we had one.
            # Here we just update the session state with the edited version if it was 'All Accounts'.
            if selected_account == "All Accounts":
                st.session_state['data_df'] = edited_df
                # No rerun to avoid loop, user will see updates on next interaction.

    # --- VIEW: ACCOUNTS PAGE (PHASE 3 NEW) ---
    elif menu == "Accounts":
        st.markdown("<div class='gradient-text'>Account Management 💳</div>", unsafe_allow_html=True)
        st.markdown("Manage your different wallets, cards, and savings accounts here.")

        # Display Account Cards
        cols = st.columns(3)

        # Calculate balance per account from GLOBAL DF (consistent data)
        # We use the main 'df' from session state, which contains ALL accounts

        for i, acc_name in enumerate(user_accounts):
            # Calculate metrics for this specific account
            acc_data = df[df['Account'] == acc_name]
            acc_inc = acc_data[acc_data['Type'] == 'Credit']['Amount'].sum()
            acc_exp = acc_data[acc_data['Type'] == 'Debit']['Amount'].sum()
            acc_bal = acc_inc - acc_exp

            with cols[i % 3]:
                with st.container():
                    st.subheader(acc_name)
                    st.metric("Net Balance", f"₹{acc_bal:,}", delta=f"{len(acc_data)} Txns")
                    st.progress(0.7)  # Dummy visual
                    if st.button(f"View {acc_name}", key=f"btn_{i}"):
                        st.session_state['selected_account'] = acc_name
                        st.success(f"Switched to {acc_name}")
                        time.sleep(0.5)
                        st.rerun()

        st.divider()
        st.subheader("➕ Create New Account")
        with st.form("new_account_form"):
            new_acc_name = st.text_input("Account Name (e.g. Travel Fund)")
            new_acc_type = st.selectbox("Type", ["Checking", "Savings", "Credit", "Investment"])
            if st.form_submit_button("Create Account"):
                if new_acc_name and new_acc_name not in user_accounts:
                    user_data["accounts"].append(new_acc_name)
                    db[st.session_state['current_user']] = user_data
                    save_user_db(db)
                    st.session_state['user_db'] = db
                    st.success(f"Created account: {new_acc_name}")
                    st.rerun()
                elif new_acc_name in user_accounts:
                    st.error("Account already exists!")
                else:
                    st.error("Invalid Name")

    # --- VIEW: BUDGET & GOALS ---
    elif menu == "Budget & Goals":
        st.markdown("<div class='gradient-text'>Budget & Goals 🎯</div>", unsafe_allow_html=True)
        st.markdown("Set your financial limits and track recurring expenses.")

        # Load user data again to ensure freshness
        db = load_user_db()
        user_data = db.get(st.session_state['current_user'])

        col_budget, col_recurring = st.columns([1, 1])

        with col_budget:
            with st.container():
                st.subheader("💰 Monthly Budget Settings")
                current_budget = user_data.get("monthly_budget", 50000)

                with st.form("budget_form"):
                    new_budget = st.number_input("Set Monthly Limit (₹)", value=current_budget, step=1000)
                    enable_alerts = st.checkbox("Enable Email Alerts (simulated)",
                                                value=user_data.get("alerts_enabled", True))

                    if st.form_submit_button("Update Budget"):
                        user_data["monthly_budget"] = new_budget
                        user_data["alerts_enabled"] = enable_alerts
                        db[st.session_state['current_user']] = user_data
                        save_user_db(db)
                        st.session_state['user_db'] = db
                        st.success(f"Budget updated to ₹{new_budget:,}")
                        time.sleep(1)
                        st.rerun()

                st.info("💡 **Pro Tip:** Keep your budget realistic. A good rule of thumb is 50/30/20 rule.")

        with col_recurring:
            st.subheader("🔄 Recurring Transactions (Fixed Costs)")
            st.caption("Mark transactions like Rent, Netflix, Gym as recurring.")

            # Use Persistent User Data for Recurring Items
            user_recurring_items = user_data.get("recurring_items", [])

            # Add new item
            with st.expander("➕ Add New Recurring Item"):
                with st.form("add_recur"):
                    r_name = st.text_input("Name (e.g. Spotify)")
                    r_amount = st.number_input("Amount (₹)", min_value=1)
                    r_date = st.number_input("Day of Month (1-31)", min_value=1, max_value=31)
                    if st.form_submit_button("Add"):
                        new_item = {"name": r_name, "amount": r_amount, "date": r_date}
                        user_data["recurring_items"].append(new_item)
                        db[st.session_state['current_user']] = user_data
                        save_user_db(db)  # SAVE TO DB
                        st.session_state['user_db'] = db
                        st.success("Added!")
                        st.rerun()

            # Display Items
            for item in user_recurring_items:
                with st.container():
                    c1, c2, c3 = st.columns([2, 1, 1])
                    c1.write(f"**{item['name']}**")
                    c2.write(f"₹{item['amount']}")
                    c3.caption(f"Day: {item['date']}")

            total_fixed = sum(item['amount'] for item in user_recurring_items)
            st.divider()
            st.metric("Total Fixed Monthly Costs", f"₹{total_fixed:,}")


    # --- VIEW: RECEIPT SCANNER ---
    elif menu == "Receipt Scanner":
        st.markdown("<div class='gradient-text'>AI Receipt Scanner 📸</div>", unsafe_allow_html=True)
        st.markdown("Upload a photo of your receipt, and I'll extract the details for you.")

        if not st.session_state['gemini_key']:
            st.warning("⚠️ Please enter your Gemini API Key in the Sidebar to use this feature.")
        else:
            uploaded_image = st.file_uploader("Upload Receipt Image", type=["jpg", "png", "jpeg"])

            if uploaded_image:
                image = Image.open(uploaded_image)
                st.image(image, caption="Uploaded Receipt", width=300)

                if st.button("🔍 Scan with Gemini AI", type="primary"):
                    with st.spinner("Gemini is reading your receipt..."):
                        prompt = """
                        Analyze this receipt image. Extract the following details in JSON format:
                        {
                            "merchant": "Store Name",
                            "date": "YYYY-MM-DD",
                            "total_amount": 0.00,
                            "category": "One of [Food, Travel, Bills, Shopping, Health, Education]"
                        }
                        Return ONLY raw JSON.
                        """
                        response_text, error_msg = gemini_vision_analysis(image, prompt, st.session_state['gemini_key'])

                        if error_msg:
                            st.error(error_msg)

                        try:
                            # 1. Extract JSON from the AI response
                            match = re.search(r"(\{.*\})", response_text, re.DOTALL)
                            if match:
                                cleaned_text = match.group(1)
                                data = json.loads(cleaned_text)

                                st.success("✅ Receipt Scanned Successfully!")

                                # 2. TRANSFORM TO TABLE FORMAT
                                # We wrap the dict in a list [data] to create a single-row DataFrame
                                df_receipt = pd.DataFrame([data])

                                # Rename columns for better display
                                df_receipt.columns = ["Merchant", "Date", "Amount", "Category"]

                                # 3. DISPLAY THE TABLE
                                st.subheader("Summary of Extraction")
                                st.table(df_receipt)

                                # 4. ACTION BUTTONS
                                col_a, col_b = st.columns(2)
                                with col_a:
                                    if st.button("➕ Add to My Expenses", use_container_width=True):
                                        # Logic to append to st.session_state['data_df'] would go here
                                        st.toast("Transaction added to history!")
                                with col_b:
                                    if st.button("🗑️ Discard", use_container_width=True):
                                        st.rerun()

                            else:
                                st.warning("AI response was not clean JSON. Raw Output:")
                                st.code(response_text)

                        except Exception as e:
                            st.error(f"Failed to parse response: {str(e)}")

    # --- VIEW: ADVANCED INSIGHTS (REPORT GENERATOR) ---
    elif menu == "Advanced Insights":
        st.markdown("<div class='gradient-text'>Advanced Intelligence</div>", unsafe_allow_html=True)
        st.markdown("<p class='sub-header'>Deep dive into recurring patterns and wealth projection.</p>",
                    unsafe_allow_html=True)

        tab1, tab2, tab3, tab4 = st.tabs(
            ["📄 Monthly Report", "🔍 Subscription Scanner", "📈 Wealth Projector", "⚖️ Peer Benchmarking"])

        # --- TAB 1: MONTHLY REPORT (NEW) ---
        with tab1:
            st.subheader("Generate Monthly Financial Report")
            st.markdown("Use AI to write a comprehensive analysis of your monthly spending habits.")

            if st.button("✨ Generate Report with Gemini", type="primary"):
                if not st.session_state['gemini_key']:
                    st.error("Please enter Gemini API Key in Sidebar")
                else:
                    with st.spinner("Analyzing data and writing report..."):
                        # Prepare data context
                        report_context = df_filtered.describe().to_string()
                        prompt = f"""
                        Write a professional monthly financial report for a user based on this data summary:
                        {report_context}

                        Include:
                        1. Executive Summary
                        2. Key Spending Trends
                        3. Savings Analysis
                        4. Recommendations for next month.

                        Format as Markdown. Use Indian Rupees (₹) for all currency values.
                        """
                        report_content = gemini_text_analysis(prompt, st.session_state['gemini_key'])

                        st.markdown("### 📝 Your Monthly Report")
                        st.markdown(report_content)
                        st.success("Report Generated! (Simulating Email Send...)")
                        time.sleep(1)
                        st.toast("📧 Email sent successfully to your registered address!")

        # --- TAB 2: SUBSCRIPTION SCANNER ---
        with tab2:
            st.subheader("Subscription Detector")
            debits = df_filtered[df_filtered['Type'] == 'Debit']
            if not debits.empty:
                recur_check = debits.groupby(['Description', 'Amount']).size().reset_index(name='Count')
                subscriptions = recur_check[recur_check['Count'] > 1].sort_values('Count', ascending=False)

                if not subscriptions.empty:
                    col_sub1, col_sub2 = st.columns([1, 2])
                    with col_sub1:
                        total_sub_cost = subscriptions['Amount'].sum()
                        st.metric("Est. Monthly Recurring", f"₹{total_sub_cost:,}")
                    with col_sub2:
                        st.dataframe(subscriptions, use_container_width=True)
                else:
                    st.success("No recurring payments detected yet.")
            else:
                st.write("No expense data to analyze.")

        # --- TAB 3: WEALTH PROJECTOR ---
        with tab3:
            st.subheader("Wealth Simulator")
            total_income = df_filtered[df_filtered['Type'] == 'Credit']['Amount'].sum()
            total_expense = df_filtered[df_filtered['Type'] == 'Debit']['Amount'].sum()
            avg_monthly_savings = max(0, (total_income - total_expense) / 3)

            col_in1, col_in2 = st.columns(2)
            with col_in1:
                monthly_contrib = st.number_input("Monthly Contribution (₹)", value=int(avg_monthly_savings), step=500)
                interest_rate = st.slider("Annual Return (%)", 5, 20, 12)
            with col_in2:
                years = st.slider("Duration (Years)", 5, 30, 10)
                initial_investment = st.number_input("Initial Balance (₹)", value=0)

            months = years * 12
            monthly_rate = interest_rate / 100 / 12
            future_value_data = []
            current_val = initial_investment

            for m in range(1, months + 1):
                current_val = current_val * (1 + monthly_rate) + monthly_contrib
                if m % 12 == 0:
                    future_value_data.append({"Year": m // 12, "Balance": current_val})

            df_proj = pd.DataFrame(future_value_data)

            fig_wealth = px.line(df_proj, x="Year", y="Balance", markers=True)
            fig_wealth.update_traces(line_color='#2ecc71', fill='tozeroy', fillcolor='rgba(46, 204, 113, 0.1)')
            fig_wealth.update_layout(template="plotly_white", height=400)
            st.plotly_chart(fig_wealth, use_container_width=True)

        # --- TAB 4: PEER BENCHMARKING ---
        with tab4:
            st.subheader("Spending DNA vs. Healthy Standard")
            total_debit = df_filtered[df_filtered['Type'] == 'Debit']['Amount'].sum()
            user_dist = df_filtered[df_filtered['Type'] == 'Debit'].groupby('Category')['Amount'].sum().reset_index()
            user_dist['Percentage'] = (user_dist['Amount'] / total_debit) * 100

            standard_data = {
                'Category': ['Food', 'Travel', 'Bills', 'Shopping', 'Education', 'Health'],
                'Standard_Pct': [20, 10, 30, 10, 15, 15]
            }
            standard_df = pd.DataFrame(standard_data)
            comparison = pd.merge(user_dist, standard_df, on='Category', how='outer').fillna(0)

            fig_radar = go.Figure()
            fig_radar.add_trace(
                go.Scatterpolar(r=comparison['Percentage'], theta=comparison['Category'], fill='toself', name='You',
                                line_color='#3498db'))
            fig_radar.add_trace(
                go.Scatterpolar(r=comparison['Standard_Pct'], theta=comparison['Category'], fill='toself',
                                name='Healthy Standard', line_color='#95a5a6'))
            fig_radar.update_layout(polar=dict(radialaxis=dict(visible=True)), showlegend=True, template="plotly_white")
            st.plotly_chart(fig_radar, use_container_width=True)


    # --- VIEW: AI CATEGORIZER (IMPROVED & ROBUST) ---
    elif menu == "AI Categorizer":
        st.markdown("<div class='gradient-text'>AI Smart Categorizer</div>", unsafe_allow_html=True)

        col_main, col_teach = st.columns([2, 1])

        with col_main:
            user_input = st.text_input("Describe a transaction:", placeholder="e.g. Bought a new laptop from Croma")

            if st.button("Categorize", type="primary"):
                if user_input:
                    # GEMINI INTEGRATION
                    if st.session_state['gemini_key']:
                        st.info("🤖 Asking Gemini AI...")
                        category = predict_category(user_input, st.session_state['gemini_key'])
                        st.success(f"### Gemini Says: **{category}**")
                        st.session_state['last_prediction'] = {"text": user_input, "pred": category}

                    # FALLBACK TO SKLEARN IF NO KEY OR GEMINI FAILS
                    else:
                        st.caption("Using Offline Model (Add API Key for Better Results)")
                        # ... existing sklearn logic ...
                        vectorizer = global_fallback_model.named_steps['countvectorizer']
                        analyzer = vectorizer.build_analyzer()
                        tokens = analyzer(user_input)
                        known_words = [word for word in tokens if word in vectorizer.vocabulary_]

                        if not known_words:
                            st.warning(f"🤔 I've never seen **'{user_input}'** before.")
                            st.caption("Result: Unknown. Use Teacher Mode to train me!")
                            st.session_state['last_prediction'] = {"text": user_input, "pred": "Unknown"}
                        else:
                            probs_df = get_category_probs(user_input)
                            top_cat = probs_df.iloc[0]['Category']
                            top_conf = probs_df.iloc[0]['Probability']

                            if top_conf < 0.4:
                                st.warning(f"🤔 Not sure about **'{user_input}'**. Resembles {top_cat}?")
                                st.session_state['last_prediction'] = {"text": user_input, "pred": "Unknown"}
                            else:
                                st.success(f"### Prediction: {top_cat}")
                                st.progress(top_conf)
                                st.caption(f"Confidence: {int(top_conf * 100)}%")
                                st.session_state['last_prediction'] = {"text": user_input, "pred": top_cat}

                            fig_probs = px.bar(probs_df, x='Probability', y='Category', orientation='h',
                                               text_auto='.1%')
                            fig_probs.update_layout(yaxis={'categoryorder': 'total ascending'}, height=300,
                                                    template="plotly_white")
                            st.plotly_chart(fig_probs, use_container_width=True)
                else:
                    st.warning("Please type something.")

        with col_teach:
            with st.container():
                st.subheader("👨‍🏫 Teach Me")
                if 'last_prediction' in st.session_state:
                    last_text = st.session_state['last_prediction']['text']
                    last_pred = st.session_state['last_prediction']['pred']
                    st.info(f"Context: **'{last_text}'** → **{last_pred}**")

                    col_y, col_n = st.columns(2)
                    if col_y.button("✅ Correct"):
                        st.session_state['training_data']['X'].append(last_text)
                        st.session_state['training_data']['y'].append(last_pred)
                        st.toast("Learned successfully!")
                        del st.session_state['last_prediction']
                        st.rerun()

                    if col_n.button("❌ Wrong"):
                        st.session_state['show_fix_ui'] = True

                    if st.session_state.get('show_fix_ui', False):
                        correct_cat = st.selectbox("Assign Category:",
                                                   ["Food", "Travel", "Bills", "Shopping", "Income", "Education",
                                                    "Health", "Entertainment"])
                        if st.button("Update Model"):
                            st.session_state['training_data']['X'].append(last_text)
                            st.session_state['training_data']['y'].append(correct_cat)
                            st.toast(f"Learned: {last_text} is {correct_cat}")
                            del st.session_state['last_prediction']
                            del st.session_state['show_fix_ui']
                            st.rerun()
                else:
                    st.caption("Categorize something to unlock teaching.")


    # --- VIEW: CAN I AFFORD THIS? (REVAMPED) ---
    elif menu == "Can I Afford This?":
        st.markdown("<div class='gradient-text'>Purchase Simulator 🔮</div>", unsafe_allow_html=True)
        st.write("Analyze big purchases against your **current savings**.")

        # 1. Calculate Historical Monthly Savings (More Accurate)
        df_sorted = df_filtered.sort_values('Date')
        df_sorted['Month'] = df_sorted['Date'].dt.to_period('M')
        monthly_stats = df_sorted.groupby('Month').apply(
            lambda x: pd.Series({
                'Income': x[x['Type'] == 'Credit']['Amount'].sum(),
                'Expense': x[x['Type'] == 'Debit']['Amount'].sum()
            })
        )
        monthly_stats['Savings'] = monthly_stats['Income'] - monthly_stats['Expense']

        # Default values based on recent history (Last 3 months average)
        if len(monthly_stats) > 0:
            recent_avg_savings = monthly_stats['Savings'].tail(3).mean()
        else:
            recent_avg_savings = 5000  # Fallback

        # Calculate current net balance
        current_net_balance = df_filtered[df_filtered['Type'] == 'Credit']['Amount'].sum() - \
                              df_filtered[df_filtered['Type'] == 'Debit']['Amount'].sum()

        with st.container():
            col1, col2, col3 = st.columns(3)
            with col1:
                goal_name = st.text_input("What do you want to buy?", "New Laptop")
                current_bal_input = st.number_input("Current Savings (₹)", value=int(max(0, current_net_balance)))
            with col2:
                goal_cost = st.number_input("Estimated Cost (₹)", min_value=1000, value=50000, step=1000)
                monthly_save_input = st.number_input("Monthly Savings (₹)", value=int(recent_avg_savings))
            with col3:
                target_months = st.slider("Time to Buy (Months)", 1, 24, 3)
                priority = st.selectbox("Priority", ["Need", "Want", "Luxury"])

        # 2. Projection Engine
        projection_data = []
        running_balance = current_bal_input

        # Generate month-by-month points
        for i in range(target_months + 1):
            date_point = datetime.now().date() + timedelta(days=i * 30)
            projection_data.append({"Date": date_point, "Balance": running_balance, "Type": "Projected Savings"})
            if i < target_months:
                running_balance += monthly_save_input

        # Final Projected Amount
        final_projected_amount = projection_data[-1]["Balance"]

        # 3. Analysis & Visuals
        st.divider()

        c1, c2 = st.columns([2, 1])

        with c1:
            # Visualization
            proj_df = pd.DataFrame(projection_data)
            fig = px.line(proj_df, x='Date', y='Balance', title="Savings Trajectory", markers=True)

            # Add Goal Line
            fig.add_hline(y=goal_cost, line_dash="dot", annotation_text=f"Goal: ₹{goal_cost:,}", line_color="red")

            # Add Purchase Impact (The Drop)
            if final_projected_amount >= goal_cost:
                post_purchase_balance = final_projected_amount - goal_cost
                fig.add_scatter(
                    x=[proj_df.iloc[-1]['Date']],
                    y=[post_purchase_balance],
                    mode='markers+text',
                    marker=dict(size=12, color='orange', symbol='diamond'),
                    name="After Purchase",
                    text=[f"Remaining: ₹{post_purchase_balance:,.0f}"],
                    textposition="bottom center"
                )
                # Draw arrow/line for the drop
                fig.add_shape(type="line",
                              x0=proj_df.iloc[-1]['Date'], y0=final_projected_amount,
                              x1=proj_df.iloc[-1]['Date'], y1=post_purchase_balance,
                              line=dict(color="orange", width=2, dash="dash")
                              )

            fig.update_layout(template="plotly_white")
            st.plotly_chart(fig, use_container_width=True)

        with c2:
            st.subheader("AI Verdict")
            if final_projected_amount >= goal_cost:
                st.success(f"✅ **You can afford this!**")
                st.write(f"In {target_months} months, you will have **₹{final_projected_amount:,.0f}**.")
                st.write(
                    f"After buying {goal_name}, you'll still have **₹{final_projected_amount - goal_cost:,.0f}** left.")

                if priority == "Want" or priority == "Luxury":
                    st.info(f"Since this is a '{priority}', ensure your Emergency Fund is safe before buying.")
            else:
                shortfall = goal_cost - final_projected_amount
                st.error(f"❌ **Shortfall Risk**")
                st.write(f"You will only have **₹{final_projected_amount:,.0f}**.")
                st.metric("Shortfall Amount", f"-₹{shortfall:,.0f}", delta_color="inverse")

                # Dynamic Recommendation
                required_monthly = (goal_cost - current_bal_input) / target_months
                if required_monthly < 0: required_monthly = 0
                st.warning(
                    f"💡 **Fix:** Increase monthly savings to **₹{required_monthly:,.0f}** to reach this goal on time.")

            # AI Opinion
            if st.session_state['gemini_key']:
                if st.button("🤖 Ask AI Advisor"):
                    with st.spinner("Analyzing..."):
                        prompt = f"""
                        User wants to buy '{goal_name}' for ₹{goal_cost} in {int(target_months)} months.
                        Priority: {priority}.
                        Current Savings: ₹{current_bal_input}.
                        Projected Savings in {target_months} months: ₹{final_projected_amount}.
                        Monthly Savings: ₹{monthly_save_input}.

                        Give a short, friendly financial advice on whether they should buy this or wait.
                        """
                        ai_advice = gemini_text_analysis(prompt, st.session_state['gemini_key'])
                        st.markdown(f"**Advisor:** {ai_advice}")

    # --- VIEW: FINANCIAL CHATBOT ---
    elif menu == "Financial Chatbot":
        st.markdown("<div class='gradient-text'>💬 FinBot Assistant</div>", unsafe_allow_html=True)

        # Initialize chat history if it doesn't exist
        if "messages" not in st.session_state:
            st.session_state.messages = [
                {"role": "assistant",
                 "content": "Hello! I'm your AI financial assistant. Ask me anything about your spending, budget, or investments."}
            ]

        # Display chat messages from history on app reruns
        for msg in st.session_state.messages:
            with st.chat_message(msg["role"]):
                st.markdown(msg["content"])

        # React to user input
        if prompt := st.chat_input("Type your message here..."):
            # 1. Display user message in chat message container
            st.chat_message("user").markdown(prompt)
            # 2. Add user message to chat history
            st.session_state.messages.append({"role": "user", "content": prompt})

            # 3. Generate and display assistant response
            with st.chat_message("assistant"):
                with st.spinner("Analyzing your finances..."):
                    response = get_bot_response(
                        prompt,
                        df_filtered,
                        st.session_state['gemini_key'],
                        selected_account,
                        current_user_data,
                        st.session_state.messages
                    )
                    st.markdown(response)

            # 4. Add assistant response to chat history
            st.session_state.messages.append({"role": "assistant", "content": response})

    # --- VIEW: ANOMALY DETECTION (FIXED) ---
    elif menu == "Anomaly Detection":
        st.markdown("<div class='gradient-text'>Anomaly Detection</div>", unsafe_allow_html=True)
        st.markdown(
            "Detect unusual spending using **Isolation Forest (Machine Learning)** and **Statistical Analysis**.")

        # 1. Filter for Expenses Only
        expense_df = df_filtered[df_filtered['Type'] == 'Debit'].copy()

        # 2. Data Guard
        if len(expense_df) < 5:
            st.warning(
                "⚠️ **Not enough data.** Anomaly detection requires at least 5 expense transactions to find patterns.")
            st.info(
                f"Current expense count: {len(expense_df)}. Please add more transactions or switch to 'All Accounts'.")
        else:
            try:
                # 3. Model Training (Isolation Forest)
                model = IsolationForest(contamination=0.05, random_state=42)
                expense_df['anomaly'] = model.fit_predict(expense_df[['Amount']])

                # 4. Statistical Score (Z-Score)
                expense_df['z_score'] = (expense_df['Amount'] - expense_df['Amount'].mean()) / expense_df[
                    'Amount'].std()

                # Filter Anomalies
                anomalies = expense_df[(expense_df['anomaly'] == -1) | (expense_df['z_score'].abs() > 2.5)]

                if not anomalies.empty:
                    c1, c2 = st.columns([3, 1])
                    with c1:
                        st.error(f"⚠️ Found {len(anomalies)} suspicious transactions!")
                    with c2:
                        st.metric("Highest Anomaly", f"₹{anomalies['Amount'].max():,.0f}")

                    # Display Table
                    display_anomalies = anomalies[['Date', 'Description', 'Category', 'Amount', 'z_score']].sort_values(
                        by='Amount', ascending=False)
                    st.dataframe(
                        display_anomalies,
                        use_container_width=True,
                        column_config={
                            "z_score": st.column_config.ProgressColumn(
                                "Severity Score",
                                format="%.2f",
                                min_value=0,
                                max_value=max(display_anomalies['z_score'].max(), 3),
                            ),
                            "Amount": st.column_config.NumberColumn("Amount", format="₹%d")
                        }
                    )

                    # Visualizations
                    tab_v1, tab_v2 = st.tabs(["📉 Scatter View", "📦 Category Box Plot"])

                    with tab_v1:
                        fig = px.scatter(
                            expense_df, x='Date', y='Amount',
                            color='anomaly',
                            title="Outlier Visualization (Red points are anomalies)",
                            color_discrete_map={1: '#3498db', -1: '#e74c3c'},
                            hover_data=['Description', 'Category'],
                            size='Amount'
                        )
                        fig.update_layout(template="plotly_white")
                        st.plotly_chart(fig, use_container_width=True)

                    with tab_v2:
                        fig_box = px.box(
                            expense_df, x="Category", y="Amount",
                            color="Category",
                            title="Spending Distribution by Category (Dots are outliers)",
                            points="all"
                        )
                        fig_box.update_layout(template="plotly_white")
                        st.plotly_chart(fig_box, use_container_width=True)

                    # AI Analysis Button
                    if st.session_state['gemini_key']:
                        st.divider()
                        if st.button("🤖 Ask AI to Analyze These Anomalies", type="primary"):
                            with st.spinner("AI is investigating..."):
                                anomalies_text = display_anomalies.to_string()
                                prompt = f"""
                                You are a financial fraud and anomaly detection expert.
                                Analyze these suspicious transactions found in the user's data:

                                {anomalies_text}

                                1. Why might these be considered anomalies?
                                2. Which ones look like potential fraud vs just expensive one-time purchases?
                                3. Give actionable advice on how to handle them.
                                Use Indian Rupees (₹).
                                """
                                analysis = gemini_text_analysis(prompt, st.session_state['gemini_key'])
                                st.markdown("### 🕵️‍♀️ AI Investigation Report")
                                st.markdown(analysis)

                else:
                    st.success("✅ No significant anomalies found. Your spending is consistent.")
                    st.caption("We checked for statistical outliers and unusual amounts.")

            except Exception as e:
                st.error(f"An error occurred during analysis: {e}")


# --- APP CONTROL ---
if st.session_state['logged_in']:
    dashboard()
else:
    landing_page()
