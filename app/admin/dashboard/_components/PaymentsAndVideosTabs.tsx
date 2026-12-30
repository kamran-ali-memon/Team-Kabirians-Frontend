'use client';

import { useState } from 'react';
import api from '@/lib/api';
import ResultBadge from '@/components/ResultBadge';
import { findSlotResult, formatScore, poolNumber } from '@/lib/results';
import PoolControls from './PoolControls';
import SearchEmpty from './SearchEmpty';
import TeamVideoTracker from './TeamVideoTracker';
import type { AdminSearch, FolderSearch } from '../_utils/adminSearch';
import { effectivePoolFilter, filterRowsByPool, type PoolFilter } from '../_utils/resultRows';
import { divisionNames } from '../_utils/savedCards';
import {
  ArrowRight, ArrowLeft, FileSpreadsheet, CheckCircle2,
  CreditCard, Clock, AlertCircle, Filter, ChevronLeft,
  ChevronRight, Video, Folder, FolderOpen, Play, ExternalLink, Users,
  Lock, Unlock, Check, X, ListChecks
} from 'lucide-react';
import { getSafeExternalVideoUrl } from '@/components/UniversalAthletePlayer';
import {
  getAthletes,
  getRegId,
  getEntityEventId,
  isRegPending,
  isRegApproved,
  isRegRejected,
  isInternationalReg,
  getCleanAthleteDivision,
  doesAthleteMatchCategory,
  doesAthleteMatchSubcategory,
  getCategoryAthletesCount,
  getSubcategoryAthletesCount,
  exportCategoryWiseCSV,
  getPlayerVideoUrl,
  getMatchingCategoryVideoSlots,
  getVideoSubmissionStats,
  groupRegistrationsByTeam,
} from '../_utils/adminHelpers';

