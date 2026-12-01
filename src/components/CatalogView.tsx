import { useMemo, useState } from 'react';
import {
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  VALIDATION_LIMITS,
  type BookCategory,
  type BookRecord,
  type CoverTone,
  type LoanRecord,
} from '../types';
import type { BookInput } from '../services/libraryService';
import { BookCoverCard } from './BookCoverCard';

interface CatalogViewProps {
  books: BookRecord[];
  loans: LoanRecord[];
  isSignedIn: boolean;
  loading: boolean;
  onRequireAuth: () => void;
  onCreateBook: (input: BookInput) => Promise<void>;
  onUpdateBook: (id: string, input: BookInput) => Promise<void>;
  onDeleteBook: (id: string) => Promise<void>;
  onQuickIssueBook: (book: BookRecord) => void;
  selectedBook: BookRecord | null;
  onSelectBook: (book: BookRecord | null) => void;
}

const CATEGORIES: ('All' | BookCategory)[] = [
  'All',
  'Upanyas',
  'Golpo',
  'Kobita',
  'Detective',
  'Children',
  'Drama',
  'Prabandha',
  'Biography',
];

const TONES: { value: CoverTone; label: string }[] = [
  { value: 'terracotta', label: 'Terracotta Cloth' },
  { value: 'lapis', label: 'Indigo Lapis' },
  { value: 'forest', label: 'Forest Buckram' },
  { value: 'ochre', label: 'Warm Ochre' },
  { value: 'charcoal', label: 'Antique Charcoal' },
];

