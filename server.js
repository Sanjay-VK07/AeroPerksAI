const express = require("express");
const cors    = require("cors");
const bcrypt  = require("bcryptjs");
const jwt     = require("jsonwebtoken");

const app        = express();
const PORT       = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || "aeroperks_secret_2026";

app.use(cors({ origin: "*" }));
app.use(express.json());

// ── In-memory store ────────────────────────────────────────────────
const users = [];

// ── Validation helpers ─────────────────────────────────────────────
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).toLowerCase());
}

function makeToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: "No token provided" });
  const token = header.replace("Bearer ", "");
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}

// ── Auth Routes ────────────────────────────────────────────────────

// POST /api/auth/signup
app.post("/api/auth/signup", async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !name.trim())
    return res.status(400).json({ error: "Full name is required" });
  if (!email || !email.trim())
    return res.status(400).json({ error: "Email address is required" });
  if (!isValidEmail(email))
    return res.status(400).json({ error: "Please enter a valid email address (e.g. you@example.com)" });
  if (!password || password.length < 6)
    return res.status(400).json({ error: "Password must be at least 6 characters" });
  if (users.find((u) => u.email === email.toLowerCase().trim()))
    return res.status(409).json({ error: "An account with this email already exists" });

  const passwordHash = await bcrypt.hash(password, 10);
  const user = {
    id: Date.now().toString(),
    name: name.trim(),
    email: email.toLowerCase().trim(),
    passwordHash,
    createdAt: new Date(),
  };
  users.push(user);
  const token = makeToken(user);
  console.log(`✅ New user: ${user.name} <${user.email}>`);
  res.status(201).json({ token, user: { id: user.id, name: user.name, email: user.email } });
});

// POST /api/auth/login
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !email.trim())
    return res.status(400).json({ error: "Email address is required" });
  if (!isValidEmail(email))
    return res.status(400).json({ error: "Please enter a valid email address" });
  if (!password)
    return res.status(400).json({ error: "Password is required" });

  const user = users.find((u) => u.email === email.toLowerCase().trim());
  if (!user)
    return res.status(401).json({ error: "No account found with this email" });

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid)
    return res.status(401).json({ error: "Incorrect password" });

  const token = makeToken(user);
  console.log(`🔑 Login: ${user.name} <${user.email}>`);
  res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
});

// GET /api/auth/me
app.get("/api/auth/me", authMiddleware, (req, res) => {
  const user = users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json({ id: user.id, name: user.name, email: user.email, createdAt: user.createdAt });
});

// ── Data Routes (all protected) ────────────────────────────────────

app.get("/api/dashboard", authMiddleware, (req, res) => {
  res.json({
    stats: { loungeVisits: 3, activeCards: 2, newOffers: 5, points: 12450 },
    recentActivity: [
      { icon: "🛋️", title: "Lounge Used",    subtitle: "BLR T2 — Plaza Premium", time: "2h ago" },
      { icon: "✈️", title: "Boarding Alert", subtitle: "6E 2341 — Gate B12",     time: "30m ago" },
      { icon: "💳", title: "Card Added",     subtitle: "HDFC Infinia Metal",      time: "Yesterday" },
    ],
    liveFlight: { flightNo: "6E 2341", from: "BLR", to: "DEL", departure: "08:45", gate: "B12", status: "Boarding" },
  });
});

app.get("/api/lounges", authMiddleware, (req, res) => {
  res.json([
    { id:1, name:"Plaza Premium Lounge",  airport:"BLR — Bengaluru International", terminal:"Terminal 2", hours:"24 Hours",    amenities:["WiFi","Buffet","Shower","Spa"],      access:"Priority Pass, Amex Platinum",  rating:"4.8", status:"Open", color:"#22d3ee" },
    { id:2, name:"Centurion Lounge",      airport:"DEL — Indira Gandhi International", terminal:"Terminal 3", hours:"5AM – 11PM", amenities:["WiFi","Bar","Dining","Spa"],         access:"Amex Platinum, Centurion",      rating:"4.9", status:"Open", color:"#f59e0b" },
    { id:3, name:"GVK Lounge",            airport:"BOM — Chhatrapati Shivaji",     terminal:"Terminal 2", hours:"6AM – 10PM", amenities:["WiFi","Snacks","TV","Charging"],     access:"HDFC Infinia, Axis Magnus",     rating:"4.5", status:"Open", color:"#a855f7" },
    { id:4, name:"Aspire Lounge",         airport:"MAA — Chennai International",   terminal:"Terminal 1", hours:"24 Hours",    amenities:["WiFi","Buffet","Shower"],            access:"Priority Pass, Diners Club",    rating:"4.3", status:"Busy", color:"#3b82f6" },
  ]);
});

