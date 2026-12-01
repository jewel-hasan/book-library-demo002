import { useMemo, useState } from 'react';
import { BookUp2, CheckCircle2, Clock, RotateCcw, Search } from 'lucide-react';
import { VALIDATION_LIMITS, type BookRecord, type LoanRecord, type MemberRecord } from '../types';

interface CirculationViewProps {
  loans: LoanRecord[];
  books: BookRecord[];
  members: MemberRecord[];
  isSignedIn: boolean;
  loading: boolean;
  onRequireAuth: () => void;
  onOpenIssueModal: () => void;
  onOpenReturnModal: (loan: LoanRecord) => void;
  onRenewLoan: (loan: LoanRecord) => Promise<void>;
}

function daysBetween(startIso: string, endIso: string): number {
  const start = new Date(startIso + 'T00:00:00');
  const end = new Date(endIso + 'T00:00:00');
  return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
}

export function CirculationView({
  loans,
  isSignedIn,
  loading,
  onRequireAuth,
  onOpenIssueModal,
  onOpenReturnModal,
  onRenewLoan,
}: CirculationViewProps) {
  const [tab, setTab] = useState<'active' | 'overdue' | 'returned'>('active');
  const [search, setSearch] = useState('');
  const [renewingId, setRenewingId] = useState<string | null>(null);

  const todayIso = new Date().toISOString().slice(0, 10);

  const counts = useMemo(() => {
    const active = loans.filter((l) => l.status === 'Active');
    const overdue = active.filter((l) => l.dueDate < todayIso);
    const returned = loans.filter((l) => l.status === 'Returned');
    return { active: active.length, overdue: overdue.length, returned: returned.length };
  }, [loans, todayIso]);

  const filteredLoans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return loans.filter((l) => {
      if (tab === 'active' && l.status !== 'Active') return false;
      if (tab === 'overdue' && (l.status !== 'Active' || l.dueDate >= todayIso)) return false;
      if (tab === 'returned' && l.status !== 'Returned') return false;
      if (!q) return true;
      return (
        l.bookTitleBn.toLowerCase().includes(q) ||
        l.bookTitleEn.toLowerCase().includes(q) ||
        l.memberName.toLowerCase().includes(q) ||
        l.memberCode.toLowerCase().includes(q)
      );
    });
  }, [loans, tab, search, todayIso]);

  async function handleRenew(loan: LoanRecord) {
    if (!isSignedIn) {
      onRequireAuth();
      return;
    }
    setRenewingId(loan.id);
    try {
      await onRenewLoan(loan);
    } finally {
      setRenewingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DFD3] pb-5">
        <div>
          <p className="text-xs tracking-widest uppercase text-[#57534E] mb-1">
            বই লেনদেন · Circulation Desk
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1C1917]">
            Lending Register &amp; Returns
          </h1>
        </div>
        <button
          type="button"
          onClick={() => (isSignedIn ? onOpenIssueModal() : onRequireAuth())}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#9A3412] text-white rounded-lg hover:bg-[#7C2D12] transition-colors whitespace-nowrap shrink-0"
        >
          <BookUp2 className="w-4 h-4" aria-hidden="true" />
          Issue Book
        </button>
      </div>

      {/* Segmented Tabs + Search */}
      <div className="bg-white border border-[#E5DFD3] rounded-xl p-4 flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div className="flex items-center gap-1 p-1 bg-[#F4EFE6] rounded-lg">
          <button
            type="button"
            onClick={() => setTab('active')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tab === 'active'
                ? 'bg-white text-[#1C1917] shadow-sm'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            Active Loans ({counts.active})
          </button>
          <button
            type="button"
            onClick={() => setTab('overdue')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tab === 'overdue'
                ? 'bg-white text-[#B91C1C] shadow-sm'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            Overdue ({counts.overdue})
          </button>
          <button
            type="button"
            onClick={() => setTab('returned')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tab === 'returned'
                ? 'bg-white text-[#1C1917] shadow-sm'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            Returned ({counts.returned})
          </button>
        </div>

        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-[#57534E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by book title or member..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
          />
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-[#E5DFD3] rounded-xl p-6 space-y-3 animate-pulse">
          {[1, 2, 3].map((row) => (
            <div key={row} className="h-12 bg-[#EFE9DE] rounded" />
          ))}
        </div>
      ) : filteredLoans.length === 0 ? (
        <div className="bg-white border border-[#E5DFD3] rounded-xl p-12 text-center">
          <h2 className="font-editorial text-2xl font-semibold text-[#1C1917] mb-2">
            {tab === 'overdue'
              ? 'No overdue books'
              : tab === 'returned'
              ? 'No returned loans logged yet'
              : 'No active loans'}
          </h2>
          <p className="text-sm text-[#57534E] mb-6">
            {tab === 'overdue'
              ? 'Every reader is currently within their borrowing window.'
              : 'Issue a Bengali book to a registered member to start tracking circulation.'}
          </p>
          {tab === 'active' && (
            <button
              type="button"
              onClick={() => (isSignedIn ? onOpenIssueModal() : onRequireAuth())}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#9A3412] text-white rounded-lg hover:bg-[#7C2D12]"
            >
              <BookUp2 className="w-4 h-4" aria-hidden="true" />
              Issue Book
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white border border-[#E5DFD3] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5DFD3] bg-[#FBF9F5] text-xs font-medium text-[#57534E]">
                  <th className="py-3 px-4">Book Title</th>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Issued</th>
                  <th className="py-3 px-4">{tab === 'returned' ? 'Returned' : 'Due Date'}</th>
                  <th className="py-3 px-4">Standing</th>
                  <th className="py-3 px-4 text-right">Fine (BDT)</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE0] text-sm">
                {filteredLoans.map((loan) => {
                  const overdueDays =
                    loan.status === 'Active' && loan.dueDate < todayIso
                      ? daysBetween(loan.dueDate, todayIso)
                      : 0;
                  const accruedFine =
                    loan.status === 'Returned'
                      ? loan.fineAmount
                      : overdueDays * VALIDATION_LIMITS.DAILY_FINE_BDT;

                  return (
                    <tr key={loan.id} className="hover:bg-[#FBF9F5]">
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#1C1917]">{loan.bookTitleBn}</p>
                        <p className="text-xs text-[#57534E]">{loan.bookTitleEn}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-[#1C1917]">{loan.memberName}</p>
                        <p className="font-mono text-xs text-[#57534E] tabular-nums">
                          {loan.memberCode}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#57534E] tabular-nums whitespace-nowrap">
                        {loan.issuedAt}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#1C1917] tabular-nums whitespace-nowrap">
                        {loan.status === 'Returned' ? loan.returnedAt : loan.dueDate}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">
                        {loan.status === 'Returned' ? (
                          <span className="inline-flex items-center gap-1 text-[#57534E]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
                            Returned
                          </span>
                        ) : overdueDays > 0 ? (
                          <span className="inline-flex items-center gap-1 text-[#B91C1C]">
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                            {overdueDays}d overdue
                          </span>
                        ) : loan.dueDate === todayIso ? (
                          <span className="text-[#B45309]">Due today</span>
                        ) : (
                          <span className="text-[#14532D]">Active</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {accruedFine > 0 ? (
                          <span className="text-[#B91C1C] font-medium">৳{accruedFine}</span>
                        ) : (
                          <span className="text-[#57534E]">৳0</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {loan.status === 'Active' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={renewingId === loan.id}
                              onClick={() => handleRenew(loan)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-[#F4EFE6] text-[#1C1917] hover:bg-[#EAE3D6] disabled:opacity-50"
                            >
                              <RotateCcw className="w-3 h-3" aria-hidden="true" />
                              +7d
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                isSignedIn ? onOpenReturnModal(loan) : onRequireAuth()
                              }
                              className="px-2.5 py-1 text-xs font-medium rounded-md bg-[#9A3412] text-white hover:bg-[#7C2D12]"
                            >
                              Return
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-[#57534E]">Closed</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