export function PaymentsTab({
  events,
  registrations,
  selectedPaymentEvent,
  setSelectedPaymentEvent,
  paymentFilterTab,
  setPaymentFilterTab,
  paymentPage,
  setPaymentPage,
  paymentPageSize = 'all',
  setPaymentPageSize,
  itemsPerPage,
  currentEventRegistrations,
  consolidatedPaymentTeams,
  searchedPaymentTeams,
  filteredPayments,
  totalPaymentPages,
  paginatedPayments,
  setSelectedPaymentProof,
  search,
  onClearSearch,
}: any) {
  // Money totals always cover the whole tournament; the filter counts and rows follow the search.
  const teamsList = consolidatedPaymentTeams || groupRegistrationsByTeam(currentEventRegistrations || []);
  const searchedTeams = searchedPaymentTeams || teamsList;

  return (
    <div className="space-y-6 animate-in fade-in">
      {!selectedPaymentEvent && (
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
            <h2 className="text-xl font-black text-slate-900">Payment Management</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select a championship tournament below to inspect PKR and International USD payment receipts.
            </p>
          </div>

          {search.active && events.length === 0 && <SearchEmpty query={search.query} onClear={onClearSearch} />}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {events.map((ev: any) => {
              const evId = String(ev._id || ev.id);
              const eventRegs = registrations.filter((r: any) => getEntityEventId(r) === evId);
              const consolidatedEvTeams = groupRegistrationsByTeam(eventRegs);
              const evPending = consolidatedEvTeams.filter((r: any) =>
                isRegPending(r.registrationStatus || r.status)
              ).length;

              // ONLY Approved Teams contribute to the counter
              const pkrTotal = consolidatedEvTeams
                .filter((r: any) => !isInternationalReg(r) && isRegApproved(r.registrationStatus || r.status))
                .reduce((sum: number, r: any) => {
                  const amt = Number(r.approvedAmountPaid !== undefined ? r.approvedAmountPaid : (r.totalAmountPaid !== undefined ? r.totalAmountPaid : r.totalAmountDue)) || 0;
                  return sum + amt;
                }, 0);

              const usdTotal = consolidatedEvTeams
                .filter((r: any) => isInternationalReg(r) && isRegApproved(r.registrationStatus || r.status))
                .reduce((sum: number, r: any) => {
                  const amt = Number(r.approvedAmountPaid !== undefined ? r.approvedAmountPaid : (r.totalAmountPaid !== undefined ? r.totalAmountPaid : r.totalAmountDue)) || 0;
                  return sum + amt;
                }, 0);

              return (
                <div
                  key={ev._id}
                  onClick={() => {
                    setSelectedPaymentEvent(ev);
                    setPaymentFilterTab('all');
                    setPaymentPage(1);
                  }}
                  className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs hover:border-[#1E3A8A] transition cursor-pointer space-y-4 group"
                >
                  <div className="flex justify-between items-start">
                    <span className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1E3A8A]">
                      {ev.eventType}
                    </span>
                    {evPending > 0 ? (
                      <span className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200">
                        {evPending} Review Pending
                      </span>
                    ) : (
                      <span className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                        All Cleared
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 text-base group-hover:text-[#1E3A8A] transition">
                      {ev.title}
                    </h3>
                    <div className="flex items-center gap-3 mt-1.5">
                      <span className="text-xs font-mono font-bold text-emerald-600">
                        PKR {pkrTotal.toLocaleString()}
                      </span>
                      {usdTotal > 0 && (
                        <span className="text-xs font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                          ${usdTotal.toLocaleString()} USD
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-xs text-blue-600 font-bold pt-3 border-t flex items-center justify-between">
                    <span>Open Payments Ledger</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {selectedPaymentEvent && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs">
            <div>
              <button
                onClick={() => setSelectedPaymentEvent(null)}
                className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 mb-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to All Events
              </button>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                Payments &mdash; {selectedPaymentEvent.title}
              </h2>
            </div>

            <button
              onClick={() => exportCategoryWiseCSV(selectedPaymentEvent, currentEventRegistrations)}
              className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
          </div>

          {/* SEPARATE PKR & USD METRIC CARDS */}
          {(() => {
            const pkrTeams = teamsList.filter((r: any) => !isInternationalReg(r));
            const usdTeams = teamsList.filter((r: any) => isInternationalReg(r));

            // Payment Counter: Sirf Approved Teams ka balance count hoga
            const pkrApprovedTeams = pkrTeams.filter((r: any) => isRegApproved(r.registrationStatus || r.status));
            const usdApprovedTeams = usdTeams.filter((r: any) => isRegApproved(r.registrationStatus || r.status));

            const pkrTotalAmount = pkrApprovedTeams.reduce(
              (sum: number, r: any) => {
                const amt = Number(r.approvedAmountPaid !== undefined ? r.approvedAmountPaid : (r.totalAmountPaid !== undefined ? r.totalAmountPaid : r.totalAmountDue)) || 0;
                return sum + amt;
              },
              0
            );

            const usdTotalAmount = usdApprovedTeams.reduce(
              (sum: number, r: any) => {
                const amt = Number(r.approvedAmountPaid !== undefined ? r.approvedAmountPaid : (r.totalAmountPaid !== undefined ? r.totalAmountPaid : r.totalAmountDue)) || 0;
                return sum + amt;
              },
              0
            );

            const pendingCount = teamsList.filter((r: any) =>
              isRegPending(r.registrationStatus || r.status)
            ).length;

            const approvedCount = teamsList.filter((r: any) =>
              isRegApproved(r.registrationStatus || r.status)
            ).length;

            return (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-in fade-in">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase text-slate-400 block tracking-wider">
                      Pakistani Teams (PKR)
                    </span>
                    <span className="px-2 py-0.5 text-[11px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md">
                      Approved Only
                    </span>
                  </div>
                  <div className="text-2xl font-black text-slate-900 font-mono mt-1">
                    PKR {pkrTotalAmount.toLocaleString()}
                  </div>
                  <div className="text-[11px] font-bold text-emerald-600 mt-2">
                    {pkrApprovedTeams.length} of {pkrTeams.length} Teams Approved (Cleared)
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase text-slate-400 block tracking-wider">
                      International Teams (USD)
                    </span>
                    <span className="px-2 py-0.5 text-[11px] font-black bg-blue-50 text-blue-700 border border-blue-200 rounded-md">
                      Approved Only
                    </span>
                  </div>
                  <div className="text-2xl font-black text-blue-600 font-mono mt-1">
                    ${usdTotalAmount.toLocaleString()} USD
                  </div>
                  <div className="text-[11px] font-bold text-blue-600 mt-2">
                    {usdApprovedTeams.length} of {usdTeams.length} Teams Approved (Cleared)
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                  <span className="text-[11px] font-black uppercase text-slate-400 block tracking-wider">
                    Pending Review
                  </span>
                  <div className="text-2xl font-black text-[#E63946] font-mono mt-1">
                    {pendingCount} Teams
                  </div>
                  <div className="text-[11px] font-bold text-red-600 mt-2">
                    Verification required
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                  <span className="text-[11px] font-black uppercase text-slate-400 block tracking-wider">
                    Full Payments Cleared
                  </span>
                  <div className="text-2xl font-black text-emerald-700 font-mono mt-1">
                    {approvedCount} Teams
                  </div>
                  <div className="text-[11px] font-bold text-emerald-600 mt-2">
                    Approved &amp; Verified
                  </div>
                </div>
              </div>
            );
          })()}

          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              {[
                { id: 'all', label: `All (${searchedTeams.length})` },
                {
                  id: 'pending',
                  label: `Pending (${
                    searchedTeams.filter((r: any) =>
                      isRegPending(r.registrationStatus || r.status)
                    ).length
                  })`,
                },
                {
                  id: 'full',
                  label: `Approved (Full) (${
                    searchedTeams.filter((r: any) =>
                      isRegApproved(r.registrationStatus || r.status)
                    ).length
                  })`,
                },
                {
                  id: 'rejected',
                  label: `Rejected (${
                    searchedTeams.filter((r: any) =>
                      isRegRejected(r.registrationStatus || r.status)
                    ).length
                  })`,
                },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setPaymentFilterTab(tab.id as any);
                    setPaymentPage(1);
                  }}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer border ${
                    paymentFilterTab === tab.id
                      ? 'bg-red-50 text-[#E63946] border-red-300 shadow-2xs font-black'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {search.active && paginatedPayments.length === 0 ? (
            <SearchEmpty
              query={search.query}
              onClear={onClearSearch}
              onWiden={() => {
                setPaymentFilterTab('all');
                if (searchedTeams.length === 0) setSelectedPaymentEvent(null);
              }}
              widenLabel={searchedTeams.length === 0 ? 'Look in all tournaments' : 'Look in all statuses'}
            />
          ) : (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xs overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[700px]">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-black text-slate-400 uppercase tracking-wider">
                  <th className="py-4 px-6">#</th>
                  <th className="py-4 px-6">Team Name</th>
                  <th className="py-4 px-6">Event</th>
                  <th className="py-4 px-6">Amount</th>
                  <th className="py-4 px-6">Payment Mode</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {paginatedPayments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <CreditCard className="w-8 h-8 text-slate-300" />
                        <p className="text-xs font-bold text-slate-500">No teams found matching this filter.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedPayments.map((reg: any, idx: number) => {
                    const globalIndex = paymentPageSize === 'all' ? idx + 1 : (paymentPage - 1) * itemsPerPage + idx + 1;
                    const rawStatus = (
                      reg.registrationStatus ||
                      reg.status ||
                      'under_review'
                    ).toLowerCase();
                    const isApproved = rawStatus === 'approved';
                    const isRejected = rawStatus === 'rejected';
                    const isPending = !isApproved && !isRejected;

                    const isInt = isInternationalReg(reg);
                    const amountDisplay = Number(reg.totalAmountPaid !== undefined ? reg.totalAmountPaid : (reg.totalAmountDue || 0));
                    const batchCount = reg.batches?.length || 1;

                    return (
                      <tr key={getRegId(reg) || idx} className="hover:bg-slate-50/70 transition">
                        <td className="py-4 px-6 font-bold text-slate-400">{globalIndex}</td>
                        <td className="py-4 px-6 font-black text-slate-900">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span>{reg.teamName || reg.teamId?.teamName || 'Team Name'}</span>
                            {batchCount > 1 && (
                              <span className="px-2 py-0.5 text-[11px] font-black bg-purple-50 text-purple-700 border border-purple-200 rounded-md">
                                {batchCount} Batches
                              </span>
                            )}
                            {isInt && (
                              <span className="px-2 py-0.5 text-[11px] font-black uppercase bg-blue-50 text-blue-700 border border-blue-200 rounded-md">
                                🌐 INTL
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-6 text-slate-600 font-medium">
                          {selectedPaymentEvent.title}
                        </td>
                        <td className="py-4 px-6 font-mono font-bold text-slate-900">
                          {isInt ? (
                            <span className="text-blue-700 font-black">${amountDisplay.toLocaleString()} USD</span>
                          ) : (
                            <span>PKR {amountDisplay.toLocaleString()}</span>
                          )}
                        </td>
                        <td className="py-4 px-6">
                          <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {reg.paymentOption === 'half' ? 'HALF PAYMENT' : 'FULL PAYMENT'}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <span
                            className={`px-3 py-1 rounded-full text-[11px] font-black uppercase ${
                              isApproved
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : isPending
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-red-50 text-red-700 border border-red-200'
                            }`}
                          >
                            {isApproved ? 'Approved' : isPending ? 'Pending' : 'Rejected'}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <button
                            onClick={() => setSelectedPaymentProof(reg)}
                            className="px-4 py-1.5 rounded-full bg-blue-50 hover:bg-blue-100 text-[#1E3A8A] font-black text-xs border border-blue-200 transition cursor-pointer shadow-2xs"
                          >
                            View / Verify
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          )}

          {/* Pagination & Display Controls */}
          {filteredPayments.length > 0 && (
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-semibold text-slate-600">
              <div className="flex items-center gap-3 flex-wrap">
                <span>
                  Showing{' '}
                  <strong className="text-slate-900 font-black">
                    {paymentPageSize === 'all'
                      ? 1
                      : Math.min((paymentPage - 1) * itemsPerPage + 1, filteredPayments.length)}
                  </strong>{' '}
                  to{' '}
                  <strong className="text-slate-900 font-black">
                    {paymentPageSize === 'all'
                      ? filteredPayments.length
                      : Math.min(paymentPage * itemsPerPage, filteredPayments.length)}
                  </strong>{' '}
                  of <strong className="text-slate-900 font-black">{filteredPayments.length}</strong> teams
                </span>
                <span className="text-slate-200">|</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-400 font-bold uppercase">Show:</span>
                  {[
                    { val: 'all', label: `All (${filteredPayments.length})` },
                    { val: 10, label: '10' },
                    { val: 25, label: '25' },
                    { val: 50, label: '50' },
                  ].map((opt) => (
                    <button
                      key={String(opt.val)}
                      type="button"
                      onClick={() => {
                        if (typeof setPaymentPageSize === 'function') {
                          setPaymentPageSize(opt.val as any);
                        }
                        if (typeof setPaymentPage === 'function') {
                          setPaymentPage(1);
                        }
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer border ${
                        paymentPageSize === opt.val
                          ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {totalPaymentPages > 1 && paymentPageSize !== 'all' && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={paymentPage <= 1}
                    onClick={() => setPaymentPage((p: number) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold transition cursor-pointer flex items-center gap-1"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>

                  {Array.from({ length: totalPaymentPages }, (_, i) => i + 1).map((pNum) => (
                    <button
                      key={pNum}
                      type="button"
                      onClick={() => setPaymentPage(pNum)}
                      className={`w-8 h-8 rounded-xl text-xs font-bold transition cursor-pointer border ${
                        paymentPage === pNum
                          ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {pNum}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={paymentPage >= totalPaymentPages}
                    onClick={() => setPaymentPage((p: number) => Math.min(totalPaymentPages, p + 1))}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold transition cursor-pointer flex items-center gap-1"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function VideosTab({
  onlineEvents,
  allOnlineEvents,
  videoView,
  setVideoView,
  search,
  folderSearch,
  onClearSearch,
  categories,
  registrations,
  selectedVideoEvent,
  setSelectedVideoEvent,
  selectedVideoCategory,
  setSelectedVideoCategory,
  selectedVideoSubcategory,
  setSelectedVideoSubcategory,
  setActiveVideoPlayer,
  fetchAdminData,
  results = [],
  poolBusy = false,
  onPoolSplit,
  onPoolAssign,
}: any) {
  const { active: isSearching, query: searchQuery } = search as AdminSearch;
  const folders = folderSearch as FolderSearch;
  const showAllEvents = () => {
    setSelectedVideoEvent(null);
    setSelectedVideoCategory(null);
    setSelectedVideoSubcategory(null);
  };
  const [togglingEventId, setTogglingEventId] = useState<string | null>(null);
  // Pool tab per division; each division starts on "All".
  const [videoPoolFilters, setVideoPoolFilters] = useState<Record<string, PoolFilter>>({});
  const videoDivisionKey = `${selectedVideoEvent?._id || ''}|${selectedVideoCategory?._id || ''}|${selectedVideoSubcategory || ''}`;
  const videoPoolFilter: PoolFilter = videoPoolFilters[videoDivisionKey] ?? 'all';
  const setVideoPoolFilter = (filter: PoolFilter) =>
    setVideoPoolFilters((prev) => ({ ...prev, [videoDivisionKey]: filter }));
  const [actionNotice, setActionNotice] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const handleToggleVideoLock = async (event: any, explicitStatus?: boolean) => {
    const evId = String(event._id || event.id || '');
    if (!evId) return;

    const currentStatus = Boolean(event.videoSubmissionsOpen || event.isVideoUnlocked);
    const targetStatus = explicitStatus !== undefined ? explicitStatus : !currentStatus;

    try {
      setTogglingEventId(evId);

      // 1. Try dedicated lock route
      try {
        await api.put(`/events/${evId}/toggle-video-lock`, { videoSubmissionsOpen: targetStatus });
      } catch (e1) {
        // Fallback: standard event update
        await api.put(`/events/${evId}`, { videoSubmissionsOpen: targetStatus, isVideoUnlocked: targetStatus });
      }

      // Local state updates:
      event.videoSubmissionsOpen = targetStatus;
      event.isVideoUnlocked = targetStatus;

      if (selectedVideoEvent && String(selectedVideoEvent._id || selectedVideoEvent.id) === evId) {
        setSelectedVideoEvent({
          ...selectedVideoEvent,
          videoSubmissionsOpen: targetStatus,
          isVideoUnlocked: targetStatus,
        });
      }

      if (typeof fetchAdminData === 'function') {
        await fetchAdminData();
      }

      setActionNotice({
        msg: `Video submissions for "${event.title}" are now ${targetStatus ? 'UNLOCKED (Open for Teams)' : 'LOCKED (Closed for Teams)'}.`,
        type: 'success',
      });
      setTimeout(() => setActionNotice(null), 5000);
    } catch (err: any) {
      console.error('Toggle Video Lock Error:', err);
      setActionNotice({
        msg: err.response?.data?.message || err.message || 'Could not update the video lock status. Please try again.',
        type: 'error',
      });
      setTimeout(() => setActionNotice(null), 5000);
    } finally {
      setTogglingEventId(null);
    }
  };

  const getUnifiedRegistrations = () => {
    let localRegs: any[] = [];
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('registrations');
        if (stored) localRegs = JSON.parse(stored);
      } catch (e) {}
    }
    const list = [...(registrations || []), ...localRegs];
    const seen = new Set();
    return list.filter((r) => {
      const id = String(r._id || r.id || '');
      if (id && seen.has(id)) return false;
      if (id) seen.add(id);
      return true;
    });
  };

  const allRegs = getUnifiedRegistrations();

  const viewTabs = (
    <div role="group" aria-label="Video views" className="flex w-fit max-w-full flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xs">
      {[
        { id: 'review', label: 'Review Videos', icon: Video },
        { id: 'tracker', label: 'Team Video Tracker', icon: ListChecks },
      ].map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={videoView === id}
          onClick={() => setVideoView(id)}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
            videoView === id ? 'bg-[#E63946] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Icon className="h-4 w-4" />
          {label}
        </button>
      ))}
    </div>
  );

  if (videoView === 'tracker') {
    return (
      <div className="space-y-6 animate-in fade-in">
        {viewTabs}
        <TeamVideoTracker
          events={allOnlineEvents}
          registrations={registrations}
          categories={categories}
          initialEventId={selectedVideoEvent ? String(selectedVideoEvent._id || selectedVideoEvent.id) : undefined}
          search={search}
          onClearSearch={onClearSearch}
          onWatch={setActiveVideoPlayer}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in">
      {viewTabs}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              Online Video Submissions Hub
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Inspect performance videos organized by Tournament, Category, and Sub-Division folders.
            </p>
          </div>
          {selectedVideoEvent && (
            <div className="flex items-center gap-2">
              {(() => {
                const isUnlocked = Boolean(selectedVideoEvent.videoSubmissionsOpen || selectedVideoEvent.isVideoUnlocked);
                const isToggling = togglingEventId === String(selectedVideoEvent._id || selectedVideoEvent.id);

                return (
                  <button
                    type="button"
                    disabled={isToggling}
                    onClick={() => handleToggleVideoLock(selectedVideoEvent)}
                    className={`px-3.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs disabled:opacity-50 ${
                      isUnlocked
                        ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    }`}
                    title={isUnlocked ? 'Lock video submissions on portal for teams' : 'Unlock video submissions on portal for teams'}
                  >
                    {isToggling ? (
                      <span>Updating...</span>
                    ) : isUnlocked ? (
                      <>
                        <Lock className="w-3.5 h-3.5 text-amber-700" />
                        <span>Lock Submissions</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="w-3.5 h-3.5 text-white" />
                        <span>Unlock Submissions</span>
                      </>
                    )}
                  </button>
                );
              })()}

              <button
                type="button"
                onClick={() => {
                  if (selectedVideoSubcategory) setSelectedVideoSubcategory(null);
                  else if (selectedVideoCategory) setSelectedVideoCategory(null);
                  else setSelectedVideoEvent(null);
                }}
                className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back One Level</span>
              </button>
            </div>
          )}
        </div>

        {actionNotice && (
          <div className={`p-3 rounded-xl text-xs font-bold flex items-center justify-between ${
            actionNotice.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200'
          }`}>
            <span>{actionNotice.msg}</span>
            <button type="button" onClick={() => setActionNotice(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {selectedVideoEvent && (
          <div className={`p-3 rounded-2xl border text-xs flex items-center justify-between ${
            Boolean(selectedVideoEvent.videoSubmissionsOpen || selectedVideoEvent.isVideoUnlocked)
              ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
              : 'bg-amber-50/80 border-amber-200 text-amber-900'
          }`}>
            <div className="flex items-center gap-2">
              {Boolean(selectedVideoEvent.videoSubmissionsOpen || selectedVideoEvent.isVideoUnlocked) ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span><strong>Portal Status: UNLOCKED</strong> &mdash; Approved team heads can submit routine videos for this tournament.</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4 text-amber-700 shrink-0" />
                  <span><strong>Portal Status: LOCKED</strong> &mdash; Video submissions are currently locked for team heads on the Event Portal.</span>
                </>
              )}
            </div>
            <span className="text-[11px] font-black uppercase px-2 py-0.5 rounded-md bg-white/70 border border-current">
              {Boolean(selectedVideoEvent.videoSubmissionsOpen || selectedVideoEvent.isVideoUnlocked) ? 'Active' : 'Locked'}
            </span>
          </div>
        )}

        <div className="flex items-center flex-wrap gap-2 text-xs font-bold pt-2 border-t border-slate-100">
          <span
            onClick={() => {
              setSelectedVideoEvent(null);
              setSelectedVideoCategory(null);
              setSelectedVideoSubcategory(null);
            }}
            className={`cursor-pointer ${
              !selectedVideoEvent ? 'text-[#1E3A8A] font-black' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            All Online Events
          </span>
          {selectedVideoEvent && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
              <span
                onClick={() => {
                  setSelectedVideoCategory(null);
                  setSelectedVideoSubcategory(null);
                }}
                className={`cursor-pointer ${
                  !selectedVideoCategory ? 'text-[#1E3A8A] font-black' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                {selectedVideoEvent.title}
              </span>
            </>
          )}
          {selectedVideoCategory && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
              <span
                onClick={() => setSelectedVideoSubcategory(null)}
                className={`cursor-pointer ${
                  !selectedVideoSubcategory ? 'text-[#1E3A8A] font-black' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                {selectedVideoCategory.name}
              </span>
            </>
          )}
          {selectedVideoSubcategory && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
              <span className="text-[#E63946] font-black capitalize">{selectedVideoSubcategory}</span>
            </>
          )}
        </div>
      </div>

      {(() => {
        const scopeEvents = selectedVideoEvent ? [selectedVideoEvent] : onlineEvents;
        const overall = scopeEvents.reduce(
          (acc: { submitted: number; total: number }, ev: any) => {
            const st = getVideoSubmissionStats(
              allRegs,
              categories,
              String(ev._id || ev.id),
              selectedVideoCategory?._id,
              selectedVideoCategory?.name,
              selectedVideoSubcategory || ''
            );
            return { submitted: acc.submitted + st.submitted, total: acc.total + st.total };
          },
          { submitted: 0, total: 0 }
        );
        const pct = overall.total > 0 ? Math.round((overall.submitted / overall.total) * 100) : 0;
        const scopeLabel = selectedVideoSubcategory
          || selectedVideoCategory?.name
          || selectedVideoEvent?.title
          || 'All Online Tournaments';
        return (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <p className="text-[11px] font-black uppercase text-slate-400">Videos Submitted</p>
              <p className="text-2xl font-black text-emerald-700 mt-1">{overall.submitted} <span className="text-sm text-slate-400">/ {overall.total}</span></p>
              <p className="text-[11px] text-slate-400 mt-0.5 capitalize truncate">{scopeLabel}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <p className="text-[11px] font-black uppercase text-slate-400">Pending Videos</p>
              <p className="text-2xl font-black text-amber-700 mt-1">{overall.total - overall.submitted}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">of {overall.total} total entries</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
              <p className="text-[11px] font-black uppercase text-slate-400">Completion</p>
              <p className="text-2xl font-black text-[#1E3A8A] mt-1">{pct}%</p>
              <div className="h-1.5 bg-slate-100 rounded-full mt-2 overflow-hidden">
                <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
              </div>
            </div>
          </div>
        );
      })()}

      {!selectedVideoEvent && isSearching && onlineEvents.length === 0 && (
        <SearchEmpty query={searchQuery} onClear={onClearSearch} />
      )}

      {!selectedVideoEvent && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {onlineEvents.map((ev: any) => {
            const evId = String(ev._id || ev.id);
            const evRegs = allRegs.filter((r: any) => getEntityEventId(r) === evId);
            const totalAthletes = evRegs.reduce((sum: number, r: any) => sum + getAthletes(r).length, 0);
            const totalSlots = evRegs.reduce((sum: number, r: any) => {
              return (
                sum +
                getAthletes(r).reduce((aSum: number, ath: any) => {
                  const catLen = Array.isArray(ath.selectedCategories) && ath.selectedCategories.length > 0
                    ? ath.selectedCategories.length
                    : Array.isArray(ath.categories) && ath.categories.length > 0
                    ? ath.categories.length
                    : 1;
                  return aSum + catLen;
                }, 0)
              );
            }, 0);
            const isUnlocked = Boolean(ev.videoSubmissionsOpen || ev.isVideoUnlocked);
            const isToggling = togglingEventId === evId;
            const evVideoStats = getVideoSubmissionStats(allRegs, categories, evId);

            return (
              <div
                key={ev._id}
                onClick={() => setSelectedVideoEvent(ev)}
                className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs hover:border-purple-600 transition cursor-pointer space-y-4 group flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex justify-between items-start">
                    <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
                      <Video className="w-6 h-6" />
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <span className="px-3 py-1 rounded-full text-[11px] font-black bg-purple-50 text-purple-700 border border-purple-200">
                        {totalAthletes} Athletes &bull; {totalSlots} Entries
                      </span>
                      <span className={`px-3 py-1 rounded-full text-[11px] font-black border inline-flex items-center gap-1 ${evVideoStats.total > 0 && evVideoStats.submitted === evVideoStats.total ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-blue-50 text-[#1E3A8A] border-blue-200'}`}>
                        <Video className="w-3 h-3" />
                        {evVideoStats.submitted} / {evVideoStats.total} Videos
                      </span>
                      {isUnlocked ? (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                          <span>Submissions Open</span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-black uppercase bg-amber-50 text-amber-800 border border-amber-200 inline-flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5 text-amber-700" />
                          <span>Locked</span>
                        </span>
                      )}
                    </div>
                  </div>
                  <h3 className="font-black text-slate-900 text-base group-hover:text-purple-700 transition">
                    {ev.title}
                  </h3>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={isToggling}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleVideoLock(ev);
                    }}
                    className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1 transition cursor-pointer disabled:opacity-50 ${
                      isUnlocked
                        ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    {isToggling ? (
                      <span>Saving...</span>
                    ) : isUnlocked ? (
                      <>
                        <Lock className="w-3.5 h-3.5 text-amber-700" />
                        <span>Lock Submissions</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Unlock Submissions</span>
                      </>
                    )}
                  </button>

                  <div className="text-xs text-purple-700 font-bold flex items-center gap-1">
                    <span>Open Folders</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedVideoEvent && !selectedVideoCategory && (() => {
        const visibleCategories = categories
          .filter((c: any) => getEntityEventId(c) === String(selectedVideoEvent._id || selectedVideoEvent.id))
          .filter(folders.category);
        if (isSearching && visibleCategories.length === 0) {
          return <SearchEmpty query={searchQuery} onClear={onClearSearch} onWiden={showAllEvents} />;
        }
        return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {visibleCategories.map((cat: any, idx: number) => {
              const enrolledCount = getCategoryAthletesCount(
                allRegs,
                categories,
                selectedVideoEvent._id,
                cat._id,
                cat.name
              );

              const catVideoStats = getVideoSubmissionStats(
                allRegs,
                categories,
                String(selectedVideoEvent._id || selectedVideoEvent.id),
                cat._id,
                cat.name
              );

              const subList = Array.isArray(cat.subcategories)
                ? cat.subcategories
                : (cat.subcategories || '').split(',').map((s: string) => s.trim()).filter(Boolean);

              return (
                <div
                  key={cat._id || idx}
                  onClick={() => setSelectedVideoCategory(cat)}
                  className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs hover:border-amber-500 transition cursor-pointer space-y-4 group"
                >
                  <div className="flex justify-between items-start">
                    <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
                      <Folder className="w-6 h-6" />
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <span className="px-3 py-1 rounded-full text-[11px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {enrolledCount} Athletes
                      </span>
                      <span className={`px-3 py-1 rounded-full text-[11px] font-black border inline-flex items-center gap-1 ${catVideoStats.total > 0 && catVideoStats.submitted === catVideoStats.total ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-blue-50 text-[#1E3A8A] border-blue-200'}`}>
                        <Video className="w-3 h-3" />
                        {catVideoStats.submitted} / {catVideoStats.total} Videos
                      </span>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 text-base group-hover:text-amber-700 transition capitalize">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">{subList.length} Sub-Divisions</p>
                  </div>
                  <div className="text-xs text-amber-700 font-bold pt-3 border-t flex items-center justify-between">
                    <span>Open Sub-Divisions</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              );
            })}
        </div>
        );
      })()}

      {selectedVideoEvent && selectedVideoCategory && !selectedVideoSubcategory && (() => {
        const visibleDivisions = divisionNames(selectedVideoCategory).filter((name) =>
          folders.division(selectedVideoCategory, name)
        );
        if (isSearching && visibleDivisions.length === 0) {
          return <SearchEmpty query={searchQuery} onClear={onClearSearch} onWiden={showAllEvents} />;
        }
        return (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {visibleDivisions.map((subName: string, sIdx: number) => {
            const subCount = getSubcategoryAthletesCount(
              allRegs,
              categories,
              selectedVideoEvent._id,
              selectedVideoCategory._id,
              selectedVideoCategory.name,
              subName
            );
            const subVideoStats = getVideoSubmissionStats(
              allRegs,
              categories,
              String(selectedVideoEvent._id || selectedVideoEvent.id),
              selectedVideoCategory._id,
              selectedVideoCategory.name,
              subName
            );

            return (
              <div
                key={sIdx}
                onClick={() => setSelectedVideoSubcategory(subName)}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs hover:border-purple-600 transition cursor-pointer space-y-3 group"
              >
                <div className="flex justify-between items-start">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
                    <FolderOpen className="w-5 h-5" />
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-lg text-[11px] font-black font-mono ${
                      subCount > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {subCount} Players
                  </span>
                </div>
                <h4 className="font-black text-slate-900 text-sm group-hover:text-purple-700 transition truncate capitalize">
                  {subName}
                </h4>
                <span className={`px-3 py-1 rounded-full text-[11px] font-black border inline-flex items-center gap-1 ${subVideoStats.total > 0 && subVideoStats.submitted === subVideoStats.total ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-blue-50 text-[#1E3A8A] border-blue-200'}`}>
                        <Video className="w-3 h-3" />
                        {subVideoStats.submitted} / {subVideoStats.total} Videos
                      </span>
                <div className="text-[11px] text-purple-700 font-bold pt-2 border-t flex items-center justify-between">
                  <span>View Videos</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            );
          })}
        </div>
        );
      })()}

      {/* LEVEL 4: VIDEOS TABLE */}
      {selectedVideoEvent && selectedVideoCategory && selectedVideoSubcategory && (() => {
        const targetEvId = String(selectedVideoEvent._id || selectedVideoEvent.id);
        const eventCats = categories.filter((c: any) => getEntityEventId(c) === targetEvId);
        const eventRegs = allRegs.filter((r: any) => getEntityEventId(r) === targetEvId);

        const divisionList: any[] = [];
        eventRegs.forEach((reg: any) => {
          const athletes = getAthletes(reg);
          athletes.forEach((player: any, idx: number) => {
            const matchedSlots = getMatchingCategoryVideoSlots(
              player,
              reg,
              idx,
              selectedVideoCategory._id,
              selectedVideoCategory.name,
              selectedVideoSubcategory,
              eventCats.length
            );

            matchedSlots.forEach((slot) => {
              const safeUrl = slot.videoUrl
                ? getSafeExternalVideoUrl(slot.videoUrl, slot.youtubeId)
                : '';
              divisionList.push({
                ...player,
                parentReg: reg,
                athIndex: idx,
                teamName: reg.teamName || reg.teamId?.teamName || 'Team',
                matchedCategoryIndex: slot.categoryIndex,
                matchedCategoryName: slot.categoryName || selectedVideoCategory.name,
                matchedSubName: slot.subName || selectedVideoSubcategory,
                resolvedVideoUrl: safeUrl,
                matchedVideoProvider: slot.videoProvider || null,
                matchedYoutubeId: slot.youtubeId || null,
                pool: poolNumber(slot.pool),
              });
            });
          });
        });

        const activePoolFilter = effectivePoolFilter(videoPoolFilter, divisionList);
        const poolList = filterRowsByPool(divisionList, activePoolFilter);
        const filteredList = poolList.filter((a: any) =>
          folders.row(`${getRegId(a.parentReg)}_${a.athIndex}_${a.matchedCategoryIndex}`)
        );
        const slotRowFor = (athlete: any) => ({
          registrationId: getRegId(athlete.parentReg),
          athleteId: athlete._id ? String(athlete._id) : '',
          athleteIndex: athlete.athIndex,
          playerName: String(athlete.name || '').trim(),
          teamName: athlete.teamName,
          categoryId: String(selectedVideoCategory._id || ''),
          categoryName: String(selectedVideoCategory.name || ''),
          categoryIndex: athlete.matchedCategoryIndex,
          subCategory: athlete.matchedSubName || selectedVideoSubcategory,
          pool: athlete.pool,
        });
        const maxPool = divisionList.reduce((max, a) => Math.max(max, a.pool || 0), 0);

        return (
          <div className="space-y-4">
            {typeof onPoolSplit === 'function' && (
              <PoolControls
                key={`${targetEvId}_${selectedVideoCategory._id}_${selectedVideoSubcategory}`}
                rows={divisionList}
                poolFilter={activePoolFilter}
                setPoolFilter={setVideoPoolFilter}
                busy={poolBusy}
                onAutoSplit={(count) =>
                  onPoolSplit(selectedVideoEvent, selectedVideoCategory, selectedVideoSubcategory, count)
                }
                onClearPools={() => onPoolSplit(selectedVideoEvent, selectedVideoCategory, selectedVideoSubcategory, 0)}
              />
            )}

            {isSearching && filteredList.length === 0 ? (
              <SearchEmpty query={searchQuery} onClear={onClearSearch} onWiden={showAllEvents} />
            ) : (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-2xs overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs min-w-[820px]">
                <thead>
                  <tr className="border-b bg-slate-50 text-[11px] font-black text-slate-400 uppercase">
                    <th className="py-4 px-5">#</th>
                    <th className="py-4 px-5">Athlete Name</th>
                    <th className="py-4 px-5">Team Name</th>
                    <th className="py-4 px-5">Category / Division</th>
                    <th className="py-4 px-5">Pool</th>
                    <th className="py-4 px-5">Result</th>
                    <th className="py-4 px-5 text-right">Video Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-slate-700">
                  {filteredList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400 font-medium">
                        {divisionList.length === 0
                          ? `No athletes are registered in this sub-division (${selectedVideoSubcategory}).`
                          : 'No athletes in this pool view.'}
                      </td>
                    </tr>
                  ) : (
                    filteredList.map((athlete: any, idx: number) => {
                      const displayCat = athlete.matchedCategoryName || selectedVideoCategory.name;
                      const displayDiv = athlete.matchedSubName || selectedVideoSubcategory;
                      const hasVideo = Boolean(athlete.resolvedVideoUrl && athlete.resolvedVideoUrl.trim() !== '');
                      const slotRow = slotRowFor(athlete);
                      const slotResult = findSlotResult(results, { eventId: targetEvId, ...slotRow });

                      return (
                        <tr key={`${slotRow.registrationId}_${athlete.athIndex}_${athlete.matchedCategoryIndex}_${idx}`} className="hover:bg-slate-50 transition">
                          <td className="py-4 px-5 font-bold text-slate-400">{idx + 1}</td>
                          <td className="py-4 px-5 font-black text-slate-900">{athlete.name}</td>
                          <td className="py-4 px-5 font-bold text-slate-700">{athlete.teamName}</td>
                          <td className="py-4 px-5">
                            <div className="flex flex-col items-start gap-1">
                              <span className="font-bold text-slate-800 uppercase text-[11px]">
                                {displayCat}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-lg bg-blue-50 text-[#1E3A8A] border border-blue-200 font-bold text-[11px] uppercase">
                                {displayDiv}
                              </span>
                            </div>
                          </td>
                          <td className="py-4 px-5">
                            {typeof onPoolAssign === 'function' ? (
                              <select
                                value={athlete.pool ?? ''}
                                disabled={poolBusy}
                                onChange={(e) =>
                                  onPoolAssign(targetEvId, slotRow, e.target.value === '' ? null : Number(e.target.value))
                                }
                                aria-label={`Pool for ${athlete.name}`}
                                className="px-2 py-1 border border-slate-200 rounded-lg bg-white font-bold text-slate-700 text-[11px] outline-none disabled:opacity-60"
                              >
                                <option value="">Unassigned</option>
                                {Array.from({ length: Math.max(maxPool, athlete.pool || 0, 2) }, (_, i) => i + 1).map((p) => (
                                  <option key={p} value={p}>
                                    Pool {p}
                                  </option>
                                ))}
                                {maxPool > 0 && <option value={maxPool + 1}>+ New Pool {maxPool + 1}</option>}
                              </select>
                            ) : (
                              <span className="text-[11px] font-bold text-slate-500">{athlete.pool ? `Pool ${athlete.pool}` : 'Unassigned'}</span>
                            )}
                          </td>
                          <td className="py-4 px-5">
                            {slotResult ? (
                              <div className="flex flex-col items-start gap-1">
                                <ResultBadge position={slotResult.position} pendingLabel="Pending" />
                                {formatScore(slotResult.score) && (
                                  <span className="font-mono text-[11px] font-bold text-slate-500">{formatScore(slotResult.score)} pts</span>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400 italic">Not scored</span>
                            )}
                          </td>
                          <td className="py-4 px-5 text-right">
                            {hasVideo ? (
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActiveVideoPlayer({
                                      url: athlete.resolvedVideoUrl,
                                      videoProvider: athlete.matchedVideoProvider,
                                      youtubeId: athlete.matchedYoutubeId,
                                      playerName: athlete.name,
                                      teamName: athlete.teamName,
                                      categoryName: displayCat,
                                      subName: displayDiv,
                                      eventId: targetEvId,
                                      registrationId: slotRow.registrationId,
                                      athleteId: slotRow.athleteId,
                                      athleteIndex: slotRow.athleteIndex,
                                      categoryId: slotRow.categoryId,
                                      categoryIndex: slotRow.categoryIndex,
                                      pool: athlete.pool,
                                    })
                                  }
                                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                                >
                                  <Play className="w-3.5 h-3.5 fill-current" />
                                  <span>{slotResult ? 'Review & Re-score' : 'View & Score'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const safeUrl = getSafeExternalVideoUrl(athlete.resolvedVideoUrl, athlete.matchedYoutubeId);
                                    if (safeUrl) window.open(safeUrl, '_blank');
                                  }}
                                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition inline-flex items-center gap-1 cursor-pointer border border-slate-200"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  <span>New Tab</span>
                                </button>
                              </div>
                            ) : (
                              <span className="px-3 py-1.5 bg-slate-100 text-slate-400 rounded-xl text-xs font-bold border border-slate-200 inline-flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                <span>No Video Uploaded</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}