import { ArrowRight, BookMarked, CheckCircle2, Clock, Users } from 'lucide-react';
import { HERO_READING_ROOM_IMAGE } from '../data/seedCatalog';
import { CATEGORY_LABELS, type BookRecord, type LoanRecord, type MemberRecord } from '../types';
import { BookCoverCard } from './BookCoverCard';

interface OverviewSectionProps {
  books: BookRecord[];
  members: MemberRecord[];
  loans: LoanRecord[];
  isSignedIn: boolean;
  onSignIn: () => void;
  onNavigate: (tab: 'catalog' | 'members' | 'circulation') => void;
  onSelectBook: (book: BookRecord) => void;
  onOpenIssueModal: () => void;
}

export function OverviewSection({
  books,
  members,
  loans,
  isSignedIn,
  onSignIn,
  onNavigate,
  onSelectBook,
  onOpenIssueModal,
}: OverviewSectionProps) {
  const totalVolumes = books.reduce((sum, b) => sum + b.totalCopies, 0);
  const availableVolumes = books.reduce((sum, b) => sum + b.availableCopies, 0);
  const activeMembers = members.filter((m) => m.status === 'Active').length;
  const activeLoans = loans.filter((l) => l.status === 'Active');
  const todayIso = new Date().toISOString().slice(0, 10);
  const overdueLoans = activeLoans.filter((l) => l.dueDate < todayIso);

  const featuredBooks = books.slice(0, 3);

  return (
    <div className="space-y-12">
      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-[#E5DFD3] rounded-xl p-8 lg:p-10">
          <div className="space-y-5">
            <p className="text-xs font-medium tracking-widest uppercase text-[#9A3412]">
              পাতাবাহার গ্রন্থাগার · Local Bengali Book Archive
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#1C1917] leading-[1.12] tracking-tight">
              Curated Bengali Literature &amp; Neighborhood Reading Room
            </h1>
            <p className="text-[15px] sm:text-base text-[#57534E] leading-relaxed max-w-2xl">
              An archival catalog and lending ledger built for neighborhood Bengali libraries.
              Organize classic and contemporary Bangla editions by almirah, track member
              borrowing quotas, and manage circulation cleanly in both Bengali and English.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-[#E5DFD3] flex flex-wrap items-center gap-4">
            {isSignedIn ? (
              <>
                <button
                  type="button"
                  onClick={onOpenIssueModal}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#9A3412] text-white rounded-lg hover:bg-[#7C2D12] transition-colors whitespace-nowrap shrink-0"
                >
                  Issue a Book
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('catalog')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#1C1917] bg-[#F4EFE6] rounded-lg hover:bg-[#EAE3D6] transition-colors whitespace-nowrap shrink-0"
                >
                  Browse Full Catalog
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#9A3412] text-white rounded-lg hover:bg-[#7C2D12] transition-colors whitespace-nowrap shrink-0"
                >
                  Sign In as Librarian
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('catalog')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#1C1917] bg-[#F4EFE6] rounded-lg hover:bg-[#EAE3D6] transition-colors whitespace-nowrap shrink-0"
                >
                  Preview Collection
                </button>
              </>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 relative overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#EFE9DE] min-h-[280px]">
          <img
            src={HERO_READING_ROOM_IMAGE}
            alt="Sunlit Patabahar Bengali reading room with teakwood bookshelves and brass reading lamp"
            referrerPolicy="no-referrer"
            className="w-full h-full lg:h-full object-cover"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 text-white">
            <p className="text-xs text-white/80">
              Reading Room Hours · Tue–Sun 10:00–19:00
            </p>
            <p className="font-editorial text-xl font-medium mt-0.5">
              সমৃদ্ধ বাংলা বইয়ের সংগ্রহশালা
            </p>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column KPI Strip */}
      <section aria-label="Library holdings summary" className="bg-white border border-[#E5DFD3] rounded-xl">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E5DFD3]">
          <div className="p-6">
            <div className="flex items-center justify-between text-xs text-[#57534E] mb-2">
              <span>Cataloged Titles</span>
              <BookMarked className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
            </div>
            <p className="font-editorial text-3xl font-semibold text-[#1C1917] tabular-nums">
              {books.length}
            </p>
            <p className="text-xs text-[#57534E] mt-1 tabular-nums">
              {totalVolumes} total physical volumes
            </p>
          </div>

          <div className="p-6">
            <div className="flex items-center justify-between text-xs text-[#57534E] mb-2">
              <span>Available on Shelf</span>
              <CheckCircle2 className="w-4 h-4 text-[#14532D]" aria-hidden="true" />
            </div>
            <p className="font-editorial text-3xl font-semibold text-[#1C1917] tabular-nums">
              {availableVolumes}
            </p>
            <p className="text-xs text-[#14532D] mt-1">
              Ready for immediate issue
            </p>
          </div>

          <div className="p-6">
            <div className="flex items-center justify-between text-xs text-[#57534E] mb-2">
              <span>Registered Readers</span>
              <Users className="w-4 h-4 text-[#57534E]" aria-hidden="true" />
            </div>
            <p className="font-editorial text-3xl font-semibold text-[#1C1917] tabular-nums">
              {members.length}
            </p>
            <p className="text-xs text-[#57534E] mt-1 tabular-nums">
              {activeMembers} active memberships
            </p>
          </div>

          <div className="p-6">
            <div className="flex items-center justify-between text-xs text-[#57534E] mb-2">
              <span>Active Circulation</span>
              <Clock className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
            </div>
            <p className="font-editorial text-3xl font-semibold text-[#1C1917] tabular-nums">
              {activeLoans.length}
            </p>
            <p className={`text-xs mt-1 tabular-nums ${overdueLoans.length > 0 ? 'text-[#B91C1C] font-medium' : 'text-[#57534E]'}`}>
              {overdueLoans.length > 0
                ? `${overdueLoans.length} overdue return${overdueLoans.length > 1 ? 's' : ''}`
                : 'All loans within due date'}
            </p>
          </div>
        </div>
      </section>

      {/* Featured Editions */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DFD3] pb-4">
          <div>
            <p className="text-xs tracking-widest uppercase text-[#57534E] mb-1">
              নির্বাচিত সংকলন · Featured Editions
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1917]">
              Signature Works in the Reading Room
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="text-sm font-medium text-[#9A3412] hover:underline whitespace-nowrap shrink-0"
          >
            View all {books.length} books
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredBooks.map((book) => (
            <button
              key={book.id}
              type="button"
              onClick={() => onSelectBook(book)}
              className="group text-left bg-white border border-[#E5DFD3] rounded-xl p-5 hover:border-[#C8BFA8] transition-colors flex flex-col"
            >
              <BookCoverCard book={book} aspectClass="aspect-[4/3]" />
              <div className="mt-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#57534E] mb-1.5">
                    <span>{CATEGORY_LABELS[book.category]?.en ?? book.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{book.shelfLocation}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{book.publicationYear}</span>
                  </div>
                  <h3 className="font-editorial text-2xl font-semibold text-[#1C1917] leading-snug">
                    {book.titleBn}
                  </h3>
                  <p className="text-sm text-[#57534E] mt-0.5">
                    {book.titleEn} — {book.authorBn}
                  </p>
                  <p className="text-xs text-[#57534E] mt-2.5 line-clamp-2 leading-relaxed">
                    {book.synopsis}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E5DFD3] flex items-center justify-between text-xs">
                  <span
                    className={`font-medium tabular-nums ${
                      book.availableCopies > 0 ? 'text-[#14532D]' : 'text-[#B91C1C]'
                    }`}
                  >
                    {book.availableCopies > 0
                      ? `${book.availableCopies} of ${book.totalCopies} on shelf`
                      : 'All copies checked out'}
                  </span>
                  <span className="text-[#9A3412] font-medium group-hover:underline">
                    Inspect record
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Active & Overdue Ledger Preview */}
      <section className="bg-white border border-[#E5DFD3] rounded-xl p-6 lg:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
              Recent Circulation Activity
            </h2>
            <p className="text-sm text-[#57534E]">
              Live register of currently borrowed Bengali volumes and upcoming due dates.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('circulation')}
            className="text-sm font-medium text-[#9A3412] hover:underline whitespace-nowrap shrink-0"
          >
            Open Circulation Desk
          </button>
        </div>

        {activeLoans.length === 0 ? (
          <div className="py-10 text-center border-t border-[#E5DFD3]">
            <p className="text-sm text-[#57534E]">
              No books are currently checked out. All copies rest on the shelves.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto border-t border-[#E5DFD3]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5DFD3] text-xs font-medium text-[#57534E]">
                  <th className="py-3 pr-4">Book Title</th>
                  <th className="py-3 px-4">Borrower</th>
                  <th className="py-3 px-4">Issued</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 pl-4 text-right">Standing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE0] text-sm">
                {activeLoans.slice(0, 5).map((loan) => {
                  const isOverdue = loan.dueDate < todayIso;
                  const isDueToday = loan.dueDate === todayIso;
                  return (
                    <tr key={loan.id} className="hover:bg-[#FBF9F5]">
                      <td className="py-3 pr-4">
                        <p className="font-medium text-[#1C1917]">{loan.bookTitleBn}</p>
                        <p className="text-xs text-[#57534E]">{loan.bookTitleEn}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-[#1C1917]">{loan.memberName}</p>
                        <p className="font-mono text-xs text-[#57534E] tabular-nums">
                          {loan.memberCode}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#57534E] tabular-nums">
                        {loan.issuedAt}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#1C1917] tabular-nums">
                        {loan.dueDate}
                      </td>
                      <td className="py-3 pl-4 text-right text-xs font-medium">
                        {isOverdue ? (
                          <span className="text-[#B91C1C]">Overdue</span>
                        ) : isDueToday ? (
                          <span className="text-[#B45309]">Due Today</span>
                        ) : (
                          <span className="text-[#14532D]">On Time</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
