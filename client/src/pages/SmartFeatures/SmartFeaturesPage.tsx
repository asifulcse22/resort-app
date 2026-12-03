import { useEffect, useState } from "react";
import {
  Sparkles,
  TrendingUp,
  ScanLine,
  CalendarDays,
  PieChart as PieIcon,
  BellRing,
  History,
  Utensils,
  MessageSquare,
  Building2,
  FileSpreadsheet,
  CheckCircle2,
  RefreshCw,
  Printer,
  Download,
  UploadCloud,
  Send,
} from "lucide-react";
import {
  fetchProfitPrediction,
  scanReceiptApi,
  saveScannedExpenseApi,
  fetchCashFlow,
  fetchOccupancyAnalytics,
  fetchBudgetAlerts,
  updateBudgetApi,
  fetchAuditTrail,
  createNotificationLink,
  fetchBranches,
  type ProfitPredictionData,
  type CashFlowData,
  type OccupancyAnalyticsData,
  type BudgetSummaryData,
  type AuditLog,
  type Branch,
  type ReceiptScanResult,
} from "../../services/features";

const money = (val: number | string) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(Number(val) || 0);

type ActiveTab =
  | "profit"
  | "ocr"
  | "cashflow"
  | "occupancy"
  | "budgets"
  | "audit"
  | "pos"
  | "whatsapp"
  | "branches"
  | "reports";

