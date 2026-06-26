import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import API from '../utils/api';
import { X, Check, Smartphone, AlertCircle, Copy, CheckSquare, Loader2 } from 'lucide-react';

const SettleUpModal = ({ isOpen, onClose, transaction, groupId, onSettledSuccessfully }) => {
  const [upiTxnId, setUpiTxnId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen || !transaction) return null;

  const { from, to, amount } = transaction;
  const isPayeeUpiAvailable = to?.upiId && to?.upiId.trim().length > 0;

  // Construct UPI Deep Link URI
  const upiLink = isPayeeUpiAvailable
    ? `upi://pay?pa=${to.upiId}&pn=${encodeURIComponent(to.name)}&am=${amount}&tn=${encodeURIComponent('SplitSmart Settlement')}&cu=INR`
    : '';

  const copyToClipboard = () => {
    if (!upiLink) return;
    navigator.clipboard.writeText(upiLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRecordSettlement = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg('');
    try {
      const res = await API.post('/settlements', {
        group: groupId,
        payee: to._id,
        amount,
        upiTxnId,
      });

      if (res.data.success) {
        onSettledSuccessfully();
        onClose();
      } else {
        setErrorMsg('Failed to record settlement.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || 'Error occurred while saving settlement.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative animate-in zoom-in-95 duration-200">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-6">
          <h2 className="text-xl font-bold text-white">Settle Up Balance</h2>
          <p className="text-xs text-slate-400 mt-1">Record a payment from you to your group member</p>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-2xl flex flex-col gap-4 mb-6">
          <div className="flex justify-between items-center text-sm text-slate-400">
            <span>Payee (Recipient)</span>
            <span className="font-semibold text-white">{to.name}</span>
          </div>
          <div className="flex justify-between items-center text-sm text-slate-400">
            <span>UPI Address</span>
            <span className="font-semibold text-white text-xs">{isPayeeUpiAvailable ? to.upiId : 'Not Configured'}</span>
          </div>
          <div className="flex justify-between items-center text-base border-t border-slate-800/80 pt-3 text-slate-300">
            <span>Amount to Pay</span>
            <span className="text-xl font-extrabold text-emerald-400">₹{amount.toFixed(2)}</span>
          </div>
        </div>

        {/* UPI payment QR Code and Deep Link */}
        {isPayeeUpiAvailable ? (
          <div className="flex flex-col items-center gap-4 bg-slate-950/20 border border-slate-800/40 p-5 rounded-2xl mb-6">
            <div className="bg-white p-3 rounded-xl shadow-lg">
              <QRCodeSVG value={upiLink} size={150} level="M" includeMargin={false} />
            </div>
            <p className="text-[10px] text-slate-400 text-center max-w-[240px]">
              Scan this QR code with any UPI app (GPay, PhonePe, Paytm, BHIM) to pay.
            </p>

            <div className="flex gap-2 w-full mt-2">
              <a
                href={upiLink}
                className="flex-1 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all text-center flex items-center justify-center gap-1.5 active:scale-95"
              >
                <Smartphone className="h-4 w-4" /> Open UPI App
              </a>
              <button
                type="button"
                onClick={copyToClipboard}
                className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy URI'}
              </button>
            </div>
          </div>
        ) : (
          <div className="mb-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex gap-3 text-amber-400 text-xs leading-relaxed">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <div>
              <span className="font-semibold block mb-0.5">UPI Settling Disabled</span>
              {to.name} hasn't configured their UPI ID yet. Ask them to add it to their Profile page. In the meantime, you can make an external payment and record it manually below.
            </div>
          </div>
        )}

        <form onSubmit={handleRecordSettlement} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              UPI Reference / Txn ID (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. 123456789012"
              value={upiTxnId}
              onChange={(e) => setUpiTxnId(e.target.value)}
              className="w-full bg-slate-950/60 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl py-2.5 px-3 text-sm text-slate-100 placeholder-slate-600 outline-none transition-all"
            />
          </div>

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
              className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-sm transition-all flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-emerald-600/20 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Recording...
                </>
              ) : (
                <>
                  <CheckSquare className="h-4 w-4" /> Mark as Paid
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SettleUpModal;
