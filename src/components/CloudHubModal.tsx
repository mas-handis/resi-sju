import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookUser,
  ClipboardList,
  Database,
  Eye,
  EyeOff,
  History,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  Package,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { getSenderPresetFullLabel } from '../constants';
import { AppMode, SavedRecipient, ShipmentActionType, ShipmentRecord } from '../types';
import { ADMIN_USERNAME, loginAdmin, logoutAdmin } from '../utils/adminAuth';

export type CloudHubTab = 'addresses' | 'history';

const MAX_PUBLIC_ITEMS = 5;

const ACTION_LABELS: Record<ShipmentActionType, string> = {
  save: 'Disimpan',
  print: 'Dicetak',
  pdf: 'Unduh PDF',
  excel: 'Unduh Excel',
};

interface CloudHubModalProps {
  isOpen: boolean;
  initialTab?: CloudHubTab;
  onClose: () => void;
  recipients: SavedRecipient[];
  history: ShipmentRecord[];
  appMode: AppMode;
  isAdmin: boolean;
  onAdminAuthChange: (loggedIn: boolean) => void;
  onOpenDatabaseDashboard: () => void;
  isSyncing?: boolean;
  isCloudConnected?: boolean;
  onRefresh?: () => Promise<void>;
  onSaveRecipientManual: (input: {
    recipientName: string;
    address: string;
    phone: string;
    lastItemName: string;
  }) => Promise<void>;
  onUseRecipient: (recipient: SavedRecipient) => void;
  onDeleteRecipient: (id: string) => Promise<void>;
  onLoadRecord: (record: ShipmentRecord) => void;
  onDeleteRecord: (id: string) => Promise<void>;
}