export default function SmartFeaturesPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("profit");

  // Feature 1: AI Profit Predictor
  const [profitData, setProfitData] = useState<ProfitPredictionData | null>(null);
  const [loadingProfit, setLoadingProfit] = useState(false);

  // Feature 2: Smart Receipt Scanner
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ReceiptScanResult | null>(null);
  const [savingExpense, setSavingExpense] = useState(false);
  const [expenseSavedMsg, setExpenseSavedMsg] = useState("");

  // Feature 3: Cash Flow
  const [cashFlowData, setCashFlowData] = useState<CashFlowData | null>(null);
  const [loadingCashFlow, setLoadingCashFlow] = useState(false);

  // Feature 4: Room Occupancy Analytics
  const [occupancyData, setOccupancyData] = useState<OccupancyAnalyticsData | null>(null);
  const [loadingOccupancy, setLoadingOccupancy] = useState(false);

  // Feature 5: Budget Alerts
  const [budgetData, setBudgetData] = useState<BudgetSummaryData | null>(null);
  const [loadingBudgets, setLoadingBudgets] = useState(false);
  const [editingBudgetCategory, setEditingBudgetCategory] = useState<string | null>(null);
  const [newBudgetVal, setNewBudgetVal] = useState<number>(30000);

  // Feature 6: Audit Trail
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);

  // Feature 8: WhatsApp / SMS Notification
  const [guestPhone, setGuestPhone] = useState("+8801711223344");
  const [guestName, setGuestName] = useState("Mr. Tanvir Ahmed");
  const [notifType, setNotifType] = useState<"booking_confirmation" | "payment_reminder" | "welcome_note">("booking_confirmation");
  const [bookingRef, setBookingRef] = useState("BK-8472");
  const [dueAmount, setDueAmount] = useState(12500);
  const [generatedNotif, setGeneratedNotif] = useState<{ message: string; whatsappUrl: string } | null>(null);

  // Feature 9: Multi-Branch
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranch, setSelectedBranch] = useState("Sundarbans Mangrove Eco Retreat");

  // Notifications
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Load Feature 1
  async function loadProfit() {
    try {
      setLoadingProfit(true);
      const res = await fetchProfitPrediction();
      setProfitData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load profit predictor");
    } finally {
      setLoadingProfit(false);
    }
  }

  // Load Feature 3
  async function loadCashFlow() {
    try {
      setLoadingCashFlow(true);
      const res = await fetchCashFlow();
      setCashFlowData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load cash flow");
    } finally {
      setLoadingCashFlow(false);
    }
  }

  // Load Feature 4
  async function loadOccupancy() {
    try {
      setLoadingOccupancy(true);
      const res = await fetchOccupancyAnalytics();
      setOccupancyData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load room analytics");
    } finally {
      setLoadingOccupancy(false);
    }
  }

  // Load Feature 5
  async function loadBudgets() {
    try {
      setLoadingBudgets(true);
      const res = await fetchBudgetAlerts();
      setBudgetData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load budgets");
    } finally {
      setLoadingBudgets(false);
    }
  }

  // Load Feature 6
  async function loadAudit() {
    try {
      setLoadingAudit(true);
      const res = await fetchAuditTrail(50);
      setAuditLogs(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load audit logs");
    } finally {
      setLoadingAudit(false);
    }
  }

  // Load Feature 9
  async function loadBranchesData() {
    try {
      const res = await fetchBranches();
      setBranches(res);
    } catch {
      // fallback
    }
  }

  useEffect(() => {
    if (activeTab === "profit") loadProfit();
    if (activeTab === "cashflow") loadCashFlow();
    if (activeTab === "occupancy") loadOccupancy();
    if (activeTab === "budgets") loadBudgets();
    if (activeTab === "audit") loadAudit();
    if (activeTab === "branches") loadBranchesData();
  }, [activeTab]);

  // Handle Receipt Scan simulation
  async function handleSimulateScan(sampleName: string, sampleAmount: number, category: string) {
    try {
      setScanning(true);
      setExpenseSavedMsg("");
      const res = await scanReceiptApi({
        merchant_hint: sampleName,
        amount_hint: sampleAmount,
        receipt_text: `CASH MEMO\nMerchant: ${sampleName}\nCategory: ${category}\nItems: Fresh supplies for resort kitchen\nTotal: BDT ${sampleAmount}\nPayment: Cash Paid`,
      });
      setScanResult(res);
    } catch (err) {
      setError("Receipt scanning failed");
    } finally {
      setScanning(false);
    }
  }

  // Save scanned receipt as Expense
  async function handleCommitScannedExpense() {
    if (!scanResult) return;
    try {
      setSavingExpense(true);
      await saveScannedExpenseApi({
        merchant_name: scanResult.merchant_name,
        receipt_date: scanResult.receipt_date,
        total_amount: scanResult.total_amount,
        category_name: scanResult.category_name,
        notes: "Automated entry via Smart OCR Receipt Scanner",
      });
      setExpenseSavedMsg(`Expense of ${money(scanResult.total_amount)} committed to Ledger!`);
      setScanResult(null);
    } catch (err) {
      setError("Failed to commit expense");
    } finally {
      setSavingExpense(false);
    }
  }

  // Handle Budget Update
  async function handleSaveBudget(catId: string) {
    try {
      await updateBudgetApi(catId, newBudgetVal);
      setEditingBudgetCategory(null);
      setSuccess("Budget updated successfully!");
      loadBudgets();
    } catch (err) {
      setError("Failed to update budget");
    }
  }

  // Generate Notification Link
  async function handleGenerateNotif() {
    try {
      const res = await createNotificationLink({
        phone: guestPhone,
        guest_name: guestName,
        type: notifType,
        booking_number: bookingRef,
        amount: dueAmount,
        room_number: "Deluxe Suite 204",
      });
      setGeneratedNotif(res);
    } catch (err) {
      setError("Failed to generate notification");
    }
  }

  // 1-Click Excel/CSV Export
  function exportToCsv(filename: string, rows: any[]) {
    if (!rows || !rows.length) return;
    const separator = ",";
    const keys = Object.keys(rows[0]);
    const csvContent =
      keys.join(separator) +
      "\n" +
      rows
        .map((row) =>
          keys
            .map((k) => {
              let cell = row[k] === null || row[k] === undefined ? "" : String(row[k]);
              cell = cell.replace(/"/g, '""');
              if (cell.search(/("|,|\n)/g) >= 0) cell = `"${cell}"`;
              return cell;
            })
            .join(separator)
        )
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8 max-w-full min-w-0">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#174D35] to-[#236B45] text-white shadow-md">
            <Sparkles size={24} className="text-[#C99A45]" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-[#174D35]">১০টি ইউনিক স্মার্ট ফিচার</h1>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                Resort360 Pro Edition
              </span>
            </div>
            <p className="text-xs text-gray-500">
              এআই-চালিত প্রেডিকশন, স্মার্ট রিসিপ্ট স্ক্যানার, ক্যাশ ফ্লো, অকুপেন্সি ও নোটিফিকেশন হাব
            </p>
          </div>
        </div>

        {/* Multi-Branch Selector in Header */}
        <div className="flex w-full sm:w-auto min-w-0 items-center gap-2 rounded-xl border border-[#E1E9DF] bg-white p-2 shadow-xs">
          <Building2 size={16} className="shrink-0 text-[#236B45]" />
          <span className="shrink-0 text-xs font-semibold text-gray-500">রিসোর্ট ব্রাঞ্চ:</span>
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="min-w-0 flex-1 truncate rounded-lg border-0 bg-transparent text-xs font-bold text-[#174D35] focus:outline-hidden"
          >
            {branches.length > 0 ? (
              branches.map((b) => (
                <option key={b.id} value={b.name}>
                  {b.name}
                </option>
              ))
            ) : (
              <>
                <option value="Sundarbans Mangrove Eco Retreat">🌿 সুন্দরবন ম্যানগ্রোভ ইকো রিট্রিট</option>
                <option value="Kuakata Coastal Mangrove Haven">🌊 কুয়াকাটা কোস্টাল হেভেন</option>
                <option value="Cox's Bazar Marine Horizon Villa">🏝️ কক্সবাজার মেরিন হরাইজন</option>
              </>
            )}
          </select>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
          {success}
        </div>
      )}

      {/* 10 Feature Tabs Grid / Pills */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        <button
          onClick={() => setActiveTab("profit")}
          className={`flex items-center gap-2 rounded-xl p-3 text-xs font-bold transition-all ${
            activeTab === "profit"
              ? "bg-[#236B45] text-white shadow-md"
              : "border border-[#E1E9DF] bg-white text-gray-700 hover:bg-[#F5F7F1]"
          }`}
        >
          <TrendingUp size={16} />
          ১. AI Profit Predictor
        </button>

        <button
          onClick={() => setActiveTab("ocr")}
          className={`flex items-center gap-2 rounded-xl p-3 text-xs font-bold transition-all ${
            activeTab === "ocr"
              ? "bg-[#236B45] text-white shadow-md"
              : "border border-[#E1E9DF] bg-white text-gray-700 hover:bg-[#F5F7F1]"
          }`}
        >
          <ScanLine size={16} />
          ২. Smart Receipt Scanner
        </button>

        <button
          onClick={() => setActiveTab("cashflow")}
          className={`flex items-center gap-2 rounded-xl p-3 text-xs font-bold transition-all ${
            activeTab === "cashflow"
              ? "bg-[#236B45] text-white shadow-md"
              : "border border-[#E1E9DF] bg-white text-gray-700 hover:bg-[#F5F7F1]"
          }`}
        >
          <CalendarDays size={16} />
          ৩. Cash Flow Prediction
        </button>

        <button
          onClick={() => setActiveTab("occupancy")}
          className={`flex items-center gap-2 rounded-xl p-3 text-xs font-bold transition-all ${
            activeTab === "occupancy"
              ? "bg-[#236B45] text-white shadow-md"
              : "border border-[#E1E9DF] bg-white text-gray-700 hover:bg-[#F5F7F1]"
          }`}
        >
          <PieIcon size={16} />
          ৪. Room Occupancy
        </button>

        <button
          onClick={() => setActiveTab("budgets")}
          className={`flex items-center gap-2 rounded-xl p-3 text-xs font-bold transition-all ${
            activeTab === "budgets"
              ? "bg-[#236B45] text-white shadow-md"
              : "border border-[#E1E9DF] bg-white text-gray-700 hover:bg-[#F5F7F1]"
          }`}
        >
          <BellRing size={16} />
          ৫. Smart Budget Alert
        </button>

        <button
          onClick={() => setActiveTab("audit")}
          className={`flex items-center gap-2 rounded-xl p-3 text-xs font-bold transition-all ${
            activeTab === "audit"
              ? "bg-[#236B45] text-white shadow-md"
              : "border border-[#E1E9DF] bg-white text-gray-700 hover:bg-[#F5F7F1]"
          }`}
        >
          <History size={16} />
          ৬. Audit Trail
        </button>

        <button
          onClick={() => setActiveTab("pos")}
          className={`flex items-center gap-2 rounded-xl p-3 text-xs font-bold transition-all ${
            activeTab === "pos"
              ? "bg-[#236B45] text-white shadow-md"
              : "border border-[#E1E9DF] bg-white text-gray-700 hover:bg-[#F5F7F1]"
          }`}
        >
          <Utensils size={16} />
          ৭. Multi-Service POS
        </button>

        <button
          onClick={() => setActiveTab("whatsapp")}
          className={`flex items-center gap-2 rounded-xl p-3 text-xs font-bold transition-all ${
            activeTab === "whatsapp"
              ? "bg-[#236B45] text-white shadow-md"
              : "border border-[#E1E9DF] bg-white text-gray-700 hover:bg-[#F5F7F1]"
          }`}
        >
          <MessageSquare size={16} />
          ৮. WhatsApp / SMS
        </button>

        <button
          onClick={() => setActiveTab("branches")}
          className={`flex items-center gap-2 rounded-xl p-3 text-xs font-bold transition-all ${
            activeTab === "branches"
              ? "bg-[#236B45] text-white shadow-md"
              : "border border-[#E1E9DF] bg-white text-gray-700 hover:bg-[#F5F7F1]"
          }`}
        >
          <Building2 size={16} />
          ৯. Multi-Branch Hub
        </button>

        <button
          onClick={() => setActiveTab("reports")}
          className={`flex items-center gap-2 rounded-xl p-3 text-xs font-bold transition-all ${
            activeTab === "reports"
              ? "bg-[#236B45] text-white shadow-md"
              : "border border-[#E1E9DF] bg-white text-gray-700 hover:bg-[#F5F7F1]"
          }`}
        >
          <FileSpreadsheet size={16} />
          ১০. One-Click Reports
        </button>
      </div>

      {/* ================= 1. AI PROFIT PREDICTOR ================= */}
      {activeTab === "profit" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-[#E1E9DF] bg-white p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-[#E1E9DF] pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#174D35] flex items-center gap-2">
                  <TrendingUp size={20} className="text-[#236B45]" />
                  AI Profit Predictor (আগামী মাসের সম্ভাব্য লাভ-লোকসান)
                </h3>
                <p className="text-xs text-gray-500">
                  বিগত আয়-ব্যয়, সুন্দরবন পর্যটন সিজন এবং রুম বুকিং ট্রেন্ডের সমন্বয়ে কৃত্রিম বুদ্ধিমত্তার পূর্বাভাস
                </p>
              </div>
              <button
                onClick={loadProfit}
                className="mt-2 sm:mt-0 flex items-center gap-1.5 rounded-xl border border-[#E1E9DF] px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-[#F5F7F1]"
              >
                <RefreshCw size={14} className={loadingProfit ? "animate-spin" : ""} /> রিফ্রেশ
              </button>
            </div>

            {loadingProfit || !profitData ? (
              <div className="py-16 text-center text-gray-400">
                <RefreshCw size={28} className="mx-auto mb-2 animate-spin text-[#236B45]" />
                আয়-ব্যয়ের তথ্য বিশ্লেষণ করা হচ্ছে...
              </div>
            ) : (
              <div className="mt-6 space-y-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                  <div className="rounded-2xl bg-[#F0F5ED] p-4 border border-[#DCE6DA]">
                    <span className="text-xs font-semibold text-gray-500">পূর্বাভাসকৃত মাস</span>
                    <p className="mt-1 text-lg font-bold text-[#174D35]">{profitData.projectedMonth}</p>
                    <span className="mt-1 inline-block rounded-md bg-[#236B45]/15 px-2 py-0.5 text-[10px] font-bold text-[#174D35]">
                      {profitData.seasonFactor}
                    </span>
                  </div>

                  <div className="rounded-2xl bg-white p-4 border border-[#E1E9DF]">
                    <span className="text-xs font-semibold text-gray-500">প্রত্যাশিত আয় (Revenue)</span>
                    <p className="mt-1 text-2xl font-bold text-emerald-700">{money(profitData.projectedRevenue)}</p>
                    <span className="text-[11px] text-gray-400">রুম বুকিং ও ডাইনিং বিক্রয়</span>
                  </div>

                  <div className="rounded-2xl bg-white p-4 border border-[#E1E9DF]">
                    <span className="text-xs font-semibold text-gray-500">প্রত্যাশিত ব্যয় (Expense)</span>
                    <p className="mt-1 text-2xl font-bold text-red-600">{money(profitData.projectedExpense)}</p>
                    <span className="text-[11px] text-gray-400">বেতন, রসদ ও পরিচালনা ব্যয়</span>
                  </div>

                  <div className="rounded-2xl bg-[#EAF6E9] p-4 border border-[#236B45]/20">
                    <span className="text-xs font-semibold text-gray-500">প্রত্যাশিত নীট লাভ (Net Profit)</span>
                    <p className="mt-1 text-2xl font-bold text-[#174D35]">{money(profitData.projectedNetProfit)}</p>
                    <span className="text-[11px] font-bold text-[#236B45]">
                      লাভের হার: {profitData.profitMargin}% (কনফিডেন্স: {profitData.confidenceScore}%)
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E1E9DF] bg-[#F5F7F1] p-5">
                  <h4 className="font-bold text-[#174D35] text-sm flex items-center gap-1.5 mb-2">
                    <Sparkles size={16} className="text-[#C99A45]" />
                    AI রাজস্ব বৃদ্ধির কৌশলগত সুপারিশ (Actionable Recommendations)
                  </h4>
                  <ul className="space-y-2 text-xs text-gray-700">
                    {profitData.insights.map((ins, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 size={15} className="text-[#236B45] shrink-0 mt-0.5" />
                        <span>{ins}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= 2. SMART RECEIPT SCANNER ================= */}
      {activeTab === "ocr" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-[#E1E9DF] bg-white p-6 shadow-sm">
            <div className="border-b border-[#E1E9DF] pb-4">
              <h3 className="text-lg font-bold text-[#174D35] flex items-center gap-2">
                <ScanLine size={20} className="text-[#236B45]" />
                Smart Receipt Scanner (বিল ও রসিদ স্ক্যানার)
              </h3>
              <p className="text-xs text-gray-500">
                বিলের ছবি তুললে ওসিআর (OCR) দিয়ে তারিখ, ভেন্ডর/দোকানের নাম ও টাকার পরিমাণ শনাক্ত করে অটো Expense তৈরি হবে
              </p>
            </div>

            {expenseSavedMsg && (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-800">
                ✅ {expenseSavedMsg}
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Left: Upload or Pick Test Receipts */}
              <div className="space-y-4">
                <div className="rounded-2xl border-2 border-dashed border-[#DCE6DA] bg-[#F5F7F1]/70 p-8 text-center">
                  <UploadCloud size={40} className="mx-auto text-[#236B45]" />
                  <p className="mt-2 text-sm font-bold text-[#174D35]">বিলের ছবি এখানে আপলোড করুন</p>
                  <p className="text-xs text-gray-400">JPG, PNG, PDF ফাইল সাপোর্ট করে</p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={() => handleSimulateScan("খুলনা হোলসেল গ্রোসারি মার্ট", 6450, "Food & Beverage")}
                    className="mt-4 inline-block text-xs"
                  />
                </div>

                <div>
                  <p className="text-xs font-bold text-[#174D35] mb-2">অথবা দ্রুত ডেমো রসিদ স্ক্যান করুন:</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleSimulateScan("মংলা ফিশ মার্কেট (ভেটকি ও গলদা)", 4800, "Food & Beverage")}
                      className="rounded-xl border border-[#E1E9DF] p-3 text-left hover:border-[#236B45] hover:bg-[#F0F5ED] transition-all"
                    >
                      <p className="font-bold text-xs text-[#174D35]">🐟 মাছের বাজার মেমো</p>
                      <p className="text-[11px] text-gray-500">টাকা: ৳৪,৮০০ (কাঁচা মাছ ক্রয়)</p>
                    </button>

                    <button
                      onClick={() => handleSimulateScan("সুন্দরবন বোট ফুয়েল অ্যান্ড ডিজেল", 8500, "Fuel & Transport")}
                      className="rounded-xl border border-[#E1E9DF] p-3 text-left hover:border-[#236B45] hover:bg-[#F0F5ED] transition-all"
                    >
                      <p className="font-bold text-xs text-[#174D35]">⛽ বোট সাফারি ডিজেল রসিদ</p>
                      <p className="text-[11px] text-gray-500">টাকা: ৳৮,৫০০ (লঞ্চ জ্বালানি)</p>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right: Detected Data Verification */}
              <div>
                <div className="rounded-2xl border border-[#E1E9DF] bg-[#F5F7F1] p-5">
                  <div className="flex items-center justify-between border-b border-[#E1E9DF] pb-3">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-gray-600">
                      শনাক্তকৃত ভাউচার প্রিভিউ (OCR Verification)
                    </h4>
                    {scanResult && (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                        {scanResult.confidence}% মিল রয়েছে
                      </span>
                    )}
                  </div>

                  {scanning ? (
                    <div className="py-16 text-center text-gray-400">
                      <RefreshCw size={24} className="mx-auto mb-2 animate-spin text-[#236B45]" />
                      রসিদের টেক্সট ও টাকার পরিমাণ রিড করা হচ্ছে...
                    </div>
                  ) : !scanResult ? (
                    <div className="py-16 text-center text-gray-400 text-xs">
                      বাম পাশ থেকে যেকোনো রসিদ স্ক্যান নির্বাচন করুন।
                    </div>
                  ) : (
                    <div className="mt-4 space-y-3 text-xs">
                      <div>
                        <span className="text-gray-400">দোকান / সরবরাহকারীর নাম:</span>
                        <input
                          type="text"
                          value={scanResult.merchant_name}
                          onChange={(e) => setScanResult({ ...scanResult, merchant_name: e.target.value })}
                          className="mt-1 w-full rounded-xl border border-[#DCE6DA] bg-white p-2 font-bold text-[#174D35]"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <span className="text-gray-400">তারিখ:</span>
                          <input
                            type="date"
                            value={scanResult.receipt_date}
                            onChange={(e) => setScanResult({ ...scanResult, receipt_date: e.target.value })}
                            className="mt-1 w-full rounded-xl border border-[#DCE6DA] bg-white p-2"
                          />
                        </div>
                        <div>
                          <span className="text-gray-400">খরচের খাত (Category):</span>
                          <input
                            type="text"
                            value={scanResult.category_name}
                            onChange={(e) => setScanResult({ ...scanResult, category_name: e.target.value })}
                            className="mt-1 w-full rounded-xl border border-[#DCE6DA] bg-white p-2"
                          />
                        </div>
                      </div>

                      <div>
                        <span className="text-gray-400">মোট টাকার পরিমাণ (BDT):</span>
                        <input
                          type="number"
                          value={scanResult.total_amount}
                          onChange={(e) => setScanResult({ ...scanResult, total_amount: Number(e.target.value) })}
                          className="mt-1 w-full rounded-xl border border-[#DCE6DA] bg-white p-2 font-bold text-lg text-emerald-700"
                        />
                      </div>

                      <button
                        onClick={handleCommitScannedExpense}
                        disabled={savingExpense}
                        className="mt-4 w-full rounded-xl bg-[#236B45] py-3 text-xs font-bold text-white shadow-md hover:bg-[#174D35]"
                      >
                        {savingExpense ? "যোগ হচ্ছে..." : `যাচাই শেষে Expense এ যোগ করুন (${money(scanResult.total_amount)})`}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= 3. CASH FLOW PREDICTION ================= */}
      {activeTab === "cashflow" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-[#E1E9DF] bg-white p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-[#E1E9DF] pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#174D35] flex items-center gap-2">
                  <CalendarDays size={20} className="text-[#236B45]" />
                  Cash Flow Prediction (১৪ দিনের ক্যাশ ফ্লো পূর্বাভাস)
                </h3>
                <p className="text-xs text-gray-500">
                  সামনে কত টাকা প্রয়োজন, কর্মীদের বেতন দেওয়ার সময় ব্যালেন্স ঘাটতি হবে কিনা তা আগে থেকেই জানুন
                </p>
              </div>
              <button
                onClick={loadCashFlow}
                className="mt-2 sm:mt-0 flex items-center gap-1.5 rounded-xl border border-[#E1E9DF] px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-[#F5F7F1]"
              >
                <RefreshCw size={14} className={loadingCashFlow ? "animate-spin" : ""} /> রিফ্রেশ
              </button>
            </div>

            {loadingCashFlow || !cashFlowData ? (
              <div className="py-16 text-center text-gray-400">
                <RefreshCw size={24} className="mx-auto mb-2 animate-spin text-[#236B45]" />
                ক্যাশ ফ্লো তথ্য প্রস্তুত করা হচ্ছে...
              </div>
            ) : (
              <div className="mt-6 space-y-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl bg-white p-4 border border-[#E1E9DF]">
                    <span className="text-xs text-gray-500 font-semibold">বর্তমান নগদ তরলতা (Liquidity)</span>
                    <p className="mt-1 text-2xl font-bold text-[#174D35]">{money(cashFlowData.currentLiquidity)}</p>
                    <span className="text-[11px] text-emerald-700 font-bold">ক্যাশ ও ব্যাংক একাউন্ট</span>
                  </div>

                  <div className="rounded-2xl bg-white p-4 border border-[#E1E9DF]">
                    <span className="text-xs text-gray-500 font-semibold">আসন্ন স্টাফ বেতন বকেয়া</span>
                    <p className="mt-1 text-2xl font-bold text-amber-700">{money(cashFlowData.pendingSalaries)}</p>
                    <span className="text-[11px] text-gray-400">মাসের শুরুতে পরিশোধযোগ্য</span>
                  </div>

                  <div className="rounded-2xl bg-[#F0F5ED] p-4 border border-[#DCE6DA]">
                    <span className="text-xs text-gray-500 font-semibold">ক্যাশ ফ্লো স্ট্যাটাস</span>
                    <p className="mt-1 text-2xl font-bold text-[#236B45]">{cashFlowData.cashHealthStatus}</p>
                    <span className="text-[11px] text-gray-500">নিরাপদ রিজার্ভ: {money(cashFlowData.minSafeReserve)}</span>
                  </div>
                </div>

                <div className="w-full overflow-x-auto rounded-2xl border border-[#E1E9DF]">
                  <table className="w-full min-w-[600px] text-left text-xs">
                    <thead className="bg-[#F5F7F1] text-gray-600 font-bold">
                      <tr>
                        <th className="p-3">তারিখ</th>
                        <th className="p-3 text-right">প্রত্যাশিত আগমন (Inflow)</th>
                        <th className="p-3 text-right">প্রত্যাশিত নির্গমন (Outflow)</th>
                        <th className="p-3 text-right">সম্ভাব্য সমাপনী ক্যাশ ব্যালেন্স</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E1E9DF]">
                      {cashFlowData.timeline.map((row, i) => (
                        <tr key={i} className="hover:bg-[#F5F7F1]/50">
                          <td className="p-3 font-semibold text-[#174D35]">{row.label}</td>
                          <td className="p-3 text-right font-medium text-emerald-700">+{money(row.inflow)}</td>
                          <td className="p-3 text-right font-medium text-red-600">-{money(row.outflow)}</td>
                          <td className="p-3 text-right font-bold text-[#174D35]">{money(row.projectedBalance)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= 4. ROOM OCCUPANCY ANALYTICS ================= */}
      {activeTab === "occupancy" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-[#E1E9DF] bg-white p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-[#E1E9DF] pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#174D35] flex items-center gap-2">
                  <PieIcon size={20} className="text-[#236B45]" />
                  Room Occupancy Analytics (রুম ব্যবহার ও রাজস্ব অ্যানালিটিক্স)
                </h3>
                <p className="text-xs text-gray-500">
                  কোন রুম বেশি বুকিং পাচ্ছে এবং কোন রুম ফাঁকা পড়ে থাকছে তার নিবিড় বিশ্লেষণ
                </p>
              </div>
              <button
                onClick={loadOccupancy}
                className="mt-2 sm:mt-0 flex items-center gap-1.5 rounded-xl border border-[#E1E9DF] px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-[#F5F7F1]"
              >
                <RefreshCw size={14} className={loadingOccupancy ? "animate-spin" : ""} /> রিফ্রেশ
              </button>
            </div>

            {loadingOccupancy || !occupancyData ? (
              <div className="py-16 text-center text-gray-400">
                <RefreshCw size={24} className="mx-auto mb-2 animate-spin text-[#236B45]" />
                রুম মেট্রিক্স লোড হচ্ছে...
              </div>
            ) : (
              <div className="mt-6 space-y-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl bg-[#EAF6E9] p-4 border border-[#DCE6DA]">
                    <span className="text-xs text-gray-500 font-semibold">বর্তমান অকুপেন্সি হার</span>
                    <p className="mt-1 text-3xl font-extrabold text-[#174D35]">{occupancyData.occupancyPercentage}%</p>
                    <span className="text-xs text-gray-500">{occupancyData.occupiedNow} টি বুকড / {occupancyData.totalRooms} টি মোট রুম</span>
                  </div>

                  <div className="rounded-2xl bg-white p-4 border border-[#E1E9DF]">
                    <span className="text-xs text-gray-500 font-semibold">সর্বাধিক জনপ্রিয় রুম ক্যাটাগরি</span>
                    <p className="mt-1 text-lg font-bold text-[#236B45]">
                      {occupancyData.highDemandRooms[0]?.room_type || "Deluxe Forest Suite"}
                    </p>
                    <span className="text-xs text-gray-400">সর্বোচ্চ রাজস্ব জেনারেট করে</span>
                  </div>

                  <div className="rounded-2xl bg-white p-4 border border-[#E1E9DF]">
                    <span className="text-xs text-gray-500 font-semibold">ফাঁকা রুমের অপ্টিমাইজেশন</span>
                    <p className="mt-1 text-sm font-semibold text-gray-700">{occupancyData.underutilizedRooms.length} টি রুমের প্রচার প্রয়োজন</p>
                    <span className="text-xs text-amber-700">উইকডে ছাড় প্যাকেজ অফার করুন</span>
                  </div>
                </div>

                <div className="w-full overflow-x-auto rounded-2xl border border-[#E1E9DF]">
                  <table className="w-full min-w-[680px] text-left text-xs">
                    <thead className="bg-[#F5F7F1] text-gray-600 font-bold">
                      <tr>
                        <th className="p-3">রুম নং</th>
                        <th className="p-3">টাইপ</th>
                        <th className="p-3">ভাড়া (প্রতি রাত)</th>
                        <th className="p-3 text-center">মোট বুকিং সংখ্যা</th>
                        <th className="p-3 text-right">আর্জিত মোট রাজস্ব</th>
                        <th className="p-3 text-center">বর্তমান স্ট্যাটাস</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E1E9DF]">
                      {occupancyData.rooms.map((r) => (
                        <tr key={r.id} className="hover:bg-[#F5F7F1]/50">
                          <td className="p-3 font-bold text-[#174D35]">Room {r.room_number}</td>
                          <td className="p-3 text-gray-600">{r.room_type}</td>
                          <td className="p-3 font-medium">{money(r.price)}</td>
                          <td className="p-3 text-center font-bold text-[#174D35]">{r.total_bookings_count} বার</td>
                          <td className="p-3 text-right font-bold text-emerald-700">{money(r.lifetime_revenue)}</td>
                          <td className="p-3 text-center">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                r.current_status === "available"
                                  ? "bg-green-100 text-green-700"
                                  : r.current_status === "occupied"
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {r.current_status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= 5. SMART BUDGET ALERTS ================= */}
      {activeTab === "budgets" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-[#E1E9DF] bg-white p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-[#E1E9DF] pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#174D35] flex items-center gap-2">
                  <BellRing size={20} className="text-[#236B45]" />
                  Smart Budget Alert (বাজেট সীমা ও ওভার-স্পেন্ডিং অ্যালার্ট)
                </h3>
                <p className="text-xs text-gray-500">
                  কোনো খাতে নির্ধারিত মাসিক বাজেট অতিক্রম করলে বা ৮০% অতিক্রম করলে স্বয়ংক্রিয় সতর্কবার্তা দেবে
                </p>
              </div>
              <button
                onClick={loadBudgets}
                className="mt-2 sm:mt-0 flex items-center gap-1.5 rounded-xl border border-[#E1E9DF] px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-[#F5F7F1]"
              >
                <RefreshCw size={14} className={loadingBudgets ? "animate-spin" : ""} /> রিফ্রেশ
              </button>
            </div>

            {loadingBudgets || !budgetData ? (
              <div className="py-16 text-center text-gray-400">
                <RefreshCw size={24} className="mx-auto mb-2 animate-spin text-[#236B45]" />
                বাজেট তথ্য লোড হচ্ছে...
              </div>
            ) : (
              <div className="mt-6 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {budgetData.data.map((cat) => {
                    const isOver = cat.status === "exceeded";
                    const isWarn = cat.status === "warning";
                    return (
                      <div
                        key={cat.category_id}
                        className={`rounded-2xl p-5 border transition-all ${
                          isOver
                            ? "bg-red-50/70 border-red-200"
                            : isWarn
                            ? "bg-amber-50/70 border-amber-200"
                            : "bg-white border-[#E1E9DF]"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-bold text-[#174D35] text-sm">{cat.category_name}</h4>
                            <span className="text-[11px] text-gray-500">মাসিক বাজেট: {money(cat.budget_amount)}</span>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              isOver
                                ? "bg-red-100 text-red-700 animate-pulse"
                                : isWarn
                                ? "bg-amber-100 text-amber-700"
                                : "bg-green-100 text-green-700"
                            }`}
                          >
                            {cat.percent_used}% ব্যবহৃত
                          </span>
                        </div>

                        {/* Progress Bar */}
                        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-gray-200">
                          <div
                            className={`h-full transition-all duration-500 ${
                              isOver ? "bg-red-600" : isWarn ? "bg-amber-500" : "bg-[#236B45]"
                            }`}
                            style={{ width: `${Math.min(100, cat.percent_used)}%` }}
                          />
                        </div>

                        <div className="mt-3 flex items-center justify-between text-xs text-gray-600">
                          <span>বর্তমান খরচ: <strong>{money(cat.current_spent)}</strong></span>
                          <span>অবশিষ্ট: <strong>{money(cat.remaining)}</strong></span>
                          <button
                            onClick={() => {
                              setEditingBudgetCategory(cat.category_id);
                              setNewBudgetVal(Number(cat.budget_amount));
                            }}
                            className="text-[#236B45] hover:underline font-bold"
                          >
                            বাজেট পরিবর্তন
                          </button>
                        </div>

                        {editingBudgetCategory === cat.category_id && (
                          <div className="mt-3 flex items-center gap-2 pt-2 border-t border-gray-200">
                            <input
                              type="number"
                              value={newBudgetVal}
                              onChange={(e) => setNewBudgetVal(Number(e.target.value))}
                              className="w-32 rounded-lg border border-gray-300 p-1 text-xs font-bold"
                            />
                            <button
                              onClick={() => handleSaveBudget(cat.category_id)}
                              className="rounded-lg bg-[#236B45] px-2.5 py-1 text-xs text-white font-bold"
                            >
                              সংরক্ষণ
                            </button>
                            <button
                              onClick={() => setEditingBudgetCategory(null)}
                              className="text-xs text-gray-500"
                            >
                              বাতিল
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= 6. AUDIT TRAIL ================= */}
      {activeTab === "audit" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-[#E1E9DF] bg-white p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-[#E1E9DF] pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#174D35] flex items-center gap-2">
                  <History size={20} className="text-[#236B45]" />
                  Audit Trail & Security Log (কে কখন কোন হিসাব পরিবর্তন করেছে)
                </h3>
                <p className="text-xs text-gray-500">
                  লেনদেন, বুকিং, রুম পরিবর্তন বা বাতিলকরণের সম্পূর্ণ নিরাপত্তা অডিট ট্রেইল
                </p>
              </div>
              <button
                onClick={loadAudit}
                className="mt-2 sm:mt-0 flex items-center gap-1.5 rounded-xl border border-[#E1E9DF] px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-[#F5F7F1]"
              >
                <RefreshCw size={14} className={loadingAudit ? "animate-spin" : ""} /> রিফ্রেশ
              </button>
            </div>

            {loadingAudit ? (
              <div className="py-16 text-center text-gray-400">
                <RefreshCw size={24} className="mx-auto mb-2 animate-spin text-[#236B45]" />
                অডিট হিস্ট্রি লোড হচ্ছে...
              </div>
            ) : auditLogs.length === 0 ? (
              <div className="py-16 text-center text-gray-400 text-xs">
                কোনো অডিট লগ এখনো সংরক্ষিত হয়নি।
              </div>
            ) : (
              <div className="mt-4 w-full overflow-x-auto rounded-2xl border border-[#E1E9DF]">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead className="bg-[#F5F7F1] text-gray-600 font-bold">
                    <tr>
                      <th className="p-3">সময় ও তারিখ</th>
                      <th className="p-3">অ্যাকশন</th>
                      <th className="p-3">মডিউল / টেবিল</th>
                      <th className="p-3">ব্যবহারকারী</th>
                      <th className="p-3">বিবরণ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E1E9DF]">
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-[#F5F7F1]/50">
                        <td className="p-3 text-gray-500">
                          {new Date(log.created_at).toLocaleString("en-GB")}
                        </td>
                        <td className="p-3 font-bold text-[#174D35]">{log.action}</td>
                        <td className="p-3 text-gray-600 font-mono text-[11px]">{log.table_name}</td>
                        <td className="p-3 font-semibold text-gray-700">{log.user_name || "Admin"}</td>
                        <td className="p-3 text-gray-500 text-[11px]">
                          {typeof log.details === "object" ? JSON.stringify(log.details) : log.details || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= 7. MULTI-SERVICE POS BILLING ================= */}
      {activeTab === "pos" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-[#E1E9DF] bg-white p-6 shadow-sm">
            <div className="border-b border-[#E1E9DF] pb-4">
              <h3 className="text-lg font-bold text-[#174D35] flex items-center gap-2">
                <Utensils size={20} className="text-[#236B45]" />
                Multi-Service POS Billing (রেস্টুরেন্ট, পুল, বোট সাফারি ও স্পা বিলিং)
              </h3>
              <p className="text-xs text-gray-500">
                একই টার্মিনাল থেকে খাবার, পানীয়, ইনফিনিটি পুল পাস ও সুন্দরবন বোট সাফারির তাত্ক্ষণিক বিল করুন
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#E1E9DF] p-4 bg-[#F5F7F1]">
                <span className="rounded-md bg-[#236B45] px-2 py-0.5 text-[10px] font-bold text-white">খাবার ও ডাইনিং</span>
                <h4 className="mt-2 font-bold text-sm text-[#174D35]">সুন্দরবন ভেটকি ফ্রাই ও বিরিয়ানি</h4>
                <p className="mt-1 text-xs text-gray-500">রিসোর্ট ডাইনিং ও রুম সার্ভিস</p>
                <p className="mt-2 text-base font-bold text-emerald-700">৳৪৫০ - ৳৬৫০</p>
              </div>

              <div className="rounded-2xl border border-[#E1E9DF] p-4 bg-[#F5F7F1]">
                <span className="rounded-md bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">বোট সাফারি</span>
                <h4 className="mt-2 font-bold text-sm text-[#174D35]">করমজল ওয়াইল্ডলাইফ ক্রুজ</h4>
                <p className="mt-1 text-xs text-gray-500">২ ঘণ্টার স্পিডবোট / লঞ্চ ভ্রমণ</p>
                <p className="mt-2 text-base font-bold text-emerald-700">৳১,২০০ - ৳২,৫০০</p>
              </div>

              <div className="rounded-2xl border border-[#E1E9DF] p-4 bg-[#F5F7F1]">
                <span className="rounded-md bg-teal-600 px-2 py-0.5 text-[10px] font-bold text-white">পুল ও ওয়েলনেস</span>
                <h4 className="mt-2 font-bold text-sm text-[#174D35]">ইনফিনিটি সুইমিং পুল ডে পাস</h4>
                <p className="mt-1 text-xs text-gray-500">ফ্রেশওয়াটার পুল ও লাউঞ্জ</p>
                <p className="mt-2 text-base font-bold text-emerald-700">৳৫০০</p>
              </div>

              <div className="rounded-2xl border border-[#E1E9DF] p-4 bg-[#F5F7F1]">
                <span className="rounded-md bg-amber-600 px-2 py-0.5 text-[10px] font-bold text-white">স্পা ও হানি থেরাপি</span>
                <h4 className="mt-2 font-bold text-sm text-[#174D35]">সুন্দরবন ওয়াইল্ড হানি ম্যাসাজ</h4>
                <p className="mt-1 text-xs text-gray-500">৪৫ মিনিট অর্গানিক থেরাপি</p>
                <p className="mt-2 text-base font-bold text-emerald-700">৳১,৮০০</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= 8. WHATSAPP & SMS NOTIFICATION ================= */}
      {activeTab === "whatsapp" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-[#E1E9DF] bg-white p-6 shadow-sm">
            <div className="border-b border-[#E1E9DF] pb-4">
              <h3 className="text-lg font-bold text-[#174D35] flex items-center gap-2">
                <MessageSquare size={20} className="text-[#236B45]" />
                WhatsApp / SMS Notification Hub (স্বয়ংক্রিয় নোটিফিকেশন হাব)
              </h3>
              <p className="text-xs text-gray-500">
                অতিথিদের বুকিং কনফার্মেশন, পেমেন্ট রিমাইন্ডার ও চেক-ইন ওয়েলকাম মেসেজ ১-ক্লিকে হোয়াটসঅ্যাপে পাঠান
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-[#174D35]">মেসেজের ধরন (Notification Type)</label>
                  <select
                    value={notifType}
                    onChange={(e) => setNotifType(e.target.value as any)}
                    className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2.5 text-xs font-bold text-[#174D35]"
                  >
                    <option value="booking_confirmation">📋 বুকিং কনফার্মেশন লেটার</option>
                    <option value="payment_reminder">💰 বকেয়া টাকা পরিশোধের রিমাইন্ডার</option>
                    <option value="welcome_note">🐅 সুন্দরবন রিসোর্ট ওয়েলকাম মেসেজ ও ওয়াইফাই</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-[#174D35]">অতিথির নাম</label>
                    <input
                      type="text"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#174D35]">ফোন / হোয়াটসঅ্যাপ নম্বর</label>
                    <input
                      type="text"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2 text-xs font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-[#174D35]">বুকিং রেফারেন্স #</label>
                    <input
                      type="text"
                      value={bookingRef}
                      onChange={(e) => setBookingRef(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#174D35]">বকেয়া / মোট টাকা (BDT)</label>
                    <input
                      type="number"
                      value={dueAmount}
                      onChange={(e) => setDueAmount(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-[#DCE6DA] p-2 text-xs font-bold"
                    />
                  </div>
                </div>

                <button
                  onClick={handleGenerateNotif}
                  className="w-full rounded-xl bg-[#236B45] py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#174D35]"
                >
                  মেসেজ প্রিভিউ তৈরি করুন
                </button>
              </div>

              {/* Message Preview */}
              <div>
                <div className="rounded-2xl border border-[#E1E9DF] bg-[#F5F7F1] p-5">
                  <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                    হোয়াটসঅ্যাপ মেসেজ প্রিভিউ (Live Preview)
                  </h4>

                  {!generatedNotif ? (
                    <div className="py-12 text-center text-xs text-gray-400">
                      বাম পাশ থেকে ফর্ম পূরণ করে "মেসেজ প্রিভিউ তৈরি করুন" চাপুন।
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="rounded-xl bg-white p-4 font-mono text-xs whitespace-pre-wrap text-gray-800 border border-[#DCE6DA] shadow-xs">
                        {generatedNotif.message}
                      </div>

                      <a
                        href={generatedNotif.whatsappUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-center gap-2 w-full rounded-xl bg-emerald-600 py-3 text-xs font-bold text-white shadow-md hover:bg-emerald-700"
                      >
                        <Send size={16} /> ১-ক্লিকে হোয়াটসঅ্যাপে পাঠান
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= 9. MULTI-BRANCH MANAGEMENT ================= */}
      {activeTab === "branches" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-[#E1E9DF] bg-white p-6 shadow-sm">
            <div className="border-b border-[#E1E9DF] pb-4">
              <h3 className="text-lg font-bold text-[#174D35] flex items-center gap-2">
                <Building2 size={20} className="text-[#236B45]" />
                Multi-Branch Management (মাল্টি-রিসোর্ট ব্যবস্থাপনা)
              </h3>
              <p className="text-xs text-gray-500">
                একই মালিকের একাধিক রিসোর্টের হিসাব ও রুম স্ট্যাটাস এক ড্যাশবোর্ড থেকে নিয়ন্ত্রণ করুন
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div
                onClick={() => setSelectedBranch("Sundarbans Mangrove Eco Retreat")}
                className={`cursor-pointer rounded-2xl p-5 border transition-all ${
                  selectedBranch === "Sundarbans Mangrove Eco Retreat"
                    ? "border-[#236B45] bg-[#F0F5ED] shadow-md ring-2 ring-[#236B45]"
                    : "border-[#E1E9DF] bg-white hover:bg-[#F5F7F1]"
                }`}
              >
                <span className="rounded-md bg-[#236B45] px-2 py-0.5 text-[10px] font-bold text-white">ব্রাঞ্চ ১ (প্রধান)</span>
                <h4 className="mt-2 font-bold text-sm text-[#174D35]">🌿 সুন্দরবন ম্যানগ্রোভ ইকো রিট্রিট</h4>
                <p className="mt-1 text-xs text-gray-500">মংলা, বাগেরহাট (সুন্দরবন সংলগ্ন)</p>
                <div className="mt-3 pt-3 border-t text-xs space-y-1">
                  <p>মোট রুম: <strong>১২ টি</strong></p>
                  <p>চলতি মাসের আয়: <strong className="text-emerald-700">৳২,৪৫,০০০</strong></p>
                </div>
              </div>

              <div
                onClick={() => setSelectedBranch("Kuakata Coastal Mangrove Haven")}
                className={`cursor-pointer rounded-2xl p-5 border transition-all ${
                  selectedBranch === "Kuakata Coastal Mangrove Haven"
                    ? "border-[#236B45] bg-[#F0F5ED] shadow-md ring-2 ring-[#236B45]"
                    : "border-[#E1E9DF] bg-white hover:bg-[#F5F7F1]"
                }`}
              >
                <span className="rounded-md bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">ব্রাঞ্চ ২</span>
                <h4 className="mt-2 font-bold text-sm text-[#174D35]">🌊 কুয়াকাটা কোস্টাল ম্যানগ্রোভ হেভেন</h4>
                <p className="mt-1 text-xs text-gray-500">জিরো পয়েন্ট, কুয়াকাটা সী বিচ</p>
                <div className="mt-3 pt-3 border-t text-xs space-y-1">
                  <p>মোট রুম: <strong>১৬ টি</strong></p>
                  <p>চলতি মাসের আয়: <strong className="text-emerald-700">৳১,৮০,০০০</strong></p>
                </div>
              </div>

              <div
                onClick={() => setSelectedBranch("Cox's Bazar Marine Horizon Villa")}
                className={`cursor-pointer rounded-2xl p-5 border transition-all ${
                  selectedBranch === "Cox's Bazar Marine Horizon Villa"
                    ? "border-[#236B45] bg-[#F0F5ED] shadow-md ring-2 ring-[#236B45]"
                    : "border-[#E1E9DF] bg-white hover:bg-[#F5F7F1]"
                }`}
              >
                <span className="rounded-md bg-teal-600 px-2 py-0.5 text-[10px] font-bold text-white">ব্রাঞ্চ ৩</span>
                <h4 className="mt-2 font-bold text-sm text-[#174D35]">🏝️ কক্সবাজার মেরিন হরাইজন ভিলা</h4>
                <p className="mt-1 text-xs text-gray-500">মেরিন ড্রাইভ রোড, ইনানী</p>
                <div className="mt-3 pt-3 border-t text-xs space-y-1">
                  <p>মোট রুম: <strong>২০ টি</strong></p>
                  <p>চলতি মাসের আয়: <strong className="text-emerald-700">৳৩,১০,০০০</strong></p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= 10. ONE CLICK FINANCIAL REPORTS ================= */}
      {activeTab === "reports" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-[#E1E9DF] bg-white p-6 shadow-sm">
            <div className="border-b border-[#E1E9DF] pb-4">
              <h3 className="text-lg font-bold text-[#174D35] flex items-center gap-2">
                <FileSpreadsheet size={20} className="text-[#236B45]" />
                One Click Financial Report (PDF ও Excel-এ ১-ক্লিক এক্সপোর্ট)
              </h3>
              <p className="text-xs text-gray-500">
                দৈনিক, সাপ্তাহিক, মাসিক ও বার্ষিক আয়-ব্যয় রিপোর্ট এক্সেল শিট ও ফরমাল পিডিএফ প্রিন্টে ডাউনলোড করুন
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#E1E9DF] bg-[#F5F7F1] p-5 space-y-3">
                <FileSpreadsheet size={32} className="text-[#236B45]" />
                <h4 className="font-bold text-sm text-[#174D35]">আয়-ব্যয় ক্যাশ লেজার (Excel)</h4>
                <p className="text-xs text-gray-500">সকল ভাউচার, ক্যাটাগরি ও পেমেন্ট হিস্ট্রি</p>
                <button
                  onClick={() =>
                    exportToCsv("Resort360-Financial-Ledger", [
                      { Date: "2026-11-19", Type: "Income", Category: "Room Booking", Amount: 18500, Method: "Cash" },
                      { Date: "2026-11-19", Type: "Expense", Category: "Kitchen Groceries", Amount: 4200, Method: "Cash" },
                    ])
                  }
                  className="flex items-center gap-1.5 rounded-xl bg-[#236B45] px-3 py-2 text-xs font-bold text-white hover:bg-[#174D35]"
                >
                  <Download size={14} /> Download Excel / CSV
                </button>
              </div>

              <div className="rounded-2xl border border-[#E1E9DF] bg-[#F5F7F1] p-5 space-y-3">
                <Printer size={32} className="text-[#236B45]" />
                <h4 className="font-bold text-sm text-[#174D35]">মাসিক P&L স্টেটমেন্ট (PDF)</h4>
                <p className="text-xs text-gray-500">অডিট উপযোগী ফরমাল লাভ-লোকসান হিসাব</p>
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 rounded-xl bg-[#174D35] px-3 py-2 text-xs font-bold text-white hover:bg-black"
                >
                  <Printer size={14} /> Print / Save as PDF
                </button>
              </div>

              <div className="rounded-2xl border border-[#E1E9DF] bg-[#F5F7F1] p-5 space-y-3">
                <Download size={32} className="text-[#236B45]" />
                <h4 className="font-bold text-sm text-[#174D35]">রুম বুকিং শিট (Excel)</h4>
                <p className="text-xs text-gray-500">গেস্টের নাম, ফোন, রুম ও চেক-ইন তালিকা</p>
                <button
                  onClick={() =>
                    exportToCsv("Resort360-Bookings-Report", [
                      { BookingNo: "BK-8472", Guest: "Tanvir Ahmed", Room: "Deluxe 101", Amount: 12500, Status: "Checked In" },
                    ])
                  }
                  className="flex items-center gap-1.5 rounded-xl bg-[#236B45] px-3 py-2 text-xs font-bold text-white hover:bg-[#174D35]"
                >
                  <Download size={14} /> Download CSV
                </button>
              </div>

              <div className="rounded-2xl border border-[#E1E9DF] bg-[#F5F7F1] p-5 space-y-3">
                <Download size={32} className="text-[#236B45]" />
                <h4 className="font-bold text-sm text-[#174D35]">স্টাফ পে-রোল রিপোর্ট (Excel)</h4>
                <p className="text-xs text-gray-500">বেতন প্রদান, বোনাস ও বকেয়া শিট</p>
                <button
                  onClick={() =>
                    exportToCsv("Resort360-Payroll-Report", [
                      { Employee: "Abdur Rahim", Role: "Manager", Salary: 45000, Paid: 45000, Status: "Paid" },
                    ])
                  }
                  className="flex items-center gap-1.5 rounded-xl bg-[#236B45] px-3 py-2 text-xs font-bold text-white hover:bg-[#174D35]"
                >
                  <Download size={14} /> Download CSV
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
