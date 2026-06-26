import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API from '../utils/api';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { Plus, Users, Search, ArrowRight, ArrowUpRight, ArrowDownLeft, AlertCircle, PlusCircle, CheckCircle, Loader2, X } from 'lucide-react';

const DashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modals/Actions states
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [createError, setCreateError] = useState('');
  const [createLoading, setCreateLoading] = useState(false);

  const [showJoinForm, setShowJoinForm] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinSuccess, setJoinSuccess] = useState('');

  const fetchGroups = async () => {
    try {
      const res = await API.get('/groups');
      if (res.data.success) {
        setGroups(res.data.groups);
      }
    } catch (err) {
      console.error('Failed to fetch groups:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, []);

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    setCreateError('');
    if (!newGroupName.trim()) return setCreateError('Group name is required');

    setCreateLoading(true);
    try {
      const res = await API.post('/groups', {
        name: newGroupName,
        description: newGroupDesc,
      });

      if (res.data.success) {
        setNewGroupName('');
        setNewGroupDesc('');
        setShowCreateForm(false);
        fetchGroups();
        // Redirect to new group
        navigate(`/group/${res.data.group._id}`);
      }
    } catch (err) {
      setCreateError(err.response?.data?.message || 'Failed to create group');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleJoinGroup = async (e) => {
    e.preventDefault();
    setJoinError('');
    setJoinSuccess('');
    if (!joinCode.trim()) return setJoinError('Invite code is required');

    setJoinLoading(true);
    try {
      const res = await API.post('/groups/join', {
        inviteCode: joinCode.trim(),
      });

      if (res.data.success) {
        setJoinSuccess(res.data.message);
        setJoinCode('');
        setTimeout(() => {
          setShowJoinForm(false);
          setJoinSuccess('');
          fetchGroups();
        }, 1500);
      }
    } catch (err) {
      setJoinError(err.response?.data?.message || 'Failed to join group');
    } finally {
      setJoinLoading(false);
    }
  };

  // Compute Overall Balance Summary
  let totalOwedToYou = 0;
  let totalYouOwe = 0;

  groups.forEach((g) => {
    const bal = g.userNetBalance || 0;
    if (bal > 0) {
      totalOwedToYou += bal;
    } else if (bal < 0) {
      totalYouOwe += Math.abs(bal);
    }
  });

  const overallNetBalance = totalOwedToYou - totalYouOwe;

  // Filter groups
  const filteredGroups = groups.filter((g) =>
    g.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10 relative">
        {/* Ambient background glows */}
        <div className="absolute top-[10%] right-[10%] w-[400px] h-[400px] rounded-full bg-indigo-500/5 blur-[120px] pointer-events-none pulse-glow"></div>
        <div className="absolute bottom-[10%] left-[10%] w-[400px] h-[400px] rounded-full bg-blue-500/5 blur-[120px] pointer-events-none pulse-glow"></div>

        {/* Welcome Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 relative z-10">
          <div>
            <h1 className="text-3xl font-extrabold text-white">Hey, {user?.name || 'User'}!</h1>
            <p className="text-slate-400 text-sm mt-1">Here is your expense split summary across all groups</p>
          </div>
          
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setShowJoinForm(true);
                setShowCreateForm(false);
              }}
              className="py-2.5 px-4 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 hover:text-white text-sm font-semibold rounded-xl transition-all active:scale-95"
            >
              Join Group
            </button>
            <button
              onClick={() => {
                setShowCreateForm(true);
                setShowJoinForm(false);
              }}
              className="py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-indigo-600/15 flex items-center gap-1.5 transition-all active:scale-95"
            >
              <Plus className="h-4.5 w-4.5" /> Create Group
            </button>
          </div>
        </div>

        {/* Dashboard Balance Card Panel */}
        <div className="grid sm:grid-cols-3 gap-6 mb-10 relative z-10">
          {/* Net Balance */}
          <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-6 rounded-3xl flex flex-col justify-between shadow-md">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Overall Net Balance</span>
            <div className="mt-3 flex items-baseline gap-1">
              <span className={`text-3xl font-black ${overallNetBalance >= 0 ? 'text-emerald-400' : 'text-rose-500'}`}>
                {overallNetBalance >= 0 ? '+' : '-'}₹{Math.abs(overallNetBalance).toFixed(2)}
              </span>
            </div>
            <span className="text-[10px] text-slate-500 mt-2 block font-medium">
              {overallNetBalance >= 0 ? 'You are net positive' : 'You need to settle up'}
            </span>
          </div>

          {/* Owed to You */}
          <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-6 rounded-3xl flex flex-col justify-between shadow-md">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">You Are Owed</span>
              <ArrowUpRight className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-3 text-3xl font-black text-emerald-400">
              ₹{totalOwedToYou.toFixed(2)}
            </div>
            <span className="text-[10px] text-slate-500 mt-2 block font-medium">Accumulated from paid bills</span>
          </div>

          {/* You Owe */}
          <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-6 rounded-3xl flex flex-col justify-between shadow-md">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">You Owe</span>
              <ArrowDownLeft className="h-4 w-4 text-rose-500" />
            </div>
            <div className="mt-3 text-3xl font-black text-rose-500">
              ₹{totalYouOwe.toFixed(2)}
            </div>
            <span className="text-[10px] text-slate-500 mt-2 block font-medium">Debts to be settled</span>
          </div>
        </div>

        {/* Dynamic Action Forms */}
        {showCreateForm && (
          <div className="mb-8 p-6 bg-slate-900 border border-indigo-500/20 rounded-3xl relative z-10 animate-in fade-in duration-200">
            <button
              onClick={() => setShowCreateForm(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-lg font-bold text-white mb-4">Create New Group</h3>
            {createError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                <span>{createError}</span>
              </div>
            )}
            <form onSubmit={handleCreateGroup} className="grid md:grid-cols-3 gap-4 items-end">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Group Name</label>
                <input
                  type="text"
                  placeholder="e.g. Flat 302, Goa Trip 2026"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  className="bg-slate-950/60 border border-slate-850 focus:border-indigo-500 rounded-xl py-2.5 px-3.5 text-sm text-white placeholder-slate-650 outline-none"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Description</label>
                <input
                  type="text"
                  placeholder="e.g. Sharing rent and bills"
                  value={newGroupDesc}
                  onChange={(e) => setNewGroupDesc(e.target.value)}
                  className="bg-slate-950/60 border border-slate-850 focus:border-indigo-500 rounded-xl py-2.5 px-3.5 text-sm text-white placeholder-slate-650 outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={createLoading}
                className="py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2"
              >
                {createLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Create'}
              </button>
            </form>
          </div>
        )}

        {showJoinForm && (
          <div className="mb-8 p-6 bg-slate-900 border border-indigo-500/20 rounded-3xl relative z-10 animate-in fade-in duration-200">
            <button
              onClick={() => setShowJoinForm(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-lg font-bold text-white mb-4">Join Group</h3>
            {joinError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                <span>{joinError}</span>
              </div>
            )}
            {joinSuccess && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                <span>{joinSuccess}</span>
              </div>
            )}
            <form onSubmit={handleJoinGroup} className="grid md:grid-cols-2 gap-4 items-end">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Invite Code</label>
                <input
                  type="text"
                  placeholder="e.g. GRP-A1B2C3"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  className="bg-slate-950/60 border border-slate-850 focus:border-indigo-500 rounded-xl py-2.5 px-3.5 text-sm text-white placeholder-slate-650 outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={joinLoading}
                className="py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2"
              >
                {joinLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Join'}
              </button>
            </form>
          </div>
        )}

        {/* Groups Listing Area */}
        <div className="relative z-10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <h2 className="text-xl font-bold text-white">Your Groups</h2>
            
            {/* Search */}
            <div className="relative w-full sm:max-w-xs">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                <Search className="h-4 w-4" />
              </div>
              <input
                type="text"
                placeholder="Search groups..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl py-2 pl-9 pr-4 text-xs text-white placeholder-slate-600 outline-none transition-all"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
            </div>
          ) : filteredGroups.length === 0 ? (
            <div className="bg-slate-900/30 border border-slate-800 rounded-3xl p-16 text-center flex flex-col items-center gap-4">
              <Users className="h-12 w-12 text-slate-600" />
              <h3 className="text-base font-bold text-white">No Groups Found</h3>
              <p className="text-xs text-slate-450 max-w-xs">
                {searchQuery ? 'Try adjusting your search criteria.' : 'Create a group or ask your friends for their invite code to get started.'}
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {filteredGroups.map((g) => (
                <Link
                  key={g._id}
                  to={`/group/${g._id}`}
                  className="bg-slate-900/40 border border-slate-800/80 p-6 rounded-3xl flex flex-col justify-between hover:border-slate-700/80 transition-all hover:scale-101 shadow-sm flex flex-col gap-6"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-lg font-bold text-white hover:text-indigo-400 transition-colors">
                        {g.name}
                      </h3>
                      <p className="text-xs text-slate-450 mt-1 leading-relaxed line-clamp-1">
                        {g.description || 'No description provided.'}
                      </p>
                    </div>
                    <span className="text-[10px] text-slate-500 bg-slate-950 border border-slate-850 px-2.5 py-1 rounded-full font-bold select-none">
                      {g.inviteCode}
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-900/60 pt-4 text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-slate-500" /> {g.members?.length || 0} members
                    </span>

                    <div>
                      {g.userNetBalance === 0 ? (
                        <span className="text-slate-550 font-bold">Settled</span>
                      ) : g.userNetBalance > 0 ? (
                        <span className="text-emerald-400 font-bold">
                          Owed: +₹{g.userNetBalance.toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-rose-500 font-bold">
                          Owe: -₹{Math.abs(g.userNetBalance).toFixed(2)}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default DashboardPage;
