import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, UserCheck, UserX, X } from 'lucide-react';
import {
  VALIDATION_LIMITS,
  type LoanRecord,
  type MemberRecord,
  type MemberStatus,
  type MembershipTier,
} from '../types';
import type { MemberInput } from '../services/libraryService';

interface MembersViewProps {
  members: MemberRecord[];
  loans: LoanRecord[];
  isSignedIn: boolean;
  loading: boolean;
  onRequireAuth: () => void;
  onCreateMember: (input: MemberInput) => Promise<void>;
  onUpdateMember: (id: string, input: MemberInput) => Promise<void>;
  onDeleteMember: (id: string) => Promise<void>;
  onOpenReturnModal: (loan: LoanRecord) => void;
}

export function MembersView({
  members,
  loans,
  isSignedIn,
  loading,
  onRequireAuth,
  onCreateMember,
  onUpdateMember,
  onDeleteMember,
  onOpenReturnModal,
}: MembersViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | MemberStatus>('All');
  const [tierFilter, setTierFilter] = useState<'All' | MembershipTier>('All');

  const [selectedMember, setSelectedMember] = useState<MemberRecord | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<MemberRecord | null>(null);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [formState, setFormState] = useState<MemberInput>({
    memberCode: '',
    fullName: '',
    fullNameBn: '',
    phone: '',
    email: '',
    neighborhood: '',
    membershipTier: 'Standard',
    status: 'Active',
    maxLoans: 3,
    joinedAt: new Date().toISOString().slice(0, 10),
  });

  const activeLoanCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const loan of loans) {
      if (loan.status === 'Active') {
        map.set(loan.memberId, (map.get(loan.memberId) ?? 0) + 1);
      }
    }
    return map;
  }, [loans]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (statusFilter !== 'All' && m.status !== statusFilter) return false;
      if (tierFilter !== 'All' && m.membershipTier !== tierFilter) return false;
      if (!q) return true;
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.fullNameBn.toLowerCase().includes(q) ||
        m.memberCode.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        m.neighborhood.toLowerCase().includes(q)
      );
    });
  }, [members, search, statusFilter, tierFilter]);

  function openAddModal() {
    if (!isSignedIn) {
      onRequireAuth();
      return;
    }
    const nextCode = `MEM-00${members.length + 1}`.slice(0, 8);
    setEditingMember(null);
    setFormError('');
    setFormState({
      memberCode: nextCode,
      fullName: '',
      fullNameBn: '',
      phone: '',
      email: '',
      neighborhood: '',
      membershipTier: 'Standard',
      status: 'Active',
      maxLoans: 3,
      joinedAt: new Date().toISOString().slice(0, 10),
    });
    setFormOpen(true);
  }

  function openEditModal(member: MemberRecord) {
    if (!isSignedIn) {
      onRequireAuth();
      return;
    }
    setEditingMember(member);
    setFormError('');
    setFormState({
      memberCode: member.memberCode,
      fullName: member.fullName,
      fullNameBn: member.fullNameBn,
      phone: member.phone,
      email: member.email,
      neighborhood: member.neighborhood,
      membershipTier: member.membershipTier,
      status: member.status,
      maxLoans: member.maxLoans,
      joinedAt: member.joinedAt,
    });
    setFormOpen(true);
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    if (
      !formState.memberCode.trim() ||
      !formState.fullName.trim() ||
      formState.phone.trim().length < VALIDATION_LIMITS.PHONE_MIN ||
      !formState.neighborhood.trim()
    ) {
      setFormError('Please provide member ID, full name, valid phone number, and neighborhood.');
      return;
    }
    setSubmitting(true);
    try {
      if (editingMember) {
        await onUpdateMember(editingMember.id, formState);
      } else {
        await onCreateMember(formState);
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save member record.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(member: MemberRecord) {
    if (!isSignedIn) {
      onRequireAuth();
      return;
    }
    if ((activeLoanCounts.get(member.id) ?? 0) > 0) {
      setFormError('Return all active borrowed books before deleting this member.');
      return;
    }
    await onDeleteMember(member.id);
    if (selectedMember?.id === member.id) {
      setSelectedMember(null);
    }
  }

  const memberLoans = selectedMember
    ? loans.filter((l) => l.memberId === selectedMember.id)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DFD3] pb-5">
        <div>
          <p className="text-xs tracking-widest uppercase text-[#57534E] mb-1">
            সদস্য নিবন্ধন · Member Directory
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1C1917]">
            Library Members &amp; Borrowing Quotas
          </h1>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#9A3412] text-white rounded-lg hover:bg-[#7C2D12] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Register Member
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E5DFD3] rounded-xl p-4 flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#57534E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search member name, বাংলা নাম, MEM code, phone, or neighborhood..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#F4EFE6] rounded-lg">
            {(['All', 'Active', 'Suspended'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === status
                    ? 'bg-white text-[#1C1917] shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F4EFE6] rounded-lg">
            {(['All', 'Patron', 'Standard', 'Student'] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setTierFilter(tier)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  tierFilter === tier
                    ? 'bg-white text-[#1C1917] shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {tier}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="bg-white border border-[#E5DFD3] rounded-xl p-6 space-y-3 animate-pulse">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="h-10 bg-[#EFE9DE] rounded" />
          ))}
        </div>
      ) : filteredMembers.length === 0 ? (
        <div className="bg-white border border-[#E5DFD3] rounded-xl p-12 text-center">
          <h2 className="font-editorial text-2xl font-semibold text-[#1C1917] mb-2">
            No matching members
          </h2>
          <p className="text-sm text-[#57534E] mb-6">
            Try clearing your filters or register a new neighborhood reader.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#9A3412] text-white rounded-lg hover:bg-[#7C2D12]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Register Member
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E5DFD3] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5DFD3] bg-[#FBF9F5] text-xs font-medium text-[#57534E]">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Member Name</th>
                  <th className="py-3 px-4">Neighborhood</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">Tier</th>
                  <th className="py-3 px-4 text-right">Loans</th>
                  <th className="py-3 px-4">Standing</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE0] text-sm">
                {filteredMembers.map((member) => {
                  const activeCount = activeLoanCounts.get(member.id) ?? 0;
                  return (
                    <tr key={member.id} className="hover:bg-[#FBF9F5]">
                      <td className="py-3 px-4 font-mono text-xs text-[#57534E] tabular-nums whitespace-nowrap">
                        {member.memberCode}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => setSelectedMember(member)}
                          className="text-left hover:text-[#9A3412]"
                        >
                          <p className="font-medium text-[#1C1917]">{member.fullName}</p>
                          {member.fullNameBn && (
                            <p className="text-xs text-[#57534E]">{member.fullNameBn}</p>
                          )}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#57534E]">
                        {member.neighborhood}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#1C1917] tabular-nums whitespace-nowrap">
                        {member.phone}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#57534E] whitespace-nowrap">
                        {member.membershipTier}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        <span
                          className={
                            activeCount >= member.maxLoans
                              ? 'text-[#B45309] font-medium'
                              : 'text-[#1C1917]'
                          }
                        >
                          {activeCount}/{member.maxLoans}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">
                        {member.status === 'Active' ? (
                          <span className="inline-flex items-center gap-1 text-[#14532D]">
                            <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#B91C1C]">
                            <UserX className="w-3.5 h-3.5" aria-hidden="true" />
                            Suspended
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedMember(member)}
                            className="px-2.5 py-1 text-xs font-medium rounded-md bg-[#F4EFE6] text-[#1C1917] hover:bg-[#EAE3D6]"
                          >
                            Card
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(member)}
                            aria-label={`Edit ${member.fullName}`}
                            className="p-1.5 text-[#57534E] hover:text-[#1C1917] rounded-md hover:bg-[#F4EFE6]"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(member)}
                            aria-label={`Remove ${member.fullName}`}
                            className="p-1.5 text-[#57534E] hover:text-[#B91C1C] rounded-md hover:bg-[#FEF2F2]"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Member Card & Borrowing Drawer */}
      {selectedMember && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Member profile for ${selectedMember.fullName}`}
        >
          <div className="w-full max-w-lg bg-[#FBF9F5] h-full overflow-y-auto border-l border-[#E5DFD3] p-6 sm:p-8 flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-[#E5DFD3] pb-4">
                <span className="font-mono text-xs tracking-wider text-[#57534E] tabular-nums">
                  PATABAHAR READER CARD
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedMember(null)}
                  aria-label="Close member drawer"
                  className="p-2 rounded-lg text-[#57534E] hover:text-[#1C1917] hover:bg-[#EFE9DE]"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Archival Library Card */}
              <div className="bg-[#1C1917] text-[#FBF9F5] rounded-xl p-6 space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-mono tracking-widest text-[#D6CFC4] uppercase">
                      পাতাবাহার গ্রন্থাগার
                    </p>
                    <h2 className="font-editorial text-2xl font-semibold mt-1">
                      {selectedMember.fullName}
                    </h2>
                    {selectedMember.fullNameBn && (
                      <p className="text-sm text-[#D6CFC4]">{selectedMember.fullNameBn}</p>
                    )}
                  </div>
                  <span className="font-mono text-xs text-[#F3D2AE] tabular-nums">
                    {selectedMember.memberCode}
                  </span>
                </div>
                <div className="pt-4 border-t border-white/15 flex items-center justify-between text-xs text-[#D6CFC4]">
                  <span>
                    {selectedMember.membershipTier} Tier · Max {selectedMember.maxLoans} books
                  </span>
                  <span className="font-mono tabular-nums">
                    Since {selectedMember.joinedAt}
                  </span>
                </div>
              </div>

              <dl className="divide-y divide-[#E5DFD3] border-y border-[#E5DFD3] text-sm">
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#57534E]">Phone</dt>
                  <dd className="font-mono text-xs text-[#1C1917] tabular-nums">{selectedMember.phone}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#57534E]">Email</dt>
                  <dd className="text-[#1C1917]">{selectedMember.email || 'Not recorded'}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#57534E]">Neighborhood</dt>
                  <dd className="text-[#1C1917]">{selectedMember.neighborhood}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#57534E]">Standing</dt>
                  <dd
                    className={`font-medium ${
                      selectedMember.status === 'Active' ? 'text-[#14532D]' : 'text-[#B91C1C]'
                    }`}
                  >
                    {selectedMember.status}
                  </dd>
                </div>
              </dl>

              <div className="space-y-3">
                <h3 className="text-xs font-medium uppercase tracking-wider text-[#57534E]">
                  Borrowing History ({memberLoans.length})
                </h3>
                {memberLoans.length === 0 ? (
                  <p className="text-sm text-[#57534E] py-4 border-t border-[#E5DFD3]">
                    No borrowing records yet for this member.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#E5DFD3] bg-white border border-[#E5DFD3] rounded-lg">
                    {memberLoans.map((loan) => (
                      <li key={loan.id} className="p-3.5 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-medium text-[#1C1917]">{loan.bookTitleBn}</p>
                          <p className="text-xs text-[#57534E] font-mono tabular-nums">
                            Issued {loan.issuedAt} · Due {loan.dueDate}
                          </p>
                        </div>
                        {loan.status === 'Active' ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedMember(null);
                              onOpenReturnModal(loan);
                            }}
                            className="px-2.5 py-1 text-xs font-medium bg-[#F4EFE6] text-[#9A3412] rounded-md hover:bg-[#EAE3D6] whitespace-nowrap shrink-0"
                          >
                            Return
                          </button>
                        ) : (
                          <span className="text-xs text-[#57534E] whitespace-nowrap">
                            Returned {loan.returnedAt}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="pt-6 mt-6 border-t border-[#E5DFD3] flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  const target = selectedMember;
                  setSelectedMember(null);
                  openEditModal(target);
                }}
                className="px-4 py-2 text-sm font-medium bg-[#1C1917] text-white rounded-lg hover:bg-[#292524]"
              >
                Edit Member Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Member Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingMember ? 'Edit member profile' : 'Register library member'}
        >
          <div className="bg-white border border-[#E5DFD3] rounded-xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-[#E5DFD3] pb-4 mb-5">
              <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
                {editingMember ? 'Edit Member Record' : 'Register New Library Member'}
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
                  <span className="text-xs font-medium text-[#57534E]">Member Code *</span>
                  <input
                    type="text"
                    required
                    maxLength={VALIDATION_LIMITS.ACCESSION_MAX}
                    value={formState.memberCode}
                    onChange={(e) => setFormState({ ...formState, memberCode: e.target.value })}
                    className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#57534E]">Joined Date *</span>
                  <input
                    type="date"
                    required
                    value={formState.joinedAt}
                    onChange={(e) => setFormState({ ...formState, joinedAt: e.target.value })}
                    className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs font-medium text-[#57534E]">Full Name (English) *</span>
                  <input
                    type="text"
                    required
                    maxLength={VALIDATION_LIMITS.MEMBER_NAME_MAX}
                    value={formState.fullName}
                    onChange={(e) => setFormState({ ...formState, fullName: e.target.value })}
                    className="mt-1 w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#57534E]">Full Name (বাংলা)</span>
                  <input
                    type="text"
                    maxLength={VALIDATION_LIMITS.MEMBER_NAME_MAX}
                    value={formState.fullNameBn}
                    onChange={(e) => setFormState({ ...formState, fullNameBn: e.target.value })}
                    placeholder="Optional"
                    className="mt-1 w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs font-medium text-[#57534E]">Phone Number *</span>
                  <input
                    type="tel"
                    required
                    minLength={VALIDATION_LIMITS.PHONE_MIN}
                    maxLength={VALIDATION_LIMITS.PHONE_MAX}
                    value={formState.phone}
                    onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                    className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#57534E]">Email (Optional)</span>
                  <input
                    type="email"
                    maxLength={VALIDATION_LIMITS.EMAIL_MAX}
                    value={formState.email}
                    onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                    className="mt-1 w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-[#57534E]">Neighborhood / Address *</span>
                <input
                  type="text"
                  required
                  maxLength={VALIDATION_LIMITS.NEIGHBORHOOD_MAX}
                  value={formState.neighborhood}
                  onChange={(e) => setFormState({ ...formState, neighborhood: e.target.value })}
                  className="mt-1 w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block">
                  <span className="text-xs font-medium text-[#57534E]">Membership Tier</span>
                  <select
                    value={formState.membershipTier}
                    onChange={(e) => {
                      const tier = e.target.value as MembershipTier;
                      const defaultQuota = tier === 'Patron' ? 5 : 3;
                      setFormState({ ...formState, membershipTier: tier, maxLoans: defaultQuota });
                    }}
                    className="mt-1 w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  >
                    <option value="Standard">Standard</option>
                    <option value="Student">Student</option>
                    <option value="Patron">Patron</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#57534E]">Max Books</span>
                  <input
                    type="number"
                    required
                    min={1}
                    max={VALIDATION_LIMITS.MAX_LOANS_LIMIT}
                    value={formState.maxLoans}
                    onChange={(e) => setFormState({ ...formState, maxLoans: Number(e.target.value) })}
                    className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#57534E]">Standing</span>
                  <select
                    value={formState.status}
                    onChange={(e) => setFormState({ ...formState, status: e.target.value as MemberStatus })}
                    className="mt-1 w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg focus:outline-none focus:border-[#9A3412]"
                  >
                    <option value="Active">Active</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                </label>
              </div>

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
                  {submitting ? 'Saving...' : editingMember ? 'Save Member' : 'Register Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
