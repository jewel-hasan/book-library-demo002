import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { buildSeedLoans, SEED_BOOKS, SEED_MEMBERS } from '../data/seedCatalog';
import {
  type BookRecord,
  type LoanRecord,
  type MemberRecord,
  VALIDATION_LIMITS,
} from '../types';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function subscribeBooks(
  ownerId: string,
  onData: (books: BookRecord[]) => void,
  onError: (err: unknown) => void
) {
  const q = query(collection(db, 'books'), where('ownerId', '==', ownerId));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BookRecord, 'id'>) }));
      items.sort((a, b) => a.accessionCode.localeCompare(b.accessionCode));
      onData(items);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, 'books');
    }
  );
}

export function subscribeMembers(
  ownerId: string,
  onData: (members: MemberRecord[]) => void,
  onError: (err: unknown) => void
) {
  const q = query(collection(db, 'members'), where('ownerId', '==', ownerId));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MemberRecord, 'id'>) }));
      items.sort((a, b) => a.memberCode.localeCompare(b.memberCode));
      onData(items);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, 'members');
    }
  );
}

export function subscribeLoans(
  ownerId: string,
  onData: (loans: LoanRecord[]) => void,
  onError: (err: unknown) => void
) {
  const q = query(collection(db, 'loans'), where('ownerId', '==', ownerId));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LoanRecord, 'id'>) }));
      items.sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
      onData(items);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, 'loans');
    }
  );
}

