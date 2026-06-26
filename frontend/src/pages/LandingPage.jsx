import React from 'react';
import { Link } from 'react-router-dom';
import { Wallet, Users, ArrowRight, ShieldCheck, Zap, Receipt, Smartphone } from 'lucide-react';

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-indigo-500 selection:text-white overflow-hidden">
      {/* Decorative Blur Spheres */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-indigo-500/10 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-blue-500/10 blur-[140px] pointer-events-none"></div>

      {/* Header / Navbar */}
      <header className="relative border-b border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-blue-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Wallet className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-100 to-slate-400">
              SplitSmart
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              to="/login"
              className="text-slate-400 hover:text-white px-4 py-2 text-sm font-medium transition-colors"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-all hover:shadow-lg hover:shadow-indigo-600/30 active:scale-95"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative max-w-7xl mx-auto px-6 pt-20 pb-28 grid lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 flex flex-col items-start gap-8 z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold tracking-wide">
            <Zap className="h-3.5 w-3.5" />
            UPI-POWERED EXPENSE SPLITTING
          </div>
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight leading-none text-white">
            Splitting bills should be{' '}
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-blue-500 to-emerald-400">
              effortless.
            </span>
          </h1>
          <p className="text-lg md:text-xl text-slate-400 max-w-xl font-normal leading-relaxed">
            SplitSmart is the ultimate expense splitting app built for students and flatmates. Log shared bills, track debts, run greedy simplification algorithms, and settle up instantly with UPI deep links.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-6 py-4 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-semibold transition-all shadow-lg shadow-indigo-600/25 hover:shadow-indigo-500/30 hover:scale-102 active:scale-98"
            >
              Create Free Account <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#features"
              className="px-6 py-4 rounded-xl bg-slate-900/60 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white font-semibold transition-all backdrop-blur-sm"
            >
              See How It Works
            </a>
          </div>
        </div>

        {/* Hero Interactive UI Card Mockup */}
        <div className="lg:col-span-5 relative z-10">
          <div className="absolute inset-0 bg-indigo-500/10 rounded-3xl filter blur-2xl transform rotate-3"></div>
          <div className="relative rounded-3xl border border-slate-800/80 bg-slate-900/60 backdrop-blur-xl p-8 shadow-2xl flex flex-col gap-6">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-400">Trip to Goa 🏖️</h3>
                <span className="text-xs text-slate-500">4 Members Joined</span>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-semibold">
                Active Group
              </span>
            </div>
            
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-center bg-slate-950/40 p-4 rounded-2xl border border-slate-900">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-orange-500/10 flex items-center justify-center">
                    <Receipt className="h-5 w-5 text-orange-400" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-white">Swiggy Dinner</h4>
                    <span className="text-xs text-slate-500">Paid by Alice</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-white">₹1,200.00</div>
                  <span className="text-xs text-indigo-400 font-semibold">Equal Split</span>
                </div>
              </div>

              <div className="flex justify-between items-center bg-slate-950/40 p-4 rounded-2xl border border-slate-900">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                    <Receipt className="h-5 w-5 text-purple-400" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-white">Cottage Rental</h4>
                    <span className="text-xs text-slate-500">Paid by Bob</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-white">₹4,500.00</div>
                  <span className="text-xs text-indigo-400 font-semibold">Percentage Split</span>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-800/80 pt-4 flex flex-col gap-3">
              <div className="flex justify-between text-xs text-slate-400 font-semibold">
                <span>Calculated Settlements (Minimized)</span>
                <span className="text-emerald-400 flex items-center gap-1 font-bold">
                  <ShieldCheck className="h-3.5 w-3.5" /> Greedy algorithm optimized
                </span>
              </div>
              <div className="bg-indigo-500/5 border border-indigo-500/10 p-3.5 rounded-2xl flex items-center justify-between">
                <span className="text-sm text-slate-300">
                  Charlie owes <strong className="text-white">Alice</strong>
                </span>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-amber-400">₹875.00</span>
                  <span className="px-2.5 py-1 text-[10px] rounded-lg bg-indigo-600 text-white font-bold tracking-wider">
                    SETTLE UP
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="max-w-7xl mx-auto px-6 py-24 border-t border-slate-900 relative">
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[800px] h-[300px] rounded-full bg-blue-600/5 blur-[120px] pointer-events-none"></div>

        <div className="text-center flex flex-col items-center gap-4 mb-16">
          <h2 className="text-3xl md:text-4xl font-extrabold text-white">
            Engineered for Modern Expense Splitting
          </h2>
          <p className="text-slate-400 max-w-xl text-base">
            No spreadsheets, no confusion. Just simple peer-to-peer calculations with direct bank settlement.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Feature 1 */}
          <div className="bg-slate-900/40 border border-slate-800/80 p-8 rounded-2xl flex flex-col gap-4 hover:border-slate-700/80 transition-all hover:-translate-y-1">
            <div className="h-12 w-12 rounded-xl bg-indigo-500/10 flex items-center justify-center">
              <Users className="h-6 w-6 text-indigo-400" />
            </div>
            <h3 className="text-lg font-bold text-white">Group Invites</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Create a group and invite flatmates or friends instantly with a unique code. Let anyone join with a single click.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="bg-slate-900/40 border border-slate-800/80 p-8 rounded-2xl flex flex-col gap-4 hover:border-slate-700/80 transition-all hover:-translate-y-1">
            <div className="h-12 w-12 rounded-xl bg-emerald-500/10 flex items-center justify-center">
              <Zap className="h-6 w-6 text-emerald-400" />
            </div>
            <h3 className="text-lg font-bold text-white">4 Split Types</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Supports Equal, Percentage, Exact Amount, and Share-based splits. Perfect for rent, grocery bills, and cab fares.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="bg-slate-900/40 border border-slate-800/80 p-8 rounded-2xl flex flex-col gap-4 hover:border-slate-700/80 transition-all hover:-translate-y-1">
            <div className="h-12 w-12 rounded-xl bg-amber-500/10 flex items-center justify-center">
              <ShieldCheck className="h-6 w-6 text-amber-400" />
            </div>
            <h3 className="text-lg font-bold text-white">Greedy Debt Simplification</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Our graph-based greedy algorithm runs in the background to simplify balances, minimizing the actual transactions required to settle.
            </p>
          </div>

          {/* Feature 4 */}
          <div className="bg-slate-900/40 border border-slate-800/80 p-8 rounded-2xl flex flex-col gap-4 hover:border-slate-700/80 transition-all hover:-translate-y-1">
            <div className="h-12 w-12 rounded-xl bg-pink-500/10 flex items-center justify-center">
              <Smartphone className="h-6 w-6 text-pink-400" />
            </div>
            <h3 className="text-lg font-bold text-white">Native UPI Integration</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              "Settle Up" generates a pre-filled UPI link and QR code, prompting instant bank transfers on GPay, PhonePe, or Paytm.
            </p>
          </div>

          {/* Feature 5 */}
          <div className="bg-slate-900/40 border border-slate-800/80 p-8 rounded-2xl flex flex-col gap-4 hover:border-slate-700/80 transition-all hover:-translate-y-1">
            <div className="h-12 w-12 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <Receipt className="h-6 w-6 text-blue-400" />
            </div>
            <h3 className="text-lg font-bold text-white">Recurring Schedule</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Configure subscription splits (Netflix, Spotify, WiFi) or monthly rent to log automatically on a set schedule.
            </p>
          </div>

          {/* Feature 6 */}
          <div className="bg-slate-900/40 border border-slate-800/80 p-8 rounded-2xl flex flex-col gap-4 hover:border-slate-700/80 transition-all hover:-translate-y-1">
            <div className="h-12 w-12 rounded-xl bg-teal-500/10 flex items-center justify-center">
              <Wallet className="h-6 w-6 text-teal-400" />
            </div>
            <h3 className="text-lg font-bold text-white">Export & Audit History</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Export complete transaction statements and ledgers to high-fidelity PDF or CSV. Keep records clear for everyone.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-12 text-center text-sm text-slate-500">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-md bg-indigo-600 flex items-center justify-center">
              <Wallet className="h-3 w-3 text-white" />
            </div>
            <span className="font-bold text-white text-base">SplitSmart</span>
          </div>
          <span>&copy; {new Date().getFullYear()} SplitSmart. All rights reserved. Created for Hackathon.</span>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