export function CatalogView({
  books,
  loans,
  isSignedIn,
  loading,
  onRequireAuth,
  onCreateBook,
  onUpdateBook,
  onDeleteBook,
  onQuickIssueBook,
  selectedBook,
  onSelectBook,
}: CatalogViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | BookCategory>('All');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'available' | 'out'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const [formOpen, setFormOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<BookRecord | null>(null);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [formState, setFormState] = useState<BookInput>({
    accessionCode: '',
    titleBn: '',
    titleEn: '',
    authorBn: '',
    authorEn: '',
    category: 'Upanyas',
    shelfLocation: 'Almirah A-1',
    publicationYear: 1960,
    publisher: '',
    isbn: '',
    totalCopies: 1,
    availableCopies: 1,
    coverImage: '',
    coverTone: 'terracotta',
    synopsis: '',
  });

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return books.filter((b) => {
      if (categoryFilter !== 'All' && b.category !== categoryFilter) return false;
      if (availabilityFilter === 'available' && b.availableCopies <= 0) return false;
      if (availabilityFilter === 'out' && b.availableCopies > 0) return false;
      if (!q) return true;
      return (
        b.titleBn.toLowerCase().includes(q) ||
        b.titleEn.toLowerCase().includes(q) ||
        b.authorBn.toLowerCase().includes(q) ||
        b.authorEn.toLowerCase().includes(q) ||
        b.accessionCode.toLowerCase().includes(q) ||
        b.shelfLocation.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q)
      );
    });
  }, [books, search, categoryFilter, availabilityFilter]);

  function openAddModal() {
    if (!isSignedIn) {
      onRequireAuth();
      return;
    }
    const nextNumber = books.length + 101;
    setEditingBook(null);
    setFormError('');
    setFormState({
      accessionCode: `BGL-0${nextNumber}`,
      titleBn: '',
      titleEn: '',
      authorBn: '',
      authorEn: '',
      category: 'Upanyas',
      shelfLocation: 'Almirah B-1',
      publicationYear: new Date().getFullYear(),
      publisher: '',
      isbn: '',
      totalCopies: 2,
      availableCopies: 2,
      coverImage: '',
      coverTone: 'terracotta',
      synopsis: '',
    });
    setFormOpen(true);
  }

  function openEditModal(book: BookRecord) {
    if (!isSignedIn) {
      onRequireAuth();
      return;
    }
    setEditingBook(book);
    setFormError('');
    setFormState({
      accessionCode: book.accessionCode,
      titleBn: book.titleBn,
      titleEn: book.titleEn,
      authorBn: book.authorBn,
      authorEn: book.authorEn,
      category: book.category,
      shelfLocation: book.shelfLocation,
      publicationYear: book.publicationYear,
      publisher: book.publisher,
      isbn: book.isbn,
      totalCopies: book.totalCopies,
      availableCopies: book.availableCopies,
      coverImage: book.coverImage,
      coverTone: book.coverTone,
      synopsis: book.synopsis,
    });
    setFormOpen(true);
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');

    if (
      !formState.accessionCode.trim() ||
      !formState.titleBn.trim() ||
      !formState.titleEn.trim() ||
      !formState.authorBn.trim() ||
      !formState.authorEn.trim() ||
      !formState.publisher.trim()
    ) {
      setFormError('Please fill in accession code, Bengali & English titles, author names, and publisher.');
      return;
    }
    if (formState.availableCopies > formState.totalCopies) {
      setFormError('Available copies cannot exceed total copies.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingBook) {
        await onUpdateBook(editingBook.id, formState);
      } else {
        await onCreateBook(formState);
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save book record.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(book: BookRecord) {
    if (!isSignedIn) {
      onRequireAuth();
      return;
    }
    const activeLoansForBook = loans.filter(
      (l) => l.bookId === book.id && l.status === 'Active'
    );
    if (activeLoansForBook.length > 0) {
      setFormError('Cannot remove a title that currently has active checked-out copies.');
      return;
    }
    await onDeleteBook(book.id);
    if (selectedBook?.id === book.id) {
      onSelectBook(null);
    }
  }

  const activeLoansForSelected = selectedBook
    ? loans.filter((l) => l.bookId === selectedBook.id && l.status === 'Active')
    : [];

  return (
    <div className="space-y-6">
      {/* Page Title & Primary Action */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DFD3] pb-5">
        <div>
          <p className="text-xs tracking-widest uppercase text-[#57534E] mb-1">
            গ্রন্থতালিকা · Book Collection
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1C1917]">
            Bengali Literature Catalog
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#F4EFE6] rounded-lg border border-[#E5DFD3]">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <LayoutGrid className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Ledger table view"
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'table'
                  ? 'bg-white text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <List className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#9A3412] text-white rounded-lg hover:bg-[#7C2D12] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Book
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white border border-[#E5DFD3] rounded-xl p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#57534E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search বাংলা title, English title, author, shelf, or BGL code..."
              className="w-full pl-10 pr-4 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412] text-[#1C1917]"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#F4EFE6] rounded-lg shrink-0">
            {[
              { id: 'all', label: 'All Holdings' },
              { id: 'available', label: 'On Shelf' },
              { id: 'out', label: 'Checked Out' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setAvailabilityFilter(item.id as 'all' | 'available' | 'out')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  availabilityFilter === item.id
                    ? 'bg-white text-[#1C1917] shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                categoryFilter === cat
                  ? 'bg-[#1C1917] text-white'
                  : 'bg-[#F4EFE6] text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {cat === 'All' ? 'All Genres' : `${CATEGORY_LABELS[cat].en} · ${CATEGORY_LABELS[cat].bn}`}
            </button>
          ))}
        </div>
      </div>

      {/* Loading / Empty / Data State */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-96 bg-white border border-[#E5DFD3] rounded-xl p-4 animate-pulse"
            >
              <div className="h-56 bg-[#EFE9DE] rounded-lg mb-4" />
              <div className="h-5 bg-[#EFE9DE] rounded w-3/4 mb-2" />
              <div className="h-4 bg-[#EFE9DE] rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : filteredBooks.length === 0 ? (
        <div className="bg-white border border-[#E5DFD3] rounded-xl p-12 text-center">
          <h2 className="font-editorial text-2xl font-semibold text-[#1C1917] mb-2">
            No matching volumes found
          </h2>
          <p className="text-sm text-[#57534E] mb-6 max-w-md mx-auto">
            Adjust your search query or genre filter, or catalog a new Bengali book into the
            library collection.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#9A3412] text-white rounded-lg hover:bg-[#7C2D12] transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add First Matching Book
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredBooks.map((book) => (
            <article
              key={book.id}
              className="group bg-white border border-[#E5DFD3] rounded-xl p-4 hover:border-[#C8BFA8] transition-colors flex flex-col justify-between"
            >
              <div>
                <button
                  type="button"
                  onClick={() => onSelectBook(book)}
                  className="w-full text-left block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A3412] rounded-lg"
                >
                  <BookCoverCard book={book} />
                </button>
                <div className="mt-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-[#57534E]">
                    <span>{CATEGORY_LABELS[book.category]?.en ?? book.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{book.shelfLocation}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{book.publicationYear}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectBook(book)}
                    className="text-left block w-full"
                  >
                    <h3 className="font-editorial text-xl font-semibold text-[#1C1917] leading-snug line-clamp-1 group-hover:text-[#9A3412] transition-colors">
                      {book.titleBn}
                    </h3>
                    <p className="text-xs text-[#57534E] line-clamp-1">
                      {book.titleEn} · {book.authorBn}
                    </p>
                  </button>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#EFEAE0] flex items-center justify-between gap-2">
                <span
                  className={`text-xs font-medium tabular-nums ${
                    book.availableCopies > 0 ? 'text-[#14532D]' : 'text-[#B91C1C]'
                  }`}
                >
                  {book.availableCopies > 0
                    ? `${book.availableCopies}/${book.totalCopies} available`
                    : 'Checked out'}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onQuickIssueBook(book)}
                    disabled={book.availableCopies <= 0}
                    className="px-2.5 py-1 text-xs font-medium rounded-md bg-[#F4EFE6] text-[#1C1917] hover:bg-[#EAE3D6] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
                  >
                    Issue
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(book)}
                    aria-label={`Edit ${book.titleEn}`}
                    className="p-1.5 text-[#57534E] hover:text-[#1C1917] rounded-md hover:bg-[#F4EFE6] transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-[#E5DFD3] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5DFD3] bg-[#FBF9F5] text-xs font-medium text-[#57534E]">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Title (Bangla / English)</th>
                  <th className="py-3 px-4">Author</th>
                  <th className="py-3 px-4">Genre</th>
                  <th className="py-3 px-4">Shelf</th>
                  <th className="py-3 px-4 text-right">Year</th>
                  <th className="py-3 px-4 text-right">Copies</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE0] text-sm">
                {filteredBooks.map((book) => (
                  <tr key={book.id} className="hover:bg-[#FBF9F5]">
                    <td className="py-3 px-4 font-mono text-xs text-[#57534E] tabular-nums whitespace-nowrap">
                      {book.accessionCode}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => onSelectBook(book)}
                        className="text-left hover:text-[#9A3412]"
                      >
                        <p className="font-medium text-[#1C1917]">{book.titleBn}</p>
                        <p className="text-xs text-[#57534E]">{book.titleEn}</p>
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-[#1C1917]">{book.authorBn}</p>
                      <p className="text-xs text-[#57534E]">{book.authorEn}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#57534E] whitespace-nowrap">
                      {CATEGORY_LABELS[book.category]?.en ?? book.category}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#1C1917] whitespace-nowrap">
                      {book.shelfLocation}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[#57534E] tabular-nums">
                      {book.publicationYear}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      <span
                        className={
                          book.availableCopies > 0
                            ? 'text-[#14532D] font-medium'
                            : 'text-[#B91C1C] font-medium'
                        }
                      >
                        {book.availableCopies}/{book.totalCopies}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onQuickIssueBook(book)}
                          disabled={book.availableCopies <= 0}
                          className="px-2.5 py-1 text-xs font-medium rounded-md bg-[#F4EFE6] text-[#1C1917] hover:bg-[#EAE3D6] disabled:opacity-40 transition-colors"
                        >
                          Issue
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(book)}
                          aria-label={`Edit ${book.titleEn}`}
                          className="p-1.5 text-[#57534E] hover:text-[#1C1917] rounded-md hover:bg-[#F4EFE6]"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(book)}
                          aria-label={`Delete ${book.titleEn}`}
                          className="p-1.5 text-[#57534E] hover:text-[#B91C1C] rounded-md hover:bg-[#FEF2F2]"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Book Detail Drawer */}
      {selectedBook && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Bibliographic record for ${selectedBook.titleEn}`}
        >
          <div className="w-full max-w-lg bg-[#FBF9F5] h-full overflow-y-auto border-l border-[#E5DFD3] p-6 sm:p-8 flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-[#E5DFD3] pb-4">
                <span className="font-mono text-xs tracking-wider text-[#57534E] tabular-nums">
                  ACCESSION · {selectedBook.accessionCode}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectBook(null)}
                  aria-label="Close detail drawer"
                  className="p-2 rounded-lg text-[#57534E] hover:text-[#1C1917] hover:bg-[#EFE9DE]"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="max-w-[220px]">
                <BookCoverCard book={selectedBook} />
              </div>

              <div>
                <h2 className="font-editorial text-3xl font-semibold text-[#1C1917]">
                  {selectedBook.titleBn}
                </h2>
                <p className="font-editorial italic text-xl text-[#57534E] mt-0.5">
                  {selectedBook.titleEn}
                </p>
                <p className="text-sm text-[#1C1917] mt-2">
                  {selectedBook.authorBn} · <span className="text-[#57534E]">{selectedBook.authorEn}</span>
                </p>
              </div>

              {selectedBook.synopsis && (
                <p className="text-sm text-[#57534E] leading-relaxed border-t border-[#E5DFD3] pt-4">
                  {selectedBook.synopsis}
                </p>
              )}

              <dl className="divide-y divide-[#E5DFD3] border-y border-[#E5DFD3] text-sm">
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#57534E]">Genre</dt>
                  <dd className="text-[#1C1917] font-medium">
                    {CATEGORY_LABELS[selectedBook.category]?.en} ({CATEGORY_LABELS[selectedBook.category]?.bn})
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#57534E]">Shelf Location</dt>
                  <dd className="text-[#1C1917] font-medium">{selectedBook.shelfLocation}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#57534E]">Publisher &amp; Year</dt>
                  <dd className="text-[#1C1917] text-right tabular-nums">
                    {selectedBook.publisher}, {selectedBook.publicationYear}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#57534E]">ISBN</dt>
                  <dd className="font-mono text-xs text-[#1C1917] tabular-nums">
                    {selectedBook.isbn || 'Unrecorded'}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#57534E]">Holdings Status</dt>
                  <dd
                    className={`font-medium tabular-nums ${
                      selectedBook.availableCopies > 0 ? 'text-[#14532D]' : 'text-[#B91C1C]'
                    }`}
                  >
                    {selectedBook.availableCopies} of {selectedBook.totalCopies} available
                  </dd>
                </div>
              </dl>

              {activeLoansForSelected.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-medium uppercase tracking-wider text-[#57534E]">
                    Currently Checked Out To
                  </h3>
                  <ul className="divide-y divide-[#E5DFD3] bg-white border border-[#E5DFD3] rounded-lg">
                    {activeLoansForSelected.map((loan) => (
                      <li key={loan.id} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-medium text-[#1C1917]">{loan.memberName}</p>
                          <p className="font-mono text-[#57534E] tabular-nums">{loan.memberCode}</p>
                        </div>
                        <span className="font-mono text-[#57534E] tabular-nums">
                          Due {loan.dueDate}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="pt-6 mt-6 border-t border-[#E5DFD3] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedBook;
                    onSelectBook(null);
                    openEditModal(target);
                  }}
                  className="px-3.5 py-2 text-xs font-medium border border-[#E5DFD3] bg-white rounded-lg text-[#1C1917] hover:bg-[#F4EFE6]"
                >
                  Edit Record
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(selectedBook)}
                  className="px-3.5 py-2 text-xs font-medium border border-[#E5DFD3] bg-white rounded-lg text-[#B91C1C] hover:bg-[#FEF2F2]"
                >
                  Remove
                </button>
              </div>
              <button
                type="button"
                disabled={selectedBook.availableCopies <= 0}
                onClick={() => {
                  const target = selectedBook;
                  onSelectBook(null);
                  onQuickIssueBook(target);
                }}
                className="px-4 py-2 text-sm font-medium bg-[#9A3412] text-white rounded-lg hover:bg-[#7C2D12] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Issue Copy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Book Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingBook ? 'Edit book record' : 'Add new book'}
        >
          <div className="bg-white border border-[#E5DFD3] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-[#E5DFD3] pb-4 mb-5">
              <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
                {editingBook ? 'Edit Catalog Record' : 'Catalog New Bengali Book'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close modal"
                className="p-2 rounded-lg text-[#57534E] hover:text-[#1C1917] hover:bg-[#F4EFE6]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                {formError}
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs font-medium text-[#57534E]">Accession Code *</span>
                  <input
                    type="text"
                    required
                    maxLength={VALIDATION_LIMITS.ACCESSION_MAX}
                    value={formState.accessionCode}
                    onChange={(e) => setFormState({ ...formState, accessionCode: e.target.value })}
                    className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#57534E]">Shelf / Almirah *</span>
                  <input
                    type="text"
                    required
                    maxLength={VALIDATION_LIMITS.SHELF_MAX}
                    value={formState.shelfLocation}
                    onChange={(e) => setFormState({ ...formState, shelfLocation: e.target.value })}
                    className="mt-1 w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs font-medium text-[#57534E]">Bengali Title (বাংলা নাম) *</span>
                  <input
                    type="text"
                    required
                    maxLength={VALIDATION_LIMITS.TITLE_MAX}
                    value={formState.titleBn}
                    onChange={(e) => setFormState({ ...formState, titleBn: e.target.value })}
                    placeholder="e.g. দেবদাস"
                    className="mt-1 w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#57534E]">English / Transliterated Title *</span>
                  <input
                    type="text"
                    required
                    maxLength={VALIDATION_LIMITS.TITLE_MAX}
                    value={formState.titleEn}
                    onChange={(e) => setFormState({ ...formState, titleEn: e.target.value })}
                    placeholder="e.g. Devdas"
                    className="mt-1 w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs font-medium text-[#57534E]">Author Name (বাংলা) *</span>
                  <input
                    type="text"
                    required
                    maxLength={VALIDATION_LIMITS.AUTHOR_MAX}
                    value={formState.authorBn}
                    onChange={(e) => setFormState({ ...formState, authorBn: e.target.value })}
                    placeholder="e.g. শরৎচন্দ্র চট্টোপাধ্যায়"
                    className="mt-1 w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#57534E]">Author Name (English) *</span>
                  <input
                    type="text"
                    required
                    maxLength={VALIDATION_LIMITS.AUTHOR_MAX}
                    value={formState.authorEn}
                    onChange={(e) => setFormState({ ...formState, authorEn: e.target.value })}
                    placeholder="e.g. Sarat Chandra Chattopadhyay"
                    className="mt-1 w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block">
                  <span className="text-xs font-medium text-[#57534E]">Genre *</span>
                  <select
                    value={formState.category}
                    onChange={(e) =>
                      setFormState({ ...formState, category: e.target.value as BookCategory })
                    }
                    className="mt-1 w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  >
                    {(Object.keys(CATEGORY_LABELS) as BookCategory[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_LABELS[cat].en} ({CATEGORY_LABELS[cat].bn})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#57534E]">Publication Year *</span>
                  <input
                    type="number"
                    required
                    min={1800}
                    max={2100}
                    value={formState.publicationYear}
                    onChange={(e) =>
                      setFormState({ ...formState, publicationYear: Number(e.target.value) })
                    }
                    className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#57534E]">Binding Color</span>
                  <select
                    value={formState.coverTone}
                    onChange={(e) =>
                      setFormState({ ...formState, coverTone: e.target.value as CoverTone })
                    }
                    className="mt-1 w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  >
                    {TONES.map((tone) => (
                      <option key={tone.value} value={tone.value}>
                        {tone.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs font-medium text-[#57534E]">Publisher *</span>
                  <input
                    type="text"
                    required
                    maxLength={VALIDATION_LIMITS.PUBLISHER_MAX}
                    value={formState.publisher}
                    onChange={(e) => setFormState({ ...formState, publisher: e.target.value })}
                    className="mt-1 w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#57534E]">ISBN (Optional)</span>
                  <input
                    type="text"
                    maxLength={VALIDATION_LIMITS.ISBN_MAX}
                    value={formState.isbn}
                    onChange={(e) => setFormState({ ...formState, isbn: e.target.value })}
                    className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs font-medium text-[#57534E]">Total Copies *</span>
                  <input
                    type="number"
                    required
                    min={1}
                    max={VALIDATION_LIMITS.TOTAL_COPIES_MAX}
                    value={formState.totalCopies}
                    onChange={(e) => {
                      const nextTotal = Math.max(1, Number(e.target.value));
                      setFormState({
                        ...formState,
                        totalCopies: nextTotal,
                        availableCopies: Math.min(formState.availableCopies, nextTotal),
                      });
                    }}
                    className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#57534E]">Available on Shelf *</span>
                  <input
                    type="number"
                    required
                    min={0}
                    max={formState.totalCopies}
                    value={formState.availableCopies}
                    onChange={(e) =>
                      setFormState({ ...formState, availableCopies: Number(e.target.value) })
                    }
                    className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-[#57534E]">Editorial Synopsis</span>
                <textarea
                  rows={3}
                  maxLength={VALIDATION_LIMITS.SYNOPSIS_MAX}
                  value={formState.synopsis}
                  onChange={(e) => setFormState({ ...formState, synopsis: e.target.value })}
                  className="mt-1 w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                />
              </label>

              <div className="pt-4 border-t border-[#E5DFD3] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-[#57534E] hover:text-[#1C1917]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-medium bg-[#9A3412] text-white rounded-lg hover:bg-[#7C2D12] disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : editingBook ? 'Save Changes' : 'Add to Catalog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
