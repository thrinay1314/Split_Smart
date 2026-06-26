import React, { useState, useEffect } from 'react';
import API from '../utils/api';
import { X, AlertCircle, Loader2, Plus, Info } from 'lucide-react';

const AddExpenseModal = ({ isOpen, onClose, members, groupId, expenseToEdit, onSuccess }) => {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('others');
  const [payer, setPayer] = useState('');
  const [splitType, setSplitType] = useState('equal');
  
  // Custom split values for each member
  // memberSplits: { [memberId]: { selected: boolean, percentage: number, exactAmount: number, share: number } }
  const [memberSplits, setMemberSplits] = useState({});
  
  // Recurring configurations
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringInterval, setRecurringInterval] = useState('monthly');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const isEditMode = !!expenseToEdit;

  const selectedMembers = Object.keys(memberSplits).filter((id) => memberSplits[id]?.selected);

  // Initialize form states
  useEffect(() => {
    if (!isOpen || !members) return;

    if (isEditMode) {
      setDescription(expenseToEdit.description || '');
      setAmount(expenseToEdit.amount || '');
      setCategory(expenseToEdit.category || 'others');
      setPayer(expenseToEdit.payer?._id || expenseToEdit.payer || '');
      setSplitType(expenseToEdit.splitType || 'equal');
      setIsRecurring(expenseToEdit.isRecurring || false);
      setRecurringInterval(expenseToEdit.recurringInterval || 'monthly');

      // Populate member splits
      const initialSplits = {};
      members.forEach((m) => {
        const matchingSplit = expenseToEdit.splits?.find((s) => (s.user?._id || s.user) === m._id);
        initialSplits[m._id] = {
          selected: !!matchingSplit,
          percentage: matchingSplit?.percentage || '',
          exactAmount: matchingSplit?.amount || '',
          share: matchingSplit?.share || '1',
        };
      });
      setMemberSplits(initialSplits);
    } else {
      setDescription('');
      setAmount('');
      setCategory('others');
      setPayer(members[0]?._id || '');
      setSplitType('equal');
      setIsRecurring(false);
      setRecurringInterval('monthly');

      // Default member splits (all selected)
      const initialSplits = {};
      members.forEach((m) => {
        initialSplits[m._id] = {
          selected: true,
          percentage: '',
          exactAmount: '',
          share: '1',
        };
      });
      setMemberSplits(initialSplits);
    }
    setErrorMsg('');
  }, [isOpen, members, expenseToEdit, isEditMode]);

  if (!isOpen) return null;

  const handleSplitValueChange = (memberId, field, value) => {
    setMemberSplits((prev) => ({
      ...prev,
      [memberId]: {
        ...prev[memberId],
        [field]: value,
      },
    }));
  };

  const toggleMemberSelection = (memberId) => {
    setMemberSplits((prev) => ({
      ...prev,
      [memberId]: {
        ...prev[memberId],
        selected: !prev[memberId].selected,
      },
    }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!description.trim()) return setErrorMsg('Description is required.');
    if (!amount || Number(amount) <= 0) return setErrorMsg('Please enter a valid amount.');
    if (!payer) return setErrorMsg('Payer is required.');

    const parsedAmount = Number(amount);
    if (selectedMembers.length === 0) {
      return setErrorMsg('Please select at least one person to split with.');
    }

    // Build splits array for backend
    const splitsPayload = [];

    if (splitType === 'equal') {
      // Backend automatically divides amount equally among these members
      selectedMembers.forEach((mId) => {
        splitsPayload.push({
          user: mId,
          amount: parsedAmount / selectedMembers.length, // Placeholder computed locally, backend recalculates
        });
      });
    } else if (splitType === 'exact') {
      let sum = 0;
      for (const mId of selectedMembers) {
        const val = Number(memberSplits[mId].exactAmount);
        if (isNaN(val) || val <= 0) {
          return setErrorMsg('Exact split amounts must be positive numbers.');
        }
        sum += val;
        splitsPayload.push({
          user: mId,
          amount: val,
        });
      }
      if (Math.abs(sum - parsedAmount) > 0.02) {
        return setErrorMsg(`Sum of split amounts (₹${sum.toFixed(2)}) must equal total expense (₹${parsedAmount.toFixed(2)})`);
      }
    } else if (splitType === 'percentage') {
      let sumPct = 0;
      for (const mId of selectedMembers) {
        const val = Number(memberSplits[mId].percentage);
        if (isNaN(val) || val <= 0) {
          return setErrorMsg('Percentages must be positive numbers.');
        }
        sumPct += val;
        splitsPayload.push({
          user: mId,
          percentage: val,
          amount: (parsedAmount * val) / 100, // Placeholder, backend recalculates
        });
      }
      if (Math.abs(sumPct - 100) > 0.1) {
        return setErrorMsg(`Total percentages must sum to 100% (currently ${sumPct}%)`);
      }
    } else if (splitType === 'shares') {
      let sumShares = 0;
      for (const mId of selectedMembers) {
        const val = Number(memberSplits[mId].share);
        if (isNaN(val) || val <= 0) {
          return setErrorMsg('Shares must be positive numbers.');
        }
        sumShares += val;
        splitsPayload.push({
          user: mId,
          share: val,
          amount: 0, // Backend computes based on fractions
        });
      }
      if (sumShares <= 0) {
        return setErrorMsg('Sum of shares must be greater than 0');
      }
    }

    setIsSubmitting(true);
    try {
      const data = {
        group: groupId,
        description,
        amount: parsedAmount,
        category,
        payer,
        splitType,
        splits: splitsPayload,
        isRecurring,
        recurringInterval: isRecurring ? recurringInterval : 'none',
      };

      let res;
      if (isEditMode) {
        res = await API.put(`/expenses/${expenseToEdit._id}`, data);
      } else {
        res = await API.post('/expenses', data);
      }

      if (res.data.success) {
        onSuccess();
        onClose();
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || 'Error occurred while saving expense.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative my-8 animate-in zoom-in-95 duration-200">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-6">
          <h2 className="text-xl font-bold text-white">{isEditMode ? 'Edit Expense' : 'Add Expense'}</h2>
          <p className="text-xs text-slate-400 mt-1">Log sharing split details among group members</p>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            {/* Description */}
            <div className="flex flex-col gap-1.5 col-span-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Description
              </label>
              <input
                type="text"
                placeholder="e.g. Swiggy Lunch, Rent, Gas Bill"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-slate-950/60 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl py-2.5 px-3 text-sm text-slate-100 placeholder-slate-650 outline-none transition-all"
              />
            </div>

            {/* Amount */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Total Amount (₹)
              </label>
              <input
                type="number"
                step="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-slate-950/60 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl py-2.5 px-3 text-sm text-slate-100 placeholder-slate-650 outline-none transition-all"
              />
            </div>

            {/* Category */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-950/60 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl py-2.5 px-3 text-sm text-slate-100 outline-none transition-all cursor-pointer"
              >
                <option value="food">Food 🍔</option>
                <option value="travel">Travel ✈️</option>
                <option value="rent">Rent 🏠</option>
                <option value="utilities">Utilities ⚡</option>
                <option value="entertainment">Entertainment 🎬</option>
                <option value="others">Others 🏷️</option>
              </select>
            </div>

            {/* Payer */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Paid By
              </label>
              <select
                value={payer}
                onChange={(e) => setPayer(e.target.value)}
                className="w-full bg-slate-950/60 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl py-2.5 px-3 text-sm text-slate-100 outline-none transition-all cursor-pointer"
              >
                {members.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Split Type */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Split Type
              </label>
              <select
                value={splitType}
                onChange={(e) => setSplitType(e.target.value)}
                className="w-full bg-slate-950/60 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl py-2.5 px-3 text-sm text-slate-100 outline-none transition-all cursor-pointer"
              >
                <option value="equal">Equally (=)</option>
                <option value="exact">Exact Amount (₹)</option>
                <option value="percentage">Percentage (%)</option>
                <option value="shares">Shares (1.5x, etc)</option>
              </select>
            </div>
          </div>

          {/* Splitting Details List */}
          <div className="border border-slate-800/80 bg-slate-950/20 p-4 rounded-2xl flex flex-col gap-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <Info className="h-3.5 w-3.5 text-indigo-400" />
              Split parameters
            </h3>
            
            <div className="flex flex-col gap-2 max-h-[160px] overflow-y-auto pr-1">
              {members.map((m) => {
                const settings = memberSplits[m._id] || { selected: true, percentage: '', exactAmount: '', share: '1' };
                return (
                  <div key={m._id} className="flex items-center justify-between py-1 border-b border-slate-900/60 last:border-0 gap-3">
                    <label className="flex items-center gap-2.5 cursor-pointer select-none grow">
                      <input
                        type="checkbox"
                        checked={settings.selected}
                        onChange={() => toggleMemberSelection(m._id)}
                        className="rounded border-slate-800 bg-slate-950 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                      />
                      <span className={`text-sm ${settings.selected ? 'text-slate-100 font-medium' : 'text-slate-550 line-through'}`}>
                        {m.name}
                      </span>
                    </label>

                    {settings.selected && (
                      <div className="shrink-0 w-24">
                        {splitType === 'equal' && (
                          <span className="text-xs text-slate-500 font-bold block text-right">
                            {amount && selectedMembers.includes(m._id)
                              ? `₹${(Number(amount) / selectedMembers.length).toFixed(2)}`
                              : '='}
                          </span>
                        )}

                        {splitType === 'exact' && (
                          <div className="relative">
                            <span className="absolute inset-y-0 left-2 flex items-center text-xs text-slate-500 select-none">₹</span>
                            <input
                              type="number"
                              step="0.01"
                              placeholder="0.00"
                              value={settings.exactAmount}
                              onChange={(e) => handleSplitValueChange(m._id, 'exactAmount', e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded-lg py-1.5 pl-5 pr-2 outline-none text-right focus:border-indigo-500"
                            />
                          </div>
                        )}

                        {splitType === 'percentage' && (
                          <div className="relative">
                            <input
                              type="number"
                              placeholder="0"
                              value={settings.percentage}
                              onChange={(e) => handleSplitValueChange(m._id, 'percentage', e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded-lg py-1.5 pl-2 pr-5 outline-none text-right focus:border-indigo-500"
                            />
                            <span className="absolute inset-y-0 right-2 flex items-center text-xs text-slate-500 select-none">%</span>
                          </div>
                        )}

                        {splitType === 'shares' && (
                          <input
                            type="number"
                            placeholder="1"
                            value={settings.share}
                            onChange={(e) => handleSplitValueChange(m._id, 'share', e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded-lg py-1.5 px-2 outline-none text-right focus:border-indigo-500"
                          />
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recurring Expense Option */}
          <div className="border border-slate-800/80 bg-slate-950/20 p-4 rounded-2xl flex items-center justify-between gap-4">
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={() => setIsRecurring(!isRecurring)}
                className="rounded border-slate-800 bg-slate-950 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
              />
              <div>
                <span className="text-sm font-semibold text-slate-200 block">Recurring Expense</span>
                <span className="text-[10px] text-slate-500 block">Log automatically on a schedule</span>
              </div>
            </label>

            {isRecurring && (
              <select
                value={recurringInterval}
                onChange={(e) => setRecurringInterval(e.target.value)}
                className="bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-lg py-2 px-2.5 outline-none cursor-pointer"
              >
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 mt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-sm transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm transition-all flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-indigo-600/20 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                </>
              ) : (
                <>
                  {isEditMode ? 'Update Expense' : 'Add Expense'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddExpenseModal;
