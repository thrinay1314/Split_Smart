import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import { User, Smartphone, Key, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

const ProfilePage = () => {
  const { user, updateProfile } = useAuth();
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm();

  // Populate form values when user context loads
  useEffect(() => {
    if (user) {
      setValue('name', user.name);
      setValue('upiId', user.upiId || '');
      setValue('phone', user.phone || '');
    }
  }, [user, setValue]);

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const payload = {
        name: data.name,
        upiId: data.upiId,
        phone: data.phone,
      };

      // Check if new password fields are filled
      if (data.newPassword || data.currentPassword || data.confirmNewPassword) {
        if (!data.currentPassword) {
          setErrorMsg('Please enter your current password to make changes.');
          setIsSubmitting(false);
          return;
        }
        if (!data.newPassword) {
          setErrorMsg('Please enter your new password.');
          setIsSubmitting(false);
          return;
        }
        if (data.newPassword.length < 6) {
          setErrorMsg('New password must be at least 6 characters.');
          setIsSubmitting(false);
          return;
        }
        if (data.newPassword !== data.confirmNewPassword) {
          setErrorMsg('New passwords do not match.');
          setIsSubmitting(false);
          return;
        }
        
        payload.currentPassword = data.currentPassword;
        payload.newPassword = data.newPassword;
      }

      const res = await updateProfile(payload);
      if (res.success) {
        setSuccessMsg('Profile updated successfully!');
        // Reset password fields
        setValue('currentPassword', '');
        setValue('newPassword', '');
        setValue('confirmNewPassword', '');
      } else {
        setErrorMsg(res.message);
      }
    } catch (error) {
      setErrorMsg('Failed to update profile. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-12 relative">
        <div className="absolute top-[20%] left-[20%] w-[350px] h-[350px] rounded-full bg-indigo-600/5 blur-[120px] pointer-events-none"></div>

        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-white">Profile Settings</h1>
          <p className="text-slate-400 text-sm mt-1">Manage your account information and payment configuration</p>
        </div>

        <div className="grid md:grid-cols-12 gap-8 items-start relative z-10">
          {/* Form container */}
          <div className="md:col-span-8 bg-slate-900/60 backdrop-blur-xl border border-slate-800/80 p-8 rounded-3xl shadow-xl">
            {errorMsg && (
              <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-start gap-3 text-rose-400 text-sm">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-3 text-emerald-400 text-sm">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
              {/* Name */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Full Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <User className="h-4 w-4" />
                  </div>
                  <input
                    type="text"
                    placeholder="John Doe"
                    className={`w-full bg-slate-950/60 border ${
                      errors.name ? 'border-rose-500/50' : 'border-slate-800'
                    } focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-600 outline-none transition-all`}
                    {...register('name', { required: 'Name is required' })}
                  />
                </div>
                {errors.name && (
                  <span className="text-xs text-rose-400 flex items-center gap-1 font-medium mt-1">
                    <AlertCircle className="h-3 w-3" /> {errors.name.message}
                  </span>
                )}
              </div>

              {/* Email (Disabled) */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Email Address (Cannot be changed)
                </label>
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="w-full bg-slate-950/20 border border-slate-900/60 text-slate-500 rounded-xl py-3 px-4 text-sm cursor-not-allowed"
                />
              </div>

              {/* UPI ID */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex justify-between">
                  <span>UPI ID (for receiving settlements)</span>
                  <span className="text-[10px] text-indigo-400 font-bold lowercase tracking-normal">Required for UPI settling</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <span className="text-sm font-semibold select-none">@</span>
                  </div>
                  <input
                    type="text"
                    placeholder="john@okhdfcbank"
                    className="w-full bg-slate-950/60 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-600 outline-none transition-all"
                    {...register('upiId')}
                  />
                </div>
              </div>

              {/* Phone */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Phone Number
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Smartphone className="h-4 w-4" />
                  </div>
                  <input
                    type="text"
                    placeholder="9876543210"
                    className="w-full bg-slate-950/60 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-600 outline-none transition-all"
                    {...register('phone')}
                  />
                </div>
              </div>

              {/* Reset Password Section */}
              <div className="border-t border-slate-800/80 pt-6 flex flex-col gap-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Change Password</h3>
                
                {/* Current Password */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Current Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                      <Key className="h-4 w-4" />
                    </div>
                    <input
                      type="password"
                      placeholder="••••••••"
                      className="w-full bg-slate-950/60 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-600 outline-none transition-all"
                      {...register('currentPassword')}
                    />
                  </div>
                </div>

                {/* New Password */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    New Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                      <Key className="h-4 w-4" />
                    </div>
                    <input
                      type="password"
                      placeholder="••••••••"
                      className="w-full bg-slate-950/60 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-600 outline-none transition-all"
                      {...register('newPassword')}
                    />
                  </div>
                </div>

                {/* Confirm New Password */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                      <Key className="h-4 w-4" />
                    </div>
                    <input
                      type="password"
                      placeholder="••••••••"
                      className="w-full bg-slate-950/60 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl py-3 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-600 outline-none transition-all"
                      {...register('confirmNewPassword')}
                    />
                  </div>
                </div>
              </div>

              {/* Save changes */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-all hover:shadow-lg hover:shadow-indigo-600/30 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed active:scale-98"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Saving Changes...
                  </>
                ) : (
                  'Save Settings'
                )}
              </button>
            </form>
          </div>

          {/* Quick info card */}
          <div className="md:col-span-4 bg-slate-900/30 border border-slate-800 p-6 rounded-3xl flex flex-col gap-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">UPI Information</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Configuring your UPI ID is critical on SplitSmart. This allows your friends to settle balances by tapping "Settle Up" which uses a secure UPI payment link (`upi://pay`).
            </p>
            <div className="p-3 bg-indigo-500/5 rounded-xl border border-indigo-500/10 text-xs text-indigo-400 font-medium">
              Format: name@bankname or phone@upi
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProfilePage;