export const CloudHubModal: React.FC<CloudHubModalProps> = ({
  isOpen,
  initialTab = 'addresses',
  onClose,
  recipients,
  history,
  appMode,
  isAdmin,
  onAdminAuthChange,
  onOpenDatabaseDashboard,
  isSyncing = false,
  isCloudConnected = false,
  onRefresh,
  onSaveRecipientManual,
  onUseRecipient,
  onDeleteRecipient,
  onLoadRecord,
  onDeleteRecord,
}) => {
  const [activeTab, setActiveTab] = useState<CloudHubTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'all' | AppMode>('all');

  // Admin Login gate (renders front-and-center inside modal so it is never off-screen)
  const [showAdminGate, setShowAdminGate] = useState(false);
  const [adminUserInput, setAdminUserInput] = useState('');
  const [adminPassInput, setAdminPassInput] = useState('');
  const [showAdminPass, setShowAdminPass] = useState(false);
  const [adminLoginError, setAdminLoginError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const modalBodyRef = useRef<HTMLDivElement | null>(null);
  const adminUserInputRef = useRef<HTMLInputElement | null>(null);

  // Manual address creation form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newItem, setNewItem] = useState('');
  const [savingManual, setSavingManual] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setShowAdminGate(false);
      setAdminLoginError(null);
      setShowAdminPass(false);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showAdminGate) {
          setShowAdminGate(false);
          setAdminLoginError(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, showAdminGate, onClose]);

  const openAdminGate = () => {
    setAdminLoginError(null);
    setShowAdminGate(true);
    requestAnimationFrame(() => {
      if (modalBodyRef.current) {
        modalBodyRef.current.scrollTop = 0;
      }
      adminUserInputRef.current?.focus({ preventScroll: true });
    });
  };

  const filteredRecipients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return recipients;
    return recipients.filter(
      (r) =>
        r.recipientName.toLowerCase().includes(q) ||
        r.address.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        r.lastItemName.toLowerCase().includes(q)
    );
  }, [recipients, searchQuery]);

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return history.filter((h) => {
      if (historyFilter !== 'all' && h.docType !== historyFilter) return false;
      if (!q) return true;
      return (
        h.title.toLowerCase().includes(q) ||
        h.recipientSummary.toLowerCase().includes(q)
      );
    });
  }, [history, historyFilter, searchQuery]);

  const visibleRecipients = isAdmin
    ? filteredRecipients
    : filteredRecipients.slice(0, MAX_PUBLIC_ITEMS);

  const visibleHistory = isAdmin
    ? filteredHistory
    : filteredHistory.slice(0, MAX_PUBLIC_ITEMS);

  if (!isOpen) return null;

  const handleAdminLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = loginAdmin(adminUserInput, adminPassInput);
    if (!res.ok) {
      setAdminLoginError(res.error ?? 'Username atau Password salah.');
      return;
    }
    setAdminLoginError(null);
    setAdminPassInput('');
    setShowAdminGate(false);
    onAdminAuthChange(true);
  };

  const handleAdminLogout = () => {
    logoutAdmin();
    onAdminAuthChange(false);
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || savingManual) return;
    setSavingManual(true);
    try {
      await onSaveRecipientManual({
        recipientName: newName.trim(),
        address: newAddress.trim(),
        phone: newPhone.trim(),
        lastItemName: newItem.trim(),
      });
      setNewName('');
      setNewAddress('');
      setNewPhone('');
      setNewItem('');
      setShowAddForm(false);
    } finally {
      setSavingManual(false);
    }
  };

  const formatDateTime = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Riwayat Penggunaan dan Buku Alamat"
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-slate-950/65"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[90vh] max-h-[90dvh] flex flex-col rounded-2xl border border-emerald-200 dark:border-white/15 bg-white dark:bg-[#0D1E18] shadow-[0_24px_60px_rgba(0,0,0,0.42)] overflow-hidden"
      >
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-5 py-3 bg-gradient-to-r from-emerald-50 to-orange-50 dark:from-[#122921] dark:to-[#1B2219] border-b border-emerald-200/80 dark:border-white/10">
          <div className="flex items-center gap-2.5 min-w-0 flex-1 basis-[200px]">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-500 to-orange-500 text-white flex items-center justify-center shadow-sm flex-shrink-0">
              <BookUser className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                Riwayat &amp; Buku Alamat
              </h2>
              <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 truncate">
                {isAdmin
                  ? `Admin aktif (${ADMIN_USERNAME}) • Akses penuh`
                  : isCloudConnected
                  ? 'Database bersama • Maks. 5 data terbaru'
                  : 'Tersimpan otomatis saat Simpan/Cetak/Ekspor'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDatabaseDashboard();
              }}
              className="touch-manipulation cursor-pointer inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-orange-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-xs hover:opacity-95 active:scale-[0.98] transition-all"
              title="Buka Dashboard Database Khusus"
            >
              <Database className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Dashboard Database</span>
              <span className="sm:hidden">Database</span>
            </button>
            {isAdmin ? (
              <button
                type="button"
                onClick={handleAdminLogout}
                className="touch-manipulation cursor-pointer inline-flex items-center gap-1 rounded-full border border-rose-300 dark:border-rose-400/30 bg-rose-50 dark:bg-rose-500/20 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 dark:text-rose-200 hover:bg-rose-100 active:scale-[0.98]"
                title="Keluar mode Admin"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Keluar Admin</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (showAdminGate) {
                    setShowAdminGate(false);
                  } else {
                    openAdminGate();
                  }
                }}
                className={`touch-manipulation cursor-pointer inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-bold active:scale-[0.98] transition-colors ${
                  showAdminGate
                    ? 'border-orange-500 bg-orange-500 text-white'
                    : 'border-orange-300 dark:border-orange-400/40 bg-orange-50 dark:bg-orange-500/20 text-orange-800 dark:text-orange-200 hover:bg-orange-100'
                }`}
                title="Masuk sebagai Admin untuk melihat seluruh data & menghapus"
              >
                <Lock className="w-3 h-3" />
                <span>Login Admin</span>
              </button>
            )}
            {onRefresh && (
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => void onRefresh()}
                className="touch-manipulation cursor-pointer inline-flex items-center gap-1 rounded-full border border-emerald-200 dark:border-white/15 bg-white dark:bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-200 hover:bg-emerald-50 dark:hover:bg-white/20 disabled:opacity-50 transition-colors"
                title="Muat ulang data terbaru dari database"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span className="hidden md:inline">Muat Ulang</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="touch-manipulation cursor-pointer p-1.5 rounded-full text-slate-500 hover:text-slate-900 hover:bg-emerald-500/15 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/15 transition-colors"
              aria-label="Tutup modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs (hidden while centered Admin Login gate is focused) */}
        {(!showAdminGate || isAdmin) && (
          <div className="flex items-center gap-1.5 px-4 sm:px-5 py-2.5 bg-emerald-50/80 dark:bg-[#0A1713] border-b border-emerald-200/60 dark:border-white/10 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('addresses')}
              className={`touch-manipulation cursor-pointer inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                activeTab === 'addresses'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-white/10'
              }`}
            >
              <BookUser className="w-3.5 h-3.5" />
              Buku Alamat ({isAdmin ? recipients.length : Math.min(recipients.length, MAX_PUBLIC_ITEMS)})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`touch-manipulation cursor-pointer inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                activeTab === 'history'
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-white/10'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              Riwayat Pengiriman ({isAdmin ? history.length : Math.min(history.length, MAX_PUBLIC_ITEMS)})
            </button>
          </div>
        )}

        {/* Body */}
        <div
          ref={modalBodyRef}
          className="flex-1 overflow-y-auto overscroll-contain custom-scrollbar p-4 sm:p-5 space-y-4"
        >
          {showAdminGate && !isAdmin ? (
            <div className="min-h-[280px] flex items-center justify-center py-2">
              <form
                onSubmit={handleAdminLoginSubmit}
                className="w-full max-w-md rounded-2xl border border-orange-300/90 dark:border-orange-400/35 bg-orange-50/75 dark:bg-[#142922] p-5 sm:p-6 shadow-md space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-500 to-orange-500 text-white flex items-center justify-center flex-shrink-0">
                      <Lock className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                        Login Admin Diperlukan
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        Masuk untuk melihat seluruh riwayat/alamat atau menghapus data.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAdminGate(false);
                      setAdminLoginError(null);
                    }}
                    aria-label="Kembali ke daftar"
                    className="touch-manipulation cursor-pointer p-1.5 rounded-full text-slate-500 hover:bg-white dark:text-slate-300 dark:hover:bg-white/10"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="modal-admin-username"
                      className="block text-xs font-bold text-emerald-900 dark:text-emerald-200 mb-1"
                    >
                      Username
                    </label>
                    <input
                      ref={adminUserInputRef}
                      id="modal-admin-username"
                      type="text"
                      required
                      autoComplete="username"
                      value={adminUserInput}
                      onChange={(e) => {
                        setAdminUserInput(e.target.value);
                        if (adminLoginError) setAdminLoginError(null);
                      }}
                      placeholder="Masukkan username"
                      className="w-full rounded-xl border border-emerald-200 dark:border-white/15 bg-white dark:bg-black/35 px-3 py-2.5 text-base sm:text-sm font-medium text-slate-900 dark:text-white focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-500/25"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="modal-admin-password"
                      className="block text-xs font-bold text-emerald-900 dark:text-emerald-200 mb-1"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="modal-admin-password"
                        type={showAdminPass ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={adminPassInput}
                        onChange={(e) => {
                          setAdminPassInput(e.target.value);
                          if (adminLoginError) setAdminLoginError(null);
                        }}
                        placeholder="Masukkan password"
                        className="w-full rounded-xl border border-emerald-200 dark:border-white/15 bg-white dark:bg-black/35 pl-3 pr-10 py-2.5 text-base sm:text-sm font-medium text-slate-900 dark:text-white focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-500/25"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAdminPass((v) => !v)}
                        aria-label={showAdminPass ? 'Sembunyikan password' : 'Lihat password'}
                        className="touch-manipulation cursor-pointer absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
                      >
                        {showAdminPass ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {adminLoginError && (
                  <p className="rounded-xl border border-rose-300 dark:border-rose-400/40 bg-rose-50 dark:bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-200">
                    {adminLoginError}
                  </p>
                )}

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                  <button
                    type="submit"
                    className="touch-manipulation cursor-pointer flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-orange-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:opacity-95 active:scale-[0.98] transition-all"
                  >
                    <LogIn className="w-4 h-4" />
                    Masuk Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAdminGate(false);
                      setAdminLoginError(null);
                    }}
                    className="touch-manipulation cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-300 dark:border-white/20 bg-white dark:bg-white/10 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-white hover:bg-slate-50 dark:hover:bg-white/20"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Kembali
                  </button>
                </div>

                <div className="pt-2 border-t border-orange-200/70 dark:border-white/10 flex justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenDatabaseDashboard();
                    }}
                    className="touch-manipulation cursor-pointer inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:underline py-1"
                  >
                    <Database className="w-3.5 h-3.5" />
                    Atau buka halaman khusus Dashboard Database →
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <>
          {activeTab === 'addresses' && (
            <>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama sekolah, toko, alamat, atau no HP..."
                    className="w-full rounded-xl border border-emerald-200 dark:border-white/15 bg-white dark:bg-black/25 pl-9 pr-3 py-2 text-xs font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-orange-400 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddForm((v) => !v)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:from-emerald-400 hover:to-teal-400 transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Alamat Manual
                </button>
              </div>

              {showAddForm && (
                <form
                  onSubmit={handleManualSubmit}
                  className="rounded-xl border border-emerald-200 dark:border-white/15 bg-emerald-50/70 dark:bg-white/[0.05] p-3.5 space-y-2.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-emerald-900 dark:text-emerald-200 mb-1">
                        Nama Penerima / Instansi *
                      </label>
                      <input
                        type="text"
                        required
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="Contoh: TK ABA Kauman Yogyakarta"
                        className="w-full rounded-lg border border-emerald-200 dark:border-white/15 bg-white dark:bg-black/25 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-emerald-900 dark:text-emerald-200 mb-1">
                        Nomor HP / Telepon
                      </label>
                      <input
                        type="text"
                        value={newPhone}
                        onChange={(e) => setNewPhone(e.target.value)}
                        placeholder="0812-3456-7890"
                        className="w-full rounded-lg border border-emerald-200 dark:border-white/15 bg-white dark:bg-black/25 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-emerald-900 dark:text-emerald-200 mb-1">
                      Alamat Lengkap
                    </label>
                    <textarea
                      rows={2}
                      value={newAddress}
                      onChange={(e) => setNewAddress(e.target.value)}
                      placeholder="Jl. Kauman GM I/163, Yogyakarta"
                      className="w-full rounded-lg border border-emerald-200 dark:border-white/15 bg-white dark:bg-black/25 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2">
                    <div className="flex-1">
                      <label className="block text-[11px] font-bold text-emerald-900 dark:text-emerald-200 mb-1">
                        Pesanan Biasanya (Opsional)
                      </label>
                      <input
                        type="text"
                        value={newItem}
                        onChange={(e) => setNewItem(e.target.value)}
                        placeholder="BUKU PAKET KELOMPOK A"
                        className="w-full rounded-lg border border-emerald-200 dark:border-white/15 bg-white dark:bg-black/25 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={savingManual}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-4 py-1.5 text-xs font-bold text-white hover:bg-orange-400 disabled:opacity-50"
                    >
                      {savingManual && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      Simpan Alamat
                    </button>
                  </div>
                </form>
              )}

              {visibleRecipients.length === 0 ? (
                <div className="rounded-xl border border-dashed border-emerald-200 dark:border-white/15 p-8 text-center">
                  <BookUser className="w-8 h-8 mx-auto text-emerald-500/70 mb-2" />
                  <p className="text-sm font-bold text-slate-800 dark:text-white">
                    Belum ada alamat tersimpan
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Alamat yang Anda cetak, unduh PDF/Excel, atau simpan otomatis akan muncul di sini dan direkomendasikan saat mengetik.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {visibleRecipients.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-xl border border-emerald-200/80 dark:border-white/12 bg-white dark:bg-white/[0.04] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {rec.recipientName}
                          </span>
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-orange-500/15 dark:bg-orange-500/25 px-2 py-0.5 text-[10px] font-bold text-orange-700 dark:text-orange-200 flex-shrink-0">
                            <Star className="w-2.5 h-2.5 fill-current" />
                            Dipakai {rec.useCount}x
                          </span>
                        </div>
                        {rec.address && (
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 pl-5">
                            {rec.address.replace(/\n/g, ', ')}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-3 pl-5 text-[11px] text-slate-500 dark:text-slate-400">
                          {rec.phone && (
                            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-medium">
                              <Phone className="w-3 h-3" />
                              {rec.phone}
                            </span>
                          )}
                          {rec.lastItemName && (
                            <span className="inline-flex items-center gap-1">
                              <Package className="w-3 h-3 text-orange-500" />
                              {rec.lastItemName}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onUseRecipient(rec);
                            onClose();
                          }}
                          className="touch-manipulation cursor-pointer inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-3 py-1.5 text-xs font-bold text-white hover:from-emerald-400 hover:to-teal-400 transition-all shadow-xs"
                        >
                          Pakai ke {appMode === 'surat_jalan' ? 'Surat Jalan' : 'Resi'}
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === rec.id}
                          onClick={async () => {
                            if (!isAdmin) {
                              openAdminGate();
                              return;
                            }
                            setDeletingId(rec.id);
                            try {
                              await onDeleteRecipient(rec.id);
                            } finally {
                              setDeletingId(null);
                            }
                          }}
                          title={
                            isAdmin
                              ? 'Hapus alamat'
                              : 'Login admin terlebih dahulu untuk menghapus alamat'
                          }
                          className={`touch-manipulation cursor-pointer p-2 rounded-full transition-colors disabled:opacity-50 ${
                            isAdmin
                              ? 'text-rose-600 hover:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25'
                              : 'text-slate-400 hover:bg-orange-500/15 hover:text-orange-600 dark:text-slate-400 dark:hover:text-orange-300'
                          }`}
                        >
                          {deletingId === rec.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isAdmin ? (
                            <Trash2 className="w-3.5 h-3.5" />
                          ) : (
                            <Lock className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}

                  {!isAdmin && (
                    <div className="rounded-xl border border-emerald-200/80 dark:border-white/12 bg-emerald-50/75 dark:bg-white/[0.04] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <p className="text-[11px] font-medium text-emerald-900 dark:text-emerald-200">
                        Menampilkan maksimal <span className="font-bold">5 alamat</span>. Login admin untuk melihat semua alamat &amp; menghapus data.
                      </p>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button
                          type="button"
                          onClick={openAdminGate}
                          className="touch-manipulation cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-full bg-orange-500 px-4 py-2 min-h-[36px] text-xs font-bold text-white hover:bg-orange-400 active:scale-[0.98] shadow-xs transition-all"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          Login Admin
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {activeTab === 'history' && (
            <>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nomor surat jalan atau penerima..."
                    className="w-full rounded-xl border border-emerald-200 dark:border-white/15 bg-white dark:bg-black/25 pl-9 pr-3 py-2 text-xs font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-orange-400 focus:outline-none"
                  />
                </div>
                <div className="inline-flex rounded-xl border border-emerald-200 dark:border-white/15 bg-emerald-50/60 dark:bg-black/20 p-1">
                  {(['all', 'resi', 'surat_jalan'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setHistoryFilter(f)}
                      className={`touch-manipulation cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                        historyFilter === f
                          ? 'bg-orange-500 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {f === 'all' ? 'Semua' : f === 'resi' ? 'Resi' : 'Surat Jalan'}
                    </button>
                  ))}
                </div>
              </div>

              {visibleHistory.length === 0 ? (
                <div className="rounded-xl border border-dashed border-orange-200 dark:border-white/15 p-8 text-center">
                  <History className="w-8 h-8 mx-auto text-orange-500/70 mb-2" />
                  <p className="text-sm font-bold text-slate-800 dark:text-white">
                    Belum ada riwayat tersimpan
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Riwayat akan otomatis masuk saat Anda klik <span className="font-bold">Simpan</span>, <span className="font-bold">Cetak</span>, <span className="font-bold">Download PDF</span>, atau <span className="font-bold">Download Excel</span>.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {visibleHistory.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-xl border border-emerald-200/80 dark:border-white/12 bg-white dark:bg-white/[0.04] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${
                              rec.docType === 'surat_jalan'
                                ? 'bg-orange-500'
                                : 'bg-emerald-500'
                            }`}
                          >
                            {rec.docType === 'surat_jalan' ? (
                              <ClipboardList className="w-3 h-3" />
                            ) : (
                              <Package className="w-3 h-3" />
                            )}
                            {rec.docType === 'surat_jalan' ? 'Surat Jalan' : 'Resi'}
                          </span>
                          <span className="rounded-full bg-slate-100 dark:bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:text-slate-200">
                            {getSenderPresetFullLabel(rec.presetId)}
                          </span>
                          {rec.lastAction && (
                            <span className="rounded-full bg-emerald-500/15 dark:bg-emerald-500/25 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-200">
                              {ACTION_LABELS[rec.lastAction]}
                            </span>
                          )}
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            {formatDateTime(rec.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {rec.title}
                        </p>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300">
                          {rec.itemCount}{' '}
                          {rec.docType === 'surat_jalan' ? 'lembar' : 'resi'}
                          {rec.totalKoli > 0 ? ` • ${rec.totalKoli} Koli` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onLoadRecord(rec);
                            onClose();
                          }}
                          className="touch-manipulation cursor-pointer inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-3 py-1.5 text-xs font-bold text-white hover:from-orange-400 hover:to-amber-400 transition-all shadow-xs"
                        >
                          Muat ke Editor
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === rec.id}
                          onClick={async () => {
                            if (!isAdmin) {
                              openAdminGate();
                              return;
                            }
                            setDeletingId(rec.id);
                            try {
                              await onDeleteRecord(rec.id);
                            } finally {
                              setDeletingId(null);
                            }
                          }}
                          title={
                            isAdmin
                              ? 'Hapus riwayat'
                              : 'Login admin terlebih dahulu untuk menghapus riwayat'
                          }
                          className={`touch-manipulation cursor-pointer p-2 rounded-full transition-colors disabled:opacity-50 ${
                            isAdmin
                              ? 'text-rose-600 hover:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25'
                              : 'text-slate-400 hover:bg-orange-500/15 hover:text-orange-600 dark:text-slate-400 dark:hover:text-orange-300'
                          }`}
                        >
                          {deletingId === rec.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isAdmin ? (
                            <Trash2 className="w-3.5 h-3.5" />
                          ) : (
                            <Lock className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}

                  {!isAdmin && (
                    <div className="rounded-xl border border-orange-200/80 dark:border-white/12 bg-orange-50/75 dark:bg-white/[0.04] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <p className="text-[11px] font-medium text-orange-950 dark:text-orange-200">
                        Menampilkan maksimal <span className="font-bold">5 transaksi terakhir</span>. Login admin untuk melihat semua resi &amp; surat jalan atau menghapus riwayat.
                      </p>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button
                          type="button"
                          onClick={openAdminGate}
                          className="touch-manipulation cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-full bg-orange-500 px-4 py-2 min-h-[36px] text-xs font-bold text-white hover:bg-orange-400 active:scale-[0.98] shadow-xs transition-all"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          Login Admin
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