export async function seedInitialLibraryIfEmpty(ownerId: string): Promise<boolean> {
  try {
    const existingBooks = await getDocs(
      query(collection(db, 'books'), where('ownerId', '==', ownerId), limit(1))
    );
    const existingMembers = await getDocs(
      query(collection(db, 'members'), where('ownerId', '==', ownerId), limit(1))
    );
    if (!existingBooks.empty || !existingMembers.empty) {
      return false;
    }

    const batch = writeBatch(db);
    const suffix = ownerId.slice(0, 6).replace(/[^a-zA-Z0-9_-]/g, 'u');
    const bookIdMap = new Map<string, string>();
    const memberIdMap = new Map<string, string>();

    for (const book of SEED_BOOKS) {
      const docId = `${book.id}_${suffix}`;
      bookIdMap.set(book.id, docId);
      const { id: _ignore, ...rest } = book;
      batch.set(doc(db, 'books', docId), {
        ...rest,
        ownerId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const member of SEED_MEMBERS) {
      const docId = `${member.id}_${suffix}`;
      memberIdMap.set(member.id, docId);
      const { id: _ignore, ...rest } = member;
      batch.set(doc(db, 'members', docId), {
        ...rest,
        ownerId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    const loanBatch = writeBatch(db);
    for (const loan of buildSeedLoans(ownerId)) {
      const docId = `${loan.id}_${suffix}`;
      const { id: _ignore, ...rest } = loan;
      loanBatch.set(doc(db, 'loans', docId), {
        ...rest,
        bookId: bookIdMap.get(loan.bookId) ?? loan.bookId,
        memberId: memberIdMap.get(loan.memberId) ?? loan.memberId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await loanBatch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'books/members/loans');
  }
}

export type BookInput = Omit<BookRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;

function sanitizeBookPayload(input: BookInput) {
  const totalCopies = Math.max(1, Math.min(VALIDATION_LIMITS.TOTAL_COPIES_MAX, Math.round(input.totalCopies)));
  const availableCopies = Math.max(0, Math.min(totalCopies, Math.round(input.availableCopies)));
  return {
    accessionCode: input.accessionCode.trim().slice(0, VALIDATION_LIMITS.ACCESSION_MAX),
    titleBn: input.titleBn.trim().slice(0, VALIDATION_LIMITS.TITLE_MAX),
    titleEn: input.titleEn.trim().slice(0, VALIDATION_LIMITS.TITLE_MAX),
    authorBn: input.authorBn.trim().slice(0, VALIDATION_LIMITS.AUTHOR_MAX),
    authorEn: input.authorEn.trim().slice(0, VALIDATION_LIMITS.AUTHOR_MAX),
    category: input.category,
    shelfLocation: input.shelfLocation.trim().slice(0, VALIDATION_LIMITS.SHELF_MAX),
    publicationYear: Math.max(1800, Math.min(2100, Math.round(input.publicationYear))),
    publisher: input.publisher.trim().slice(0, VALIDATION_LIMITS.PUBLISHER_MAX),
    isbn: input.isbn.trim().slice(0, VALIDATION_LIMITS.ISBN_MAX),
    totalCopies,
    availableCopies,
    coverImage: input.coverImage.trim().slice(0, 240),
    coverTone: input.coverTone,
    synopsis: input.synopsis.trim().slice(0, VALIDATION_LIMITS.SYNOPSIS_MAX),
  };
}

export async function createBook(ownerId: string, input: BookInput): Promise<string> {
  const bookId = makeSafeId('book');
  const clean = sanitizeBookPayload(input);
  try {
    await setDoc(doc(db, 'books', bookId), {
      ...clean,
      ownerId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return bookId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `books/${bookId}`);
  }
}

export async function updateBook(bookId: string, input: BookInput): Promise<void> {
  const clean = sanitizeBookPayload(input);
  try {
    await updateDoc(doc(db, 'books', bookId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `books/${bookId}`);
  }
}

export async function removeBook(bookId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'books', bookId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `books/${bookId}`);
  }
}

export type MemberInput = Omit<MemberRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;

function sanitizeMemberPayload(input: MemberInput) {
  return {
    memberCode: input.memberCode.trim().slice(0, VALIDATION_LIMITS.ACCESSION_MAX),
    fullName: input.fullName.trim().slice(0, VALIDATION_LIMITS.MEMBER_NAME_MAX),
    fullNameBn: input.fullNameBn.trim().slice(0, VALIDATION_LIMITS.MEMBER_NAME_MAX),
    phone: input.phone.trim().slice(0, VALIDATION_LIMITS.PHONE_MAX),
    email: input.email.trim().slice(0, VALIDATION_LIMITS.EMAIL_MAX),
    neighborhood: input.neighborhood.trim().slice(0, VALIDATION_LIMITS.NEIGHBORHOOD_MAX),
    membershipTier: input.membershipTier,
    status: input.status,
    maxLoans: Math.max(1, Math.min(VALIDATION_LIMITS.MAX_LOANS_LIMIT, Math.round(input.maxLoans))),
    joinedAt: input.joinedAt.trim().slice(0, 40),
  };
}

export async function createMember(ownerId: string, input: MemberInput): Promise<string> {
  const memberId = makeSafeId('mem');
  const clean = sanitizeMemberPayload(input);
  try {
    await setDoc(doc(db, 'members', memberId), {
      ...clean,
      ownerId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return memberId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `members/${memberId}`);
  }
}

export async function updateMember(memberId: string, input: MemberInput): Promise<void> {
  const clean = sanitizeMemberPayload(input);
  try {
    await updateDoc(doc(db, 'members', memberId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `members/${memberId}`);
  }
}

export async function removeMember(memberId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'members', memberId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `members/${memberId}`);
  }
}

export async function issueLoanAtomic(params: {
  ownerId: string;
  book: BookRecord;
  member: MemberRecord;
  issuedAt: string;
  dueDate: string;
  notes: string;
}): Promise<string> {
  const { ownerId, book, member, issuedAt, dueDate, notes } = params;
  if (book.availableCopies <= 0) {
    throw new Error('No shelf copies available to issue.');
  }
  if (member.status !== 'Active') {
    throw new Error('Member account is currently suspended.');
  }
  const loanId = makeSafeId('loan');
  const batch = writeBatch(db);
  batch.set(doc(db, 'loans', loanId), {
    ownerId,
    bookId: book.id,
    bookTitleBn: book.titleBn.slice(0, VALIDATION_LIMITS.TITLE_MAX),
    bookTitleEn: book.titleEn.slice(0, VALIDATION_LIMITS.TITLE_MAX),
    memberId: member.id,
    memberName: member.fullName.slice(0, VALIDATION_LIMITS.MEMBER_NAME_MAX),
    memberCode: member.memberCode.slice(0, VALIDATION_LIMITS.ACCESSION_MAX),
    issuedAt: issuedAt.slice(0, 40),
    dueDate: dueDate.slice(0, 40),
    returnedAt: '',
    status: 'Active',
    fineAmount: 0,
    notes: notes.trim().slice(0, VALIDATION_LIMITS.NOTES_MAX),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'books', book.id), {
    availableCopies: Math.max(0, book.availableCopies - 1),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return loanId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `loans/${loanId}`);
  }
}

export async function returnLoanAtomic(params: {
  loan: LoanRecord;
  book: BookRecord | undefined;
  returnedAt: string;
  fineAmount: number;
  notes?: string;
}): Promise<void> {
  const { loan, book, returnedAt, fineAmount, notes } = params;
  const batch = writeBatch(db);
  batch.update(doc(db, 'loans', loan.id), {
    status: 'Returned',
    returnedAt: returnedAt.slice(0, 40),
    fineAmount: Math.max(0, Math.round(fineAmount)),
    notes: (notes ?? loan.notes).trim().slice(0, VALIDATION_LIMITS.NOTES_MAX),
    updatedAt: serverTimestamp(),
  });
  if (book) {
    batch.update(doc(db, 'books', book.id), {
      availableCopies: Math.min(book.totalCopies, book.availableCopies + 1),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `loans/${loan.id}`);
  }
}

export async function renewLoan(loanId: string, newDueDate: string, notes: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'loans', loanId), {
      dueDate: newDueDate.slice(0, 40),
      notes: notes.trim().slice(0, VALIDATION_LIMITS.NOTES_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `loans/${loanId}`);
  }
}
