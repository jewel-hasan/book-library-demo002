import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  VALIDATION_LIMITS,
  type BookRecord,
  type LoanRecord,
  type MemberRecord,
} from '../types';

interface IssueModalProps {
  open: boolean;
  books: BookRecord[];
  members: MemberRecord[];
  loans: LoanRecord[];
  preselectedBook: BookRecord | null;
  onClose: () => void;
  onSubmit: (params: {
    book: BookRecord;
    member: MemberRecord;
    issuedAt: string;
    dueDate: string;
    notes: string;
  }) => Promise<void>;
}

function defaultDueDate(days = 14): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function IssueBookModal({
  open,
  books,
  members,
  loans,
  preselectedBook,
  onClose,
  onSubmit,
}: IssueModalProps) {
  const availableBooks = books.filter((b) => b.availableCopies > 0);
  const activeMembers = members.filter((m) => m.status === 'Active');

  const [bookId, setBookId] = useState('');
  const [memberId, setMemberId] = useState('');
  const [issuedAt, setIssuedAt] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(defaultDueDate(14));
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setIssuedAt(new Date().toISOString().slice(0, 10));
    setDueDate(defaultDueDate(14));
    setNotes('');
    if (preselectedBook && preselectedBook.availableCopies > 0) {
      setBookId(preselectedBook.id);
    } else if (availableBooks.length > 0) {
      setBookId(availableBooks[0].id);
    } else {
      setBookId('');
    }
    if (activeMembers.length > 0) {
      setMemberId(activeMembers[0].id);
    } else {
      setMemberId('');
    }
  }, [open, preselectedBook, books.length, members.length]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const book = books.find((b) => b.id === bookId);
    const member = members.find((m) => m.id === memberId);

    if (!book || !member) {
      setError('Select an available book and an active member.');
      return;
    }
    const currentMemberLoans = loans.filter(
      (l) => l.memberId === member.id && l.status === 'Active'
    ).length;
    if (currentMemberLoans >= member.maxLoans) {
      setError(
        `${member.fullName} has already reached their borrowing quota (${currentMemberLoans}/${member.maxLoans}).`
      );
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({ book, member, issuedAt, dueDate, notes });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to issue book.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Issue book to member"
    >
      <div className="bg-white border border-[#E5DFD3] rounded-xl max-w-lg w-full p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-[#E5DFD3] pb-4 mb-5">
          <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
            Issue Book to Member
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-[#57534E] hover:text-[#1C1917] hover:bg-[#F4EFE6]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="text-xs font-medium text-[#57534E]">Select Bengali Book *</span>
            <select
              required
              value={bookId}
              onChange={(e) => setBookId(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
            >
              {availableBooks.length === 0 ? (
                <option value="">No shelf copies currently available</option>
              ) : (
                availableBooks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.titleBn} ({b.titleEn}) — {b.availableCopies} avail.
                  </option>
                ))
              )}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#57534E]">Select Active Member *</span>
            <select
              required
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
            >
              {activeMembers.length === 0 ? (
                <option value="">No active members registered</option>
              ) : (
                activeMembers.map((m) => {
                  const activeCount = loans.filter(
                    (l) => l.memberId === m.id && l.status === 'Active'
                  ).length;
                  return (
                    <option key={m.id} value={m.id}>
                      {m.memberCode} · {m.fullName} ({activeCount}/{m.maxLoans} borrowed)
                    </option>
                  );
                })
              )}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#57534E]">Issue Date *</span>
              <input
                type="date"
                required
                value={issuedAt}
                onChange={(e) => setIssuedAt(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#57534E]">Due Date *</span>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-[#57534E]">Librarian Notes</span>
            <input
              type="text"
              maxLength={VALIDATION_LIMITS.NOTES_MAX}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Condition notes or reading circle reference"
              className="mt-1 w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
            />
          </label>

          <div className="pt-4 border-t border-[#E5DFD3] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#57534E] hover:text-[#1C1917]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || availableBooks.length === 0 || activeMembers.length === 0}
              className="px-5 py-2 text-sm font-medium bg-[#9A3412] text-white rounded-lg hover:bg-[#7C2D12] disabled:opacity-50"
            >
              {submitting ? 'Issuing...' : 'Confirm Issue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ReturnModalProps {
  loan: LoanRecord | null;
  onClose: () => void;
  onConfirm: (params: {
    loan: LoanRecord;
    returnedAt: string;
    fineAmount: number;
    notes: string;
  }) => Promise<void>;
}

export function ReturnBookModal({ loan, onClose, onConfirm }: ReturnModalProps) {
  const [returnedAt, setReturnedAt] = useState(new Date().toISOString().slice(0, 10));
  const [fineAmount, setFineAmount] = useState(0);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loan) return;
    const today = new Date().toISOString().slice(0, 10);
    setReturnedAt(today);
    const due = new Date(loan.dueDate + 'T00:00:00');
    const ret = new Date(today + 'T00:00:00');
    const diffDays = Math.max(0, Math.round((ret.getTime() - due.getTime()) / (1000 * 60 * 60 * 24)));
    setFineAmount(diffDays * VALIDATION_LIMITS.DAILY_FINE_BDT);
    setNotes(loan.notes);
  }, [loan]);

  if (!loan) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!loan) return;
    setSubmitting(true);
    try {
      await onConfirm({ loan, returnedAt, fineAmount, notes });
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Process book return"
    >
      <div className="bg-white border border-[#E5DFD3] rounded-xl max-w-md w-full p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-[#E5DFD3] pb-4 mb-5">
          <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
            Return Book to Shelf
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-[#57534E] hover:text-[#1C1917] hover:bg-[#F4EFE6]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mb-5 p-4 bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg space-y-1">
          <p className="font-editorial text-xl font-semibold text-[#1C1917]">{loan.bookTitleBn}</p>
          <p className="text-xs text-[#57534E]">
            Borrowed by {loan.memberName} ({loan.memberCode}) · Due {loan.dueDate}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#57534E]">Return Date</span>
              <input
                type="date"
                required
                value={returnedAt}
                onChange={(e) => setReturnedAt(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#57534E]">Late Fine (BDT ৳)</span>
              <input
                type="number"
                min={0}
                value={fineAmount}
                onChange={(e) => setFineAmount(Number(e.target.value))}
                className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-[#57534E]">Return Condition Notes</span>
            <input
              type="text"
              maxLength={VALIDATION_LIMITS.NOTES_MAX}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
            />
          </label>

          <div className="pt-4 border-t border-[#E5DFD3] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#57534E] hover:text-[#1C1917]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-medium bg-[#14532D] text-white rounded-lg hover:bg-[#0F3F22] disabled:opacity-50"
            >
              {submitting ? 'Processing...' : 'Complete Return'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
