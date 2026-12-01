import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { LogOut } from 'lucide-react';
import { auth, googleProvider } from './firebase';
import { SEED_BOOKS } from './data/seedCatalog';
import {
  createBook,
  createMember,
  issueLoanAtomic,
  removeBook,
  removeMember,
  renewLoan,
  returnLoanAtomic,
  seedInitialLibraryIfEmpty,
  subscribeBooks,
  subscribeLoans,
  subscribeMembers,
  updateBook,
  updateMember,
  type BookInput,
  type MemberInput,
} from './services/libraryService';
import type { BookRecord, LoanRecord, MemberRecord } from './types';
import { OverviewSection } from './components/OverviewSection';
import { CatalogView } from './components/CatalogView';
import { MembersView } from './components/MembersView';
import { CirculationView } from './components/CirculationView';
import { IssueBookModal, ReturnBookModal } from './components/CirculationModals';

type ActiveTab = 'overview' | 'catalog' | 'members' | 'circulation';

const PREVIEW_BOOKS: BookRecord[] = SEED_BOOKS.map((b) => ({
  ...b,
  ownerId: 'preview',
}));

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [books, setBooks] = useState<BookRecord[]>(PREVIEW_BOOKS);
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [loans, setLoans] = useState<LoanRecord[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  const [selectedBook, setSelectedBook] = useState<BookRecord | null>(null);
  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [issuePreselectedBook, setIssuePreselectedBook] = useState<BookRecord | null>(null);
  const [returnTargetLoan, setReturnTargetLoan] = useState<LoanRecord | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        setDataLoading(true);
        try {
          await seedInitialLibraryIfEmpty(nextUser.uid);
        } catch (err) {
          console.error(err);
        }
      } else {
        setBooks(PREVIEW_BOOKS);
        setMembers([]);
        setLoans([]);
        setDataLoading(false);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    setDataLoading(true);

    const unsubBooks = subscribeBooks(
      user.uid,
      (items) => {
        setBooks(items);
        setDataLoading(false);
      },
      () => setDataLoading(false)
    );
    const unsubMembers = subscribeMembers(
      user.uid,
      (items) => setMembers(items),
      () => {}
    );
    const unsubLoans = subscribeLoans(
      user.uid,
      (items) => setLoans(items),
      () => {}
    );

    return () => {
      unsubBooks();
      unsubMembers();
      unsubLoans();
    };
  }, [authReady, user]);

  async function handleSignIn() {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to complete Google sign-in.');
    }
  }

  async function handleSignOut() {
    await signOut(auth);
    setActiveTab('overview');
  }

  function handleOpenIssueModal(preselected?: BookRecord) {
    if (!user) {
      handleSignIn();
      return;
    }
    setIssuePreselectedBook(preselected ?? null);
    setIssueModalOpen(true);
  }

  async function handleCreateBook(input: BookInput) {
    if (!user) return;
    await createBook(user.uid, input);
  }

  async function handleUpdateBook(id: string, input: BookInput) {
    await updateBook(id, input);
  }

  async function handleDeleteBook(id: string) {
    await removeBook(id);
  }

  async function handleCreateMember(input: MemberInput) {
    if (!user) return;
    await createMember(user.uid, input);
  }

  async function handleUpdateMember(id: string, input: MemberInput) {
    await updateMember(id, input);
  }

  async function handleDeleteMember(id: string) {
    await removeMember(id);
  }

  async function handleRenewLoan(loan: LoanRecord) {
    const d = new Date(loan.dueDate + 'T00:00:00');
    d.setDate(d.getDate() + 7);
    const nextDue = d.toISOString().slice(0, 10);
    await renewLoan(loan.id, nextDue, loan.notes);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#1C1917]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="bg-[#FBF9F5]/95 border-b border-[#E5DFD3]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="font-editorial text-xl sm:text-2xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0"
          >
            পাতাবাহার · Patabahar
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]">
            {(
              [
                { id: 'overview', label: 'Overview' },
                { id: 'catalog', label: 'Catalog' },
                { id: 'members', label: 'Members' },
                { id: 'circulation', label: 'Circulation' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === item.id
                    ? 'border-[#9A3412] text-[#1C1917]'
                    : 'border-transparent hover:text-[#1C1917] hover:border-[#D6CFC4]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => handleOpenIssueModal()}
                className="px-4 py-2 text-xs sm:text-sm font-medium bg-[#9A3412] text-white rounded-lg hover:bg-[#7C2D12] transition-colors whitespace-nowrap shrink-0"
              >
                Issue Book
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="px-4 py-2 text-xs sm:text-sm font-medium bg-[#1C1917] text-white rounded-lg hover:bg-[#292524] transition-colors whitespace-nowrap shrink-0"
              >
                Librarian Sign In
              </button>
            )}
          </div>
        </div>

        {/* Mobile Tab Row */}
        <div className="md:hidden border-t border-[#EFEAE0] px-4 py-2 flex items-center justify-between gap-2 overflow-x-auto">
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'catalog', label: 'Catalog' },
              { id: 'members', label: 'Members' },
              { id: 'circulation', label: 'Circulation' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                activeTab === item.id
                  ? 'bg-[#1C1917] text-white'
                  : 'text-[#57534E]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Subtle Signed-In Librarian Context Bar */}
      {user && (
        <div className="bg-[#F4EFE6] border-b border-[#E5DFD3]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-2 flex items-center justify-between gap-4 text-xs text-[#57534E]">
            <span>
              Librarian Workspace ·{' '}
              <strong className="font-medium text-[#1C1917]">
                {user.displayName || user.email}
              </strong>
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 text-[#57534E] hover:text-[#1C1917] whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      )}

      {authError && (
        <div className="max-w-[1280px] mx-auto w-full px-4 sm:px-8 pt-4">
          <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs text-[#B91C1C]">
            {authError}
          </div>
        </div>
      )}

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-8 py-8 sm:py-10">
        {activeTab === 'overview' && (
          <OverviewSection
            books={books}
            members={members}
            loans={loans}
            isSignedIn={Boolean(user)}
            onSignIn={handleSignIn}
            onNavigate={(tab) => setActiveTab(tab)}
            onSelectBook={(book) => {
              setSelectedBook(book);
              setActiveTab('catalog');
            }}
            onOpenIssueModal={() => handleOpenIssueModal()}
          />
        )}

        {activeTab === 'catalog' && (
          <CatalogView
            books={books}
            loans={loans}
            isSignedIn={Boolean(user)}
            loading={dataLoading}
            onRequireAuth={handleSignIn}
            onCreateBook={handleCreateBook}
            onUpdateBook={handleUpdateBook}
            onDeleteBook={handleDeleteBook}
            onQuickIssueBook={(book) => handleOpenIssueModal(book)}
            selectedBook={selectedBook}
            onSelectBook={setSelectedBook}
          />
        )}

        {activeTab === 'members' &&
          (user ? (
            <MembersView
              members={members}
              loans={loans}
              isSignedIn={Boolean(user)}
              loading={dataLoading}
              onRequireAuth={handleSignIn}
              onCreateMember={handleCreateMember}
              onUpdateMember={handleUpdateMember}
              onDeleteMember={handleDeleteMember}
              onOpenReturnModal={(loan) => setReturnTargetLoan(loan)}
            />
          ) : (
            <section className="bg-white border border-[#E5DFD3] rounded-xl p-10 sm:p-14 text-center max-w-2xl mx-auto">
              <p className="text-xs tracking-widest uppercase text-[#9A3412] mb-2">
                Protected Member Registry
              </p>
              <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1C1917] mb-3">
                Librarian Sign-In Required
              </h1>
              <p className="text-sm text-[#57534E] leading-relaxed mb-6">
                Reader phone numbers, addresses, and borrowing histories are private. Sign in with
                Google to open your library workspace, register members, and manage loans.
              </p>
              <button
                type="button"
                onClick={handleSignIn}
                className="px-5 py-2.5 text-sm font-medium bg-[#9A3412] text-white rounded-lg hover:bg-[#7C2D12] transition-colors"
              >
                Sign In with Google
              </button>
            </section>
          ))}

        {activeTab === 'circulation' &&
          (user ? (
            <CirculationView
              loans={loans}
              books={books}
              members={members}
              isSignedIn={Boolean(user)}
              loading={dataLoading}
              onRequireAuth={handleSignIn}
              onOpenIssueModal={() => handleOpenIssueModal()}
              onOpenReturnModal={(loan) => setReturnTargetLoan(loan)}
              onRenewLoan={handleRenewLoan}
            />
          ) : (
            <section className="bg-white border border-[#E5DFD3] rounded-xl p-10 sm:p-14 text-center max-w-2xl mx-auto">
              <p className="text-xs tracking-widest uppercase text-[#9A3412] mb-2">
                Lending &amp; Circulation Ledger
              </p>
              <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1C1917] mb-3">
                Sign In to Manage Book Circulation
              </h1>
              <p className="text-sm text-[#57534E] leading-relaxed mb-6">
                Issue copies to neighborhood readers, extend due dates, and calculate overdue fines
                in real time after signing in as librarian.
              </p>
              <button
                type="button"
                onClick={handleSignIn}
                className="px-5 py-2.5 text-sm font-medium bg-[#9A3412] text-white rounded-lg hover:bg-[#7C2D12] transition-colors"
              >
                Sign In with Google
              </button>
            </section>
          ))}
      </main>

      <footer className="border-t border-[#E5DFD3] bg-[#FBF9F5]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#57534E]">
          <span>পাতাবাহার গ্রন্থাগার · Patabahar Neighborhood Bengali Library</span>
          <span>Catalog · Member Registry · Circulation Ledger</span>
        </div>
      </footer>

      {/* Circulation Modals */}
      <IssueBookModal
        open={issueModalOpen}
        books={books}
        members={members}
        loans={loans}
        preselectedBook={issuePreselectedBook}
        onClose={() => setIssueModalOpen(false)}
        onSubmit={async ({ book, member, issuedAt, dueDate, notes }) => {
          if (!user) return;
          await issueLoanAtomic({
            ownerId: user.uid,
            book,
            member,
            issuedAt,
            dueDate,
            notes,
          });
        }}
      />

      <ReturnBookModal
        loan={returnTargetLoan}
        onClose={() => setReturnTargetLoan(null)}
        onConfirm={async ({ loan, returnedAt, fineAmount, notes }) => {
          const targetBook = books.find((b) => b.id === loan.bookId);
          await returnLoanAtomic({
            loan,
            book: targetBook,
            returnedAt,
            fineAmount,
            notes,
          });
        }}
      />
    </div>
  );
}