app.get("/api/cards", authMiddleware, (req, res) => {
  res.json([
    { id:1, name:"HDFC Infinia Metal", bank:"HDFC Bank",           type:"Super Premium",  annualFee:"₹12,500", loungeVisits:"Unlimited",  rewardRate:"5X on travel",    perks:["Unlimited Lounge","Golf Access","Concierge","10X Dining"],                    rating:9.4, color:"#22d3ee", icon:"💎", recommended:true  },
    { id:2, name:"Amex Platinum",      bank:"American Express",    type:"Ultra Premium",  annualFee:"₹60,000", loungeVisits:"Unlimited",  rewardRate:"5X on flights",   perks:["Centurion Lounge","Priority Pass","Hotel Credits","Fine Dining"],             rating:9.7, color:"#f59e0b", icon:"🏆", recommended:false },
    { id:3, name:"Axis Magnus",        bank:"Axis Bank",           type:"Premium",        annualFee:"₹10,000", loungeVisits:"8 per year", rewardRate:"12X on travel",   perks:["Lounge Access","Travel Insurance","Forex Benefits","Milestone Rewards"],      rating:9.1, color:"#a855f7", icon:"✨", recommended:false },
    { id:4, name:"SBI Elite",          bank:"State Bank of India", type:"Premium",        annualFee:"₹4,999",  loungeVisits:"6 per year", rewardRate:"5X on dining",    perks:["Lounge Access","Movie Benefits","Fuel Surcharge Waiver"],                     rating:8.2, color:"#3b82f6", icon:"🌟", recommended:false },
    { id:5, name:"ICICI Emeralde",     bank:"ICICI Bank",          type:"Super Premium",  annualFee:"₹12,000", loungeVisits:"Unlimited",  rewardRate:"4X on all spends",perks:["Unlimited Lounge","Golf","Spa Access","Concierge"],                           rating:9.0, color:"#10b981", icon:"💚", recommended:false },
  ]);
});

app.get("/api/offers", authMiddleware, (req, res) => {
  res.json([
    { id:1, title:"20% Off IndiGo Flights",  brand:"IndiGo Airlines",  icon:"✈️", discount:"20% OFF",   validTill:"Jun 30, 2026", category:"Flights",   cards:["HDFC Infinia","Axis Magnus"],        color:"#22d3ee", featured:true,  description:"Book domestic flights on IndiGo and get 20% cashback on your HDFC Infinia card." },
    { id:2, title:"Free Airport Transfer",   brand:"Uber Black",        icon:"🚗", discount:"FREE",      validTill:"Jul 15, 2026", category:"Transport", cards:["Amex Platinum"],                     color:"#f59e0b", featured:true,  description:"Complimentary airport transfer up to ₹1,500 with Amex Platinum." },
    { id:3, title:"15% Off Marriott Hotels", brand:"Marriott Bonvoy",   icon:"🏨", discount:"15% OFF",   validTill:"Aug 31, 2026", category:"Hotels",    cards:["HDFC Infinia","Amex Platinum"],      color:"#a855f7", featured:false, description:"Stay at any Marriott property and save 15% on your booking." },
    { id:4, title:"5X Points on Dining",     brand:"All Restaurants",   icon:"🍽️", discount:"5X POINTS", validTill:"Ongoing",      category:"Dining",    cards:["SBI Elite","ICICI Emeralde"],        color:"#10b981", featured:false, description:"Earn 5X reward points on all dining spends this month." },
  ]);
});

app.get("/api/alerts", authMiddleware, (req, res) => {
  res.json([
    { id:1, type:"boarding",    priority:"urgent", icon:"🚨", title:"Boarding Now — Gate B12",    message:"Flight 6E 2341 to Delhi is boarding. Please proceed to Gate B12 immediately.", time:"Just now", color:"#ef4444", read:false, flight:"6E 2341" },
    { id:2, type:"gate_change", priority:"high",   icon:"⚠️", title:"Gate Changed: B12 → B14",    message:"Your flight 6E 2341 gate has been changed from B12 to B14.",                  time:"5 min ago", color:"#f59e0b", read:false, flight:"6E 2341" },
    { id:3, type:"lounge",      priority:"info",   icon:"🛋️", title:"Lounge Access Confirmed",    message:"Plaza Premium Lounge access confirmed for your HDFC Infinia card.",            time:"1h ago",    color:"#22d3ee", read:true,  flight:null },
  ]);
});

// ── Health ─────────────────────────────────────────────────────────
app.get("/api/health", (req, res) =>
  res.json({ status: "ok", users: users.length, time: new Date() })
);

app.listen(PORT, () => {
  console.log("\n╔══════════════════════════════════════╗");
  console.log("║   AeroPerks AI — Backend Server      ║");
  console.log("╚══════════════════════════════════════╝");
  console.log(`\n🚀  Running on  http://localhost:${PORT}`);
  console.log(`🔑  POST  /api/auth/signup`);
  console.log(`🔑  POST  /api/auth/login`);
  console.log(`📊  GET   /api/dashboard  (auth required)`);
  console.log(`❤️   GET   /api/health\n`);
});
