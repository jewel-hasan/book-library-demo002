export type BookCategory =
  | 'Upanyas'
  | 'Golpo'
  | 'Kobita'
  | 'Prabandha'
  | 'Detective'
  | 'Biography'
  | 'Drama'
  | 'Children';

export type CoverTone = 'terracotta' | 'lapis' | 'forest' | 'ochre' | 'charcoal';

export type MembershipTier = 'Standard' | 'Student' | 'Patron';
export type MemberStatus = 'Active' | 'Suspended';
export type LoanStatus = 'Active' | 'Returned';

export interface BookRecord {
  id: string;
  ownerId: string;
  accessionCode: string;
  titleBn: string;
  titleEn: string;
  authorBn: string;
  authorEn: string;
  category: BookCategory;
  shelfLocation: string;
  publicationYear: number;
  publisher: string;
  isbn: string;
  totalCopies: number;
  availableCopies: number;
  coverImage: string;
  coverTone: CoverTone;
  synopsis: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MemberRecord {
  id: string;
  ownerId: string;
  memberCode: string;
  fullName: string;
  fullNameBn: string;
  phone: string;
  email: string;
  neighborhood: string;
  membershipTier: MembershipTier;
  status: MemberStatus;
  maxLoans: number;
  joinedAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LoanRecord {
  id: string;
  ownerId: string;
  bookId: string;
  bookTitleBn: string;
  bookTitleEn: string;
  memberId: string;
  memberName: string;
  memberCode: string;
  issuedAt: string;
  dueDate: string;
  returnedAt: string;
  status: LoanStatus;
  fineAmount: number;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const VALIDATION_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  ACCESSION_MAX: 32,
  TITLE_MAX: 160,
  AUTHOR_MAX: 120,
  SHELF_MAX: 48,
  PUBLISHER_MAX: 120,
  ISBN_MAX: 32,
  SYNOPSIS_MAX: 600,
  MEMBER_NAME_MAX: 120,
  PHONE_MIN: 4,
  PHONE_MAX: 32,
  EMAIL_MAX: 120,
  NEIGHBORHOOD_MAX: 120,
  NOTES_MAX: 300,
  TOTAL_COPIES_MAX: 500,
  MAX_LOANS_LIMIT: 20,
  DAILY_FINE_BDT: 5,
} as const;

export const CATEGORY_LABELS: Record<BookCategory, { en: string; bn: string }> = {
  Upanyas: { en: 'Novel', bn: 'উপন্যাস' },
  Golpo: { en: 'Short Stories', bn: 'গল্পসংগ্রহ' },
  Kobita: { en: 'Poetry', bn: 'কবিতা' },
  Prabandha: { en: 'Essays', bn: 'প্রবন্ধ' },
  Detective: { en: 'Mystery', bn: 'গোয়েন্দা' },
  Biography: { en: 'Biography', bn: 'জীবনী' },
  Drama: { en: 'Drama', bn: 'নাটক' },
  Children: { en: 'Juvenile', bn: 'কিশোর সাহিত্য' },
};
