import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import API from '../utils/api';
import Navbar from '../components/Navbar';
import AddExpenseModal from '../components/AddExpenseModal';
import SettleUpModal from '../components/SettleUpModal';
import { useAuth } from '../context/AuthContext';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  Calendar,
  Filter,
  Download,
  Trash2,
  Edit,
  DollarSign,
  Plus,
  RefreshCw,
  Search,
  Share2,
  CheckCircle,
  Clock,
  UserCheck,
  AlertCircle,
  Copy,
  Receipt,
  FileSpreadsheet,
  FileText
} from 'lucide-react';

const GroupPage = () => {
  const { id: groupId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  // Core Group Data
  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [balances, setBalances] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [simplifiedDebts, setSimplifiedDebts] = useState([]);
  
  // Page Control States
  const [activeTab, setActiveTab] = useState('expenses'); // expenses, balances, settlements
  const [loadingGroup, setLoadingGroup] = useState(true);
  const [loadingExpenses, setLoadingExpenses] = useState(true);
  const [loadingBalances, setLoadingBalances] = useState(true);
  const [loadingSettlements, setLoadingSettlements] = useState(true);
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Filter & Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [payerFilter, setPayerFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modal Control States
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [expenseToEdit, setExpenseToEdit] = useState(null);
  const [isSettleUpOpen, setIsSettleUpOpen] = useState(false);
  const [activeTransaction, setActiveTransaction] = useState(null);

  // Fetch Group Metadata
  const fetchGroupDetails = async () => {
    try {
      const res = await API.get(`/groups/${groupId}`);
      if (res.data.success) {
        setGroup(res.data.group);
      }
    } catch (err) {
      console.error('Error fetching group info:', err);
      navigate('/dashboard');
    } finally {
      setLoadingGroup(false);
    }
  };

  // Fetch Group Expenses with Query parameters
  const fetchExpenses = async () => {
    setLoadingExpenses(true);
    try {
      const params = {};
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (categoryFilter !== 'all') params.category = categoryFilter;
      if (payerFilter !== 'all') params.payer = payerFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await API.get(`/expenses/group/${groupId}`, { params });
      if (res.data.success) {
        setExpenses(res.data.expenses);
      }
    } catch (err) {
      console.error('Error fetching expenses:', err);
    } finally {
      setLoadingExpenses(false);
    }
  };

  // Fetch running balances & simplified debts
  const fetchBalancesAndSimplification = async () => {
    setLoadingBalances(true);
    try {
      // 1. Fetch running balances
      const balRes = await API.get(`/groups/${groupId}/balances`);
      if (balRes.data.success) {
        setBalances(balRes.data.balances);
      }

      // 2. Fetch greedy debt simplification
      const simpRes = await API.get(`/groups/${groupId}/simplify`);
      if (simpRes.data.success) {
        setSimplifiedDebts(simpRes.data.transactions);
      }
    } catch (err) {
      console.error('Error fetching balance sheets:', err);
    } finally {
      setLoadingBalances(false);
    }
  };

  // Fetch settlements logs
  const fetchSettlements = async () => {
    setLoadingSettlements(true);
    try {
      const res = await API.get(`/settlements/group/${groupId}`);
      if (res.data.success) {
        setSettlements(res.data.settlements);
      }
    } catch (err) {
      console.error('Error fetching settlements:', err);
    } finally {
      setLoadingSettlements(false);
    }
  };

  // Combined fetch trigger on load or update
  useEffect(() => {
    if (groupId) {
      fetchGroupDetails();
      fetchExpenses();
      fetchBalancesAndSimplification();
      fetchSettlements();
    }
  }, [groupId]);

  // Handle Search and Filter changes
  useEffect(() => {
    if (groupId) {
      // Small debounce simulation for search
      const delayDebounce = setTimeout(() => {
        fetchExpenses();
      }, 300);
      return () => clearTimeout(delayDebounce);
    }
  }, [searchQuery, categoryFilter, payerFilter, startDate, endDate]);

  const copyInviteCode = () => {
    if (!group) return;
    navigator.clipboard.writeText(group.inviteCode);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  };

  const handleDeleteExpense = async (expenseId) => {
    if (window.confirm('Are you sure you want to delete this expense?')) {
      try {
        const res = await API.delete(`/expenses/${expenseId}`);
        if (res.data.success) {
          fetchExpenses();
          fetchBalancesAndSimplification();
        }
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete expense');
      }
    }
  };

  const handleConfirmSettlement = async (settlementId) => {
    try {
      const res = await API.put(`/settlements/${settlementId}/confirm`);
      if (res.data.success) {
        // Trigger confetti
        confetti({
          particleCount: 80,
          spread: 60,
          origin: { y: 0.8 }
        });
        
        fetchSettlements();
        fetchBalancesAndSimplification();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to confirm settlement payment');
    }
  };

  const handleExportPDF = () => {
    if (!group || expenses.length === 0) return;
    
    const doc = new jsPDF();
    doc.setFont('Helvetica', 'normal');
    doc.text(`SplitSmart Expense Ledger - ${group.name}`, 14, 15);
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text(`Generated on ${new Date().toLocaleString()} | Code: ${group.inviteCode}`, 14, 21);

    const tableRows = expenses.map(exp => [
      exp.description,
      exp.category,
      exp.payer?.name || 'Unknown',
      `INR ${exp.amount.toFixed(2)}`,
      exp.splitType,
      new Date(exp.date).toLocaleDateString()
    ]);

    doc.autoTable({
      head: [['Description', 'Category', 'Paid By', 'Amount', 'Split Type', 'Date']],
      body: tableRows,
      startY: 26,
      theme: 'grid',
      styles: { fontSize: 8 },
      headStyles: { fillColor: [79, 70, 229] }
    });

    doc.save(`SplitSmart_${group.name.replace(/\s+/g, '_')}_Ledger.pdf`);
  };

  const handleExportCSV = () => {
    if (!group || expenses.length === 0) return;

    const headers = ['Description', 'Category', 'Paid By', 'Amount', 'Split Type', 'Date'];
    const rows = expenses.map(exp => [
      `"${exp.description.replace(/"/g, '""')}"`,
      exp.category,
      exp.payer?.name || 'Unknown',
      exp.amount.toFixed(2),
      exp.splitType,
      new Date(exp.date).toLocaleDateString()
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `SplitSmart_${group.name.replace(/\s+/g, '_')}_Ledger.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleOpenSettleUpModal = (transaction) => {
    setActiveTransaction(transaction);
    setIsSettleUpOpen(true);
  };

  if (loadingGroup) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
      </div>
    );
  }

  if (!group) return null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 relative">
        <div className="absolute top-[10%] right-[10%] w-[350px] h-[350px] rounded-full bg-indigo-500/5 blur-[120px] pointer-events-none"></div>

        {/* Group Header Info */}
        <div className="mb-6 flex flex-col gap-4 relative z-10 border-b border-slate-900 pb-6">
          <Link to="/dashboard" className="flex items-center gap-1.5 text-xs text-slate-450 hover:text-white transition-colors w-fit">
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </Link>
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-white">{group.name}</h1>
              <p className="text-slate-400 text-xs mt-1 leading-relaxed max-w-2xl">{group.description || 'No description'}</p>
            </div>

            {/* Invite box */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl py-2 px-3.5 flex items-center gap-3">
              <div>
                <span className="text-[9px] font-bold text-slate-500 block uppercase tracking-wider">Invite Code</span>
                <span className="text-xs font-mono font-bold text-indigo-400">{group.inviteCode}</span>
              </div>
              <button
                onClick={copyInviteCode}
                className="p-2 bg-slate-950 hover:bg-slate-850 border border-slate-850 rounded-xl transition-all active:scale-90"
                title="Copy Invite Code"
              >
                {copiedInvite ? <CheckCircle className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5 text-slate-400" />}
              </button>
            </div>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-slate-900 mb-8 relative z-10">
          <button
            onClick={() => setActiveTab('expenses')}
            className={`py-3 px-6 text-sm font-bold border-b-2 transition-all ${
              activeTab === 'expenses'
                ? 'border-indigo-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Expenses
          </button>
          <button
            onClick={() => setActiveTab('balances')}
            className={`py-3 px-6 text-sm font-bold border-b-2 transition-all ${
              activeTab === 'balances'
                ? 'border-indigo-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Balances & Settle Up
          </button>
          <button
            onClick={() => setActiveTab('settlements')}
            className={`py-3 px-6 text-sm font-bold border-b-2 transition-all ${
              activeTab === 'settlements'
                ? 'border-indigo-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Settlement Logs
          </button>
        </div>

        {/* Tab Content Panels */}
        <div className="relative z-10">
          
          {/* TAB 1: Expenses */}
          {activeTab === 'expenses' && (
            <div className="flex flex-col gap-6">
              {/* Filters Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end bg-slate-900/40 border border-slate-850/80 p-5 rounded-3xl backdrop-blur-md">
                
                {/* Search */}
                <div className="flex flex-col gap-1.5 sm:col-span-3">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Search</label>
                  <div className="relative">
                    <Search className="absolute inset-y-0 left-2.5 h-4 w-4 my-auto text-slate-650" />
                    <input
                      type="text"
                      placeholder="Swiggy, rent..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-slate-950/60 border border-slate-800 focus:border-indigo-500 rounded-xl py-2 pl-9 pr-3 text-xs outline-none"
                    />
                  </div>
                </div>

                {/* Category filter */}
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Category</label>
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="w-full bg-slate-950/60 border border-slate-800 rounded-xl py-2 px-3 text-xs outline-none cursor-pointer"
                  >
                    <option value="all">All Categories</option>
                    <option value="food">Food</option>
                    <option value="travel">Travel</option>
                    <option value="rent">Rent</option>
                    <option value="utilities">Utilities</option>
                    <option value="entertainment">Entertainment</option>
                    <option value="others">Others</option>
                  </select>
                </div>

                {/* Payer filter */}
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Paid By</label>
                  <select
                    value={payerFilter}
                    onChange={(e) => setPayerFilter(e.target.value)}
                    className="w-full bg-slate-950/60 border border-slate-800 rounded-xl py-2 px-3 text-xs outline-none cursor-pointer"
                  >
                    <option value="all">Anyone</option>
                    {group.members.map((m) => (
                      <option key={m._id} value={m._id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Date range filters */}
                <div className="flex flex-col gap-1.5 sm:col-span-3">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Date Range</label>
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full bg-slate-950/60 border border-slate-800 rounded-xl py-1.5 px-2.5 text-[10px] outline-none"
                    />
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full bg-slate-950/60 border border-slate-800 rounded-xl py-1.5 px-2.5 text-[10px] outline-none"
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 sm:col-span-2">
                  <button
                    onClick={handleExportPDF}
                    disabled={expenses.length === 0}
                    className="flex-1 py-2 px-2.5 bg-slate-800 hover:bg-slate-750 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
                    title="Export to PDF"
                  >
                    <FileText className="h-4 w-4" /> PDF
                  </button>
                  <button
                    onClick={handleExportCSV}
                    disabled={expenses.length === 0}
                    className="flex-1 py-2 px-2.5 bg-slate-800 hover:bg-slate-750 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
                    title="Export to CSV"
                  >
                    <FileSpreadsheet className="h-4 w-4" /> CSV
                  </button>
                </div>

              </div>

              {/* Add Expense Trigger Card */}
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-400">Ledger History ({expenses.length} logs)</span>
                <button
                  onClick={() => {
                    setExpenseToEdit(null);
                    setIsAddExpenseOpen(true);
                  }}
                  className="py-2 px-3 text-xs bg-indigo-600 hover:bg-indigo-500 font-bold rounded-xl text-white flex items-center gap-1 transition-all active:scale-95 shadow-md shadow-indigo-600/10"
                >
                  <Plus className="h-4 w-4" /> Add Expense
                </button>
              </div>

              {/* Expenses List */}
              {loadingExpenses ? (
                <div className="flex justify-center py-12">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
                </div>
              ) : expenses.length === 0 ? (
                <div className="bg-slate-900/25 border border-slate-800/80 rounded-3xl p-12 text-center flex flex-col items-center gap-3">
                  <Receipt className="h-10 w-10 text-slate-650" />
                  <h3 className="text-sm font-bold text-slate-350">No expenses recorded</h3>
                  <p className="text-xs text-slate-500 max-w-xs">Filter parameters returned empty or no items exist.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {expenses.map((exp) => (
                    <div
                      key={exp._id}
                      className="bg-slate-900/40 border border-slate-850 hover:border-slate-800 p-5 rounded-2xl flex flex-col sm:flex-row justify-between gap-4 transition-colors"
                    >
                      <div className="flex items-start gap-4">
                        <div className="h-10 w-10 rounded-xl bg-slate-950 border border-slate-850 flex items-center justify-center text-lg select-none">
                          {exp.category === 'food' && '🍔'}
                          {exp.category === 'travel' && '✈️'}
                          {exp.category === 'rent' && '🏠'}
                          {exp.category === 'utilities' && '⚡'}
                          {exp.category === 'entertainment' && '🎬'}
                          {exp.category === 'others' && '🏷️'}
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-white leading-snug">{exp.description}</h4>
                          <div className="flex flex-wrap gap-2 items-center text-[10px] text-slate-500 mt-1 font-semibold">
                            <span>Paid by <strong className="text-slate-300 font-bold">{exp.payer?.name}</strong></span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" /> {new Date(exp.date).toLocaleDateString()}
                            </span>
                            {exp.isRecurring && (
                              <>
                                <span>•</span>
                                <span className="bg-indigo-500/10 text-indigo-400 rounded-md px-1.5 py-0.5 uppercase text-[8px] font-black tracking-wider">
                                  Recurring ({exp.recurringInterval})
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-6 sm:text-right border-t sm:border-t-0 border-slate-900/60 pt-3 sm:pt-0">
                        <div>
                          <div className="text-sm font-black text-white">INR {exp.amount.toFixed(2)}</div>
                          <span className="text-[10px] text-slate-500 font-bold capitalize">Split {exp.splitType}</span>
                        </div>

                        {/* Action buttons */}
                        <div className="flex gap-1.5 shrink-0">
                          <button
                            onClick={() => {
                              setExpenseToEdit(exp);
                              setIsAddExpenseOpen(true);
                            }}
                            className="p-2 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-white transition-colors"
                            title="Edit Expense"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteExpense(exp._id)}
                            className="p-2 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-rose-400 transition-colors"
                            title="Delete Expense"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Balances & Settle Up */}
          {activeTab === 'balances' && (
            <div className="grid md:grid-cols-12 gap-8 items-start">
              
              {/* Running Ledger list */}
              <div className="md:col-span-5 bg-slate-900/40 border border-slate-850 p-6 rounded-3xl flex flex-col gap-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2 border-b border-slate-900 pb-3">
                  Running Balance Sheet
                </h3>

                {loadingBalances ? (
                  <div className="flex justify-center py-6">
                    <div className="h-6 w-6 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    {balances.map((b) => (
                      <div key={b.user._id} className="flex justify-between items-center py-1">
                        <div>
                          <span className="text-sm font-bold text-slate-200 block leading-tight">{b.user.name}</span>
                          <span className="text-[9px] text-slate-500 font-mono mt-0.5 block">{b.user.email}</span>
                        </div>
                        <div>
                          {b.netBalance === 0 ? (
                            <span className="text-xs text-slate-500 font-bold bg-slate-950 border border-slate-850/80 px-2 py-0.5 rounded-full">Settled</span>
                          ) : b.netBalance > 0 ? (
                            <span className="text-sm font-extrabold text-emerald-400 font-bold">
                              +₹{b.netBalance.toFixed(2)}
                            </span>
                          ) : (
                            <span className="text-sm font-extrabold text-rose-500 font-bold">
                              -₹{Math.abs(b.netBalance).toFixed(2)}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Debt Simplification & Settle Up interface */}
              <div className="md:col-span-7 bg-slate-900/40 border border-slate-850 p-6 rounded-3xl flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-slate-900 pb-3 mb-2">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                    Smart Debt Settlement
                  </h3>
                  <span className="text-[10px] text-emerald-400 bg-emerald-500/10 font-bold rounded-full px-2 py-0.5 flex items-center gap-1 uppercase tracking-wider">
                    <CheckCircle className="h-3 w-3" /> Minimized Transfers
                  </span>
                </div>

                {loadingBalances ? (
                  <div className="flex justify-center py-6">
                    <div className="h-6 w-6 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
                  </div>
                ) : simplifiedDebts.length === 0 ? (
                  <div className="py-12 text-center flex flex-col items-center gap-2.5">
                    <UserCheck className="h-10 w-10 text-emerald-500/80" />
                    <h4 className="text-sm font-bold text-slate-200">Everyone is fully settled!</h4>
                    <p className="text-xs text-slate-500">No pending transactions are needed inside this group.</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    <p className="text-xs text-slate-400 leading-relaxed mb-1">
                      Our greedy simplification algorithm computed that all group balances can be settled with these minimal peer transactions:
                    </p>

                    {simplifiedDebts.map((txn, index) => {
                      const isYouPayer = txn.from?._id === user?._id;
                      return (
                        <div
                          key={index}
                          className="bg-slate-950/40 border border-slate-900 p-4 rounded-2xl flex items-center justify-between gap-4"
                        >
                          <div className="text-xs text-slate-300">
                            <span className="font-bold text-slate-100">{isYouPayer ? 'You' : txn.from.name}</span>
                            <span className="mx-1.5 text-slate-550">owes</span>
                            <span className="font-bold text-slate-100">{txn.to._id === user?._id ? 'You' : txn.to.name}</span>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="text-sm font-black text-amber-400 font-mono">₹{txn.amount.toFixed(2)}</span>
                            {isYouPayer && (
                              <button
                                onClick={() => handleOpenSettleUpModal(txn)}
                                className="py-1.5 px-3 bg-indigo-600 hover:bg-indigo-500 hover:shadow-md text-[10px] font-bold rounded-lg text-white transition-all active:scale-95 shrink-0"
                              >
                                Settle Up
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB 3: Settlements logs */}
          {activeTab === 'settlements' && (
            <div className="bg-slate-900/40 border border-slate-850 p-6 rounded-3xl flex flex-col gap-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-2 border-b border-slate-900 pb-3">
                Settlement History
              </h3>

              {loadingSettlements ? (
                <div className="flex justify-center py-12">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
                </div>
              ) : settlements.length === 0 ? (
                <div className="py-12 text-center flex flex-col items-center gap-3">
                  <Clock className="h-10 w-10 text-slate-650" />
                  <h4 className="text-sm font-bold text-slate-350">No settlements recorded</h4>
                  <p className="text-xs text-slate-500 max-w-xs">Payments are shown here after user records Settle Up logs.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {settlements.map((set) => {
                    const isYouPayee = set.payee?._id === user?._id;
                    return (
                      <div
                        key={set._id}
                        className="bg-slate-950/40 border border-slate-900 p-4 rounded-2xl flex flex-col sm:flex-row justify-between sm:items-center gap-4 transition-colors"
                      >
                        <div>
                          <div className="text-xs text-slate-300">
                            <span className="font-bold text-white">{set.payer?.name}</span>
                            <span className="mx-1.5 text-slate-500">paid</span>
                            <span className="font-bold text-white">{set.payee?.name}</span>
                          </div>
                          <div className="flex gap-3 items-center text-[10px] text-slate-500 mt-1 font-semibold">
                            <span>{new Date(set.createdAt).toLocaleString()}</span>
                            {set.upiTxnId && <span>Ref ID: {set.upiTxnId}</span>}
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-6 border-t sm:border-t-0 border-slate-900/60 pt-3 sm:pt-0">
                          <div className="text-right">
                            <div className="text-sm font-black text-emerald-400">INR {set.amount.toFixed(2)}</div>
                            
                            {/* Badges */}
                            <span className={`inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider rounded-md px-1.5 py-0.5 mt-0.5 ${
                              set.status === 'completed'
                                ? 'bg-emerald-500/10 text-emerald-400'
                                : 'bg-amber-500/10 text-amber-400'
                            }`}>
                              {set.status === 'completed' ? 'Completed' : 'Awaiting Confirmation'}
                            </span>
                          </div>

                          {/* Confirmation Action */}
                          {set.status === 'pending' && isYouPayee && (
                            <button
                              onClick={() => handleConfirmSettlement(set._id)}
                              className="py-1.5 px-3 bg-emerald-600 hover:bg-emerald-500 hover:shadow-md text-[10px] font-bold rounded-lg text-white transition-all active:scale-95 shrink-0"
                            >
                              Confirm Receipt
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        </div>
      </main>

      {/* Shared Modals */}
      <AddExpenseModal
        isOpen={isAddExpenseOpen}
        onClose={() => setIsAddExpenseOpen(false)}
        members={group.members}
        groupId={groupId}
        expenseToEdit={expenseToEdit}
        onSuccess={() => {
          fetchExpenses();
          fetchBalancesAndSimplification();
        }}
      />

      <SettleUpModal
        isOpen={isSettleUpOpen}
        onClose={() => {
          setIsSettleUpOpen(false);
          setActiveTransaction(null);
        }}
        transaction={activeTransaction}
        groupId={groupId}
        onSettledSuccessfully={() => {
          fetchSettlements();
          fetchBalancesAndSimplification();
        }}
      />
    </div>
  );
};

export default GroupPage;
