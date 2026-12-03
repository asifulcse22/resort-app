
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Wallet,
  Receipt,
  CalendarDays,
  BedDouble,
  Users,
  Utensils,
  ChartNoAxesCombined,
  Bell,
  TreePine,
  Waves,
  Leaf,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Briefcase,
  Boxes,
  Truck,
  Sparkles,
  Smartphone,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";
import { Calculator } from "lucide-react";

import Login from "./pages/Auth/Login";
import RoomsPage from "./pages/Rooms/RoomsPage";
import IncomePage from "./pages/Income/IncomePage";
import ExpensePage from "./pages/Expense/ExpensePage";
import AccountingPage from "./pages/Accounting/AccountingPage";
import BookingsPage from "./pages/Bookings/BookingsPage";
import CustomersPage from "./pages/Customers/CustomersPage";
import StaffPage from "./pages/Staff/StaffPage";
import InventoryPage from "./pages/Inventory/InventoryPage";
import POSPage from "./pages/POS/POSPage";
import SuppliersPage from "./pages/Suppliers/SuppliersPage";
import ReportsPage from "./pages/Reports/ReportsPage";
import GeminiAIPage from "./pages/AI/GeminiAIPage";
import MobilePage from "./pages/Mobile/MobilePage";
import SmartFeaturesPage from "./pages/SmartFeatures/SmartFeaturesPage";
import sundarbansHero from "./assets/sundarbans-hero.webp";

import {
  getCurrentUser,
  logoutUser,
  API_URL,
  safeFetchJson,
  type User,
} from "./services/api";

interface DashboardData {
  todayIncome: number;
  todayExpenses: number;
  availableRooms: number;
  totalRooms: number;
  totalGuests: number;
}

interface MenuItem {
  name: string;
  icon: LucideIcon;
}

const menuItems: MenuItem[] = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Income Management", icon: Wallet },
  { name: "Expense Management", icon: Receipt },
  { name: "Accounting", icon: Calculator },
  { name: "Room Bookings", icon: CalendarDays },
  { name: "Room Management", icon: BedDouble },
  { name: "Guests & Customers", icon: Users },
  { name: "Staff & Payroll", icon: Briefcase },
  { name: "Inventory Management", icon: Boxes },
  { name: "Restaurant & POS", icon: Utensils },
  { name: "Suppliers & Vendors", icon: Truck },
  { name: "Reports & Analytics", icon: ChartNoAxesCombined },
  { name: "Gemini AI Assistant", icon: Sparkles },
  { name: "১০টি ইউনিক ফিচার", icon: Sparkles },
  { name: "Android App / APK", icon: Smartphone },
];

const defaultDashboard: DashboardData = {
  todayIncome: 0,
  todayExpenses: 0,
  availableRooms: 0,
  totalRooms: 0,
  totalGuests: 0,
};

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-BD", {
    maximumFractionDigits: 0,
  }).format(amount);
}

function Dashboard({
  user,
  onLogout,
}: {
  user: User;
  onLogout: () => void;
}) {
  const [selectedPage, setSelectedPage] = useState("Dashboard");
  const [dashboard, setDashboard] =
    useState<DashboardData>(defaultDashboard);

  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [dashboardError, setDashboardError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  async function loadDashboard() {
    try {
      setLoadingDashboard(true);
      setDashboardError("");

      const token = sessionStorage.getItem("resort360_token");

      if (!token) {
        throw new Error("Please login again.");
      }

      const response = await fetch(`${API_URL}/dashboard`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await safeFetchJson<{ success: boolean; data: any; message?: string }>(
        response,
        "Dashboard loading failed"
      );

      setDashboard({
        todayIncome: Number(result.data.todayIncome || 0),
        todayExpenses: Number(result.data.todayExpenses || 0),
        availableRooms: Number(result.data.availableRooms || 0),
        totalRooms: Number(result.data.totalRooms || 0),
        totalGuests: Number(result.data.totalGuests || 0),
      });
    } catch (error) {
      setDashboardError(
        error instanceof Error
          ? error.message
          : "Unable to load dashboard"
      );
    } finally {
      setLoadingDashboard(false);
    }
  }

  useEffect(() => {
    if (selectedPage === "Dashboard") {
      loadDashboard();
    }
  }, [selectedPage]);

  function navigateTo(page: string) {
    setSelectedPage(page);
    setSidebarOpen(false);
  }

  const stats = [
    {
      title: "Today's Income",
      value: `৳ ${formatCurrency(dashboard.todayIncome)}`,
      subtitle: "আজকের মোট আয়",
      icon: Wallet,
      color: "text-[#007B50]",
      iconBg: "bg-[#EAF6E9]",
      arrow: ArrowUpRight,
      arrowColor: "text-green-600",
    },
    {
      title: "Today's Expenses",
      value: `৳ ${formatCurrency(dashboard.todayExpenses)}`,
      subtitle: "আজকের মোট খরচ",
      icon: Receipt,
      color: "text-[#007B50]",
      iconBg: "bg-[#EAF6E9]",
      arrow: ArrowDownRight,
      arrowColor: "text-orange-600",
    },
    {
      title: "Available Rooms",
      value: String(dashboard.availableRooms),
      subtitle: `মোট ${dashboard.totalRooms} টি রুম`,
      icon: BedDouble,
      color: "text-[#007B50]",
      iconBg: "bg-[#EAF6E9]",
      arrow: ArrowUpRight,
      arrowColor: "text-green-600",
    },
    {
      title: "Total Guests",
      value: String(dashboard.totalGuests),
      subtitle: "আজকের অতিথি",
      icon: Users,
      color: "text-[#007B50]",
      iconBg: "bg-[#EAF6E9]",
      arrow: ArrowUpRight,
      arrowColor: "text-green-600",
    },
  ];

  function renderDashboard() {
    return (
      <div className="space-y-6 p-3.5 sm:p-6 md:p-8 max-w-full min-w-0">
        {/* Welcome Banner */}

        <section
          className="relative isolate overflow-hidden rounded-2xl bg-[#174D35] px-6 py-8 text-white shadow-sm md:px-8 md:py-9"
          style={{
            backgroundImage: `linear-gradient(90deg, rgba(12,55,37,.92) 0%, rgba(23,77,53,.78) 48%, rgba(23,77,53,.18) 100%), url(${sundarbansHero})`,
            backgroundSize: "cover",
            backgroundPosition: "center 52%",
          }}
        >
          <div className="relative z-10 max-w-2xl">
            <div className="mb-3 flex items-center gap-2 text-sm text-green-50">
              <Waves size={18} />
              Sundarbans, Bangladesh
            </div>

            <h1 className="text-2xl font-bold md:text-3xl">
              Welcome to Resort360
            </h1>

            <p className="mt-2 text-base font-medium text-green-50">
              Where Nature Meets Hospitality
            </p>

            <p className="mt-4 max-w-xl text-sm leading-6 text-green-50">
              Manage your resort operations, bookings, income and
              expenses from one simple dashboard.
            </p>
          </div>

          <TreePine
            size={155}
            strokeWidth={1.5}
            className="absolute -bottom-7 right-7 text-white/15 md:right-10"
          />

          <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full border border-white/10" />
        </section>

        {/* Dashboard Error */}

        {dashboardError && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <span>{dashboardError}</span>

            <button
              onClick={loadDashboard}
              className="flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 hover:bg-red-100"
            >
              <RefreshCw size={15} />
              Retry
            </button>
          </div>
        )}

        {/* Overview Heading */}

        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#25372D]">
            Overview
          </h2>

          <span className="text-xs text-gray-500">
            Today's summary
          </span>
        </div>

        {/* Statistics Cards */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((item) => {
            const Icon = item.icon;
            const Arrow = item.arrow;

            return (
              <div
                key={item.title}
                className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm text-gray-500">
                    {item.title}
                  </p>

                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.iconBg}`}
                  >
                    <Icon size={21} className="text-[#007B50]" />
                  </div>
                </div>

                <div className="mt-5">
                  <h3 className={`text-2xl font-bold ${item.color}`}>
                    {loadingDashboard ? "..." : item.value}
                  </h3>
                </div>

                <div className="mt-2 flex items-center gap-1 text-xs text-gray-500">
                  <Arrow size={15} className={item.arrowColor} />
                  {item.subtitle}
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick Actions and Resort Information */}

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <section className="rounded-2xl border border-[#E1E9DF] bg-white p-5">
            <h3 className="font-bold text-[#25372D]">
              Quick Actions
            </h3>

            <p className="mt-1 text-xs text-gray-500">
              Quickly access your resort operations
            </p>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                onClick={() => navigateTo("Room Bookings")}
                className="flex items-center gap-3 rounded-xl border border-[#E1E9DF] p-3 text-left transition hover:bg-[#F0F6ED]"
              >
                <div className="rounded-lg bg-[#EAF6E9] p-2 text-[#236B45]">
                  <CalendarDays size={19} />
                </div>
                <span className="text-sm font-medium text-[#174D35]">
                  New Booking
                </span>
              </button>

              <button
                onClick={() => navigateTo("Room Management")}
                className="flex items-center gap-3 rounded-xl border border-[#E1E9DF] p-3 text-left transition hover:bg-[#F0F6ED]"
              >
                <div className="rounded-lg bg-[#EAF6E9] p-2 text-[#236B45]">
                  <BedDouble size={19} />
                </div>
                <span className="text-sm font-medium text-[#174D35]">
                  Manage Rooms
                </span>
              </button>

              <button
                onClick={() => navigateTo("Income Management")}
                className="flex items-center gap-3 rounded-xl border border-[#E1E9DF] p-3 text-left transition hover:bg-[#F0F6ED]"
              >
                <div className="rounded-lg bg-[#EAF6E9] p-2 text-[#236B45]">
                  <Wallet size={19} />
                </div>
                <span className="text-sm font-medium text-[#174D35]">
                  Add Income
                </span>
              </button>

              <button
                onClick={() => navigateTo("Expense Management")}
                className="flex items-center gap-3 rounded-xl border border-[#E1E9DF] p-3 text-left transition hover:bg-[#F0F6ED]"
              >
                <div className="rounded-lg bg-[#EAF6E9] p-2 text-[#236B45]">
                  <Receipt size={19} />
                </div>
                <span className="text-sm font-medium text-[#174D35]">
                  Add Expense
                </span>
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-[#E1E9DF] bg-white p-5">
            <h3 className="font-bold text-[#25372D]">
              Resort Information
            </h3>

            <p className="mt-1 text-xs text-gray-500">
              Resort360 — Sundarbans Edition
            </p>

            <div className="mt-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-[#EAF6E9] p-2 text-[#236B45]">
                  <TreePine size={20} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#174D35]">
                    Sundarbans, Bangladesh
                  </p>
                  <p className="text-xs text-gray-500">
                    Nature inspired resort management
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-[#EAF6E9] p-2 text-[#236B45]">
                  <Leaf size={20} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#174D35]">
                    Where Nature Meets Hospitality
                  </p>
                  <p className="text-xs text-gray-500">
                    Smart resort operations platform
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-[#EAF6E9] p-2 text-[#236B45]">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#174D35]">
                    Secure Management
                  </p>
                  <p className="text-xs text-gray-500">
                    Role-based staff access
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}

        <div className="border-t border-[#E1E9DF] pt-5 text-center text-xs text-gray-400">
          © 2026 Resort360. All rights reserved.
          <span className="mx-2">|</span>
          Where Nature Meets Hospitality
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-[#F5F7F1] relative"
      style={{
        backgroundImage: `radial-gradient(rgba(245, 247, 241, 0.94), rgba(240, 245, 237, 0.97)), url(${sundarbansHero})`,
        backgroundAttachment: "fixed",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Mobile Sidebar Overlay */}

      {sidebarOpen && (
        <button
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      {/* Sidebar */}

      <aside
        className={`fixed bottom-0 left-0 top-0 z-50 flex w-[260px] flex-col bg-[#005536] text-white transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo */}

        <div className="flex h-[84px] items-center justify-between border-b border-white/10 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
              <TreePine size={27} />
            </div>

            <div>
              <h1 className="text-xl font-bold">Resort360</h1>
              <p className="text-xs text-green-100">
                Sundarbans Edition
              </p>
            </div>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 hover:bg-white/10 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Menu */}

        <div className="flex-1 overflow-y-auto px-4 py-6">
          <p className="mb-3 px-3 text-xs font-bold uppercase tracking-wider text-green-200">
            Main Menu
          </p>

          <nav className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = selectedPage === item.name;

              return (
                <button
                  key={item.name}
                  onClick={() => navigateTo(item.name)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                    active
                      ? "bg-white font-semibold text-[#174D35]"
                      : "text-green-50 hover:bg-white/10"
                  }`}
                >
                  <Icon size={19} />
                  <span>{item.name}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Bottom */}

        <div className="border-t border-white/10 p-4">
          <div className="rounded-xl bg-white/10 p-3">
            <div className="flex items-center gap-2">
              <Leaf size={18} className="text-green-200" />
              <span className="text-xs font-medium text-green-50">
                Inspired by the Mangroves
              </span>
            </div>
            <p className="mt-1 text-[11px] text-green-200">
              Smart resort management
            </p>
          </div>
        </div>
      </aside>

      {/* Main Area */}

      <div className="min-h-screen lg:ml-[260px] min-w-0 max-w-full overflow-x-hidden">
        {/* Top Header */}

        <header className="sticky top-0 z-30 flex h-[72px] sm:h-[84px] items-center justify-between gap-2 border-b border-[#E1E9DF] bg-white/95 backdrop-blur-xs px-3 sm:px-5 md:px-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="shrink-0 rounded-lg border border-[#E1E9DF] p-2 text-[#174D35] lg:hidden"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>

            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-[#25372D] sm:text-lg md:text-xl">
                {selectedPage}
              </h2>
              <p className="hidden text-xs text-gray-500 sm:block">
                Welcome to Resort360 Management
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 md:gap-4">
            <button
              title="Notifications"
              className="relative rounded-xl border border-[#E1E9DF] p-2 text-[#174D35] hover:bg-[#F5F7F1]"
            >
              <Bell size={20} />
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#C99A45]" />
            </button>

            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-[#174D35]">
                {user.name}
              </p>
              <p className="text-xs capitalize text-gray-500">
                {user.role}
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E9DFC8] font-bold uppercase text-[#174D35]">
              {user.name.charAt(0)}
            </div>

            <button
              onClick={onLogout}
              className="flex items-center gap-2 rounded-lg border border-[#E1E9DF] px-3 py-2 text-sm font-medium text-[#174D35] hover:bg-[#F0F5ED]"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Page Content */}

        <main className="w-full min-w-0 max-w-full overflow-x-hidden">
          {selectedPage === "Dashboard" && renderDashboard()}

          {selectedPage === "Income Management" && <IncomePage />}

          {selectedPage === "Room Management" && <RoomsPage />}

          {selectedPage === "Expense Management" && <ExpensePage />}

          {selectedPage === "Accounting" && <AccountingPage />}

          {selectedPage === "Room Bookings" && <BookingsPage />}

          {selectedPage === "Guests & Customers" && <CustomersPage />}

          {selectedPage === "Staff & Payroll" && <StaffPage />}

          {selectedPage === "Inventory Management" && <InventoryPage />}

          {selectedPage === "Restaurant & POS" && <POSPage />}

          {selectedPage === "Suppliers & Vendors" && <SuppliersPage />}

          {selectedPage === "Reports & Analytics" && <ReportsPage />}

          {selectedPage === "Gemini AI Assistant" && <GeminiAIPage />}

          {selectedPage === "১০টি ইউনিক ফিচার" && <SmartFeaturesPage />}

          {selectedPage === "Android App / APK" && <MobilePage />}
        </main>
      </div>
    </div>
  );
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      const token = sessionStorage.getItem("resort360_token");

      if (!token) {
        if (active) setChecking(false);
        return;
      }

      try {
        const currentUser = await getCurrentUser();

        if (active) {
          setUser(currentUser);
        }
      } catch {
        logoutUser();

        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    }

    checkSession();

    return () => {
      active = false;
    };
  }, []);

  function handleLogout() {
    logoutUser();
    setUser(null);
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7F1]">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#DCE6DA] border-t-[#236B45]" />

          <p className="mt-4 text-sm text-[#174D35]">
            Checking your session...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={setUser} />;
  }

  return <Dashboard user={user} onLogout={handleLogout} />;
}

export default App;
