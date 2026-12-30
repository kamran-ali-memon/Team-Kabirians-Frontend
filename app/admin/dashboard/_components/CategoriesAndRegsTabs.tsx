'use client';

import { useState } from 'react';
import api from '@/lib/api';
import {
  Plus, ArrowRight, FileSpreadsheet, ArrowLeft, Layers,
  Trash2, Download, CreditCard, CheckCircle2, X, ChevronDown, ChevronUp, Eye,
  Edit, AlertTriangle, AlertCircle, Check
} from 'lucide-react';
import SearchEmpty from './SearchEmpty';
import { filterOrAll, type AdminSearch } from '../_utils/adminSearch';
import {
  getAthletes,
  getRegId,
  getEntityEventId,
  getCategoryAthletesCount,
  getSubcategoryAthletesCount,
  exportCategoryWiseCSV,
  exportSingleCategoryCSV,
  downloadReceiptImage,
  groupRegistrationsByTeam,
  isInternationalReg,
  ConsolidatedTeamGroup,
  ConsolidatedPaymentSlip,
} from '../_utils/adminHelpers';

export function CategoriesTab({
  events,
  categories,
  registrations,
  selectedCatEvent,
  setSelectedCatEvent,
  setShowCreateEventModal,
  setShowAddSingleCategoryModal,
  setInlineConfirmation,
}: any) {
  return (
    <div className="space-y-6 animate-in fade-in">
      {!selectedCatEvent && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border shadow-2xs">
            <div>
              <h2 className="text-xl font-black text-slate-900">Categories &amp; Sub-Divisions Hub</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Select an event to view categories, weight divisions, and live registered athlete counts.
              </p>
            </div>
            <button
              onClick={() => setShowCreateEventModal(true)}
              className="px-4 py-2.5 bg-[#E63946] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Event with Categories
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {events.map((ev: any) => {
              const matchedCats = categories.filter((c: any) => {
                const cEvId = c.eventId?._id ? c.eventId._id.toString() : c.eventId?.toString();
                return cEvId === ev._id.toString();
              });
              const eventRegs = registrations.filter((r: any) => {
                const eId = r.eventId?._id ? r.eventId._id.toString() : r.eventId?.toString();
                return eId === ev._id.toString();
              });
              const totalAthletesInEvent = eventRegs.reduce(
                (sum: number, r: any) => sum + getAthletes(r).length,
                0
              );

              return (
                <div
                  key={ev._id}
                  className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs hover:border-[#1E3A8A] hover:shadow-md transition space-y-4 group"
                >
                  <div className="flex justify-between items-start">
                    <span className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1E3A8A]">
                      {ev.eventType}
                    </span>
                    <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                      {totalAthletesInEvent} Athletes
                    </span>
                  </div>

                  <div onClick={() => setSelectedCatEvent(ev)} className="cursor-pointer">
                    <h3 className="font-black text-slate-900 text-base group-hover:text-[#1E3A8A] transition">
                      {ev.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">{matchedCats.length} Categories Configured</p>
                  </div>

                  <div className="pt-3 border-t flex items-center justify-between gap-2">
                    <button
                      onClick={() => setSelectedCatEvent(ev)}
                      className="text-xs text-blue-600 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>Open Categories</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        exportCategoryWiseCSV(ev, eventRegs);
                      }}
                      title="Download Category Excel Roster"
                      className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold transition inline-flex items-center gap-1 cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Excel</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {selectedCatEvent && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border shadow-2xs">
            <div>
              <button
                onClick={() => setSelectedCatEvent(null)}
                className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 mb-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to All Events
              </button>
              <h2 className="text-xl font-black text-slate-900">
                {selectedCatEvent.title} &mdash; Categories &amp; Divisions
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => {
                  const evRegs = registrations.filter((r: any) => {
                    const eId = r.eventId?._id ? r.eventId._id.toString() : r.eventId?.toString();
                    return eId === selectedCatEvent._id.toString();
                  });
                  exportCategoryWiseCSV(selectedCatEvent, evRegs);
                }}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Export All Categories (Excel)</span>
              </button>

              <button
                onClick={() => setShowAddSingleCategoryModal(true)}
                className="px-4 py-2.5 bg-[#1E3A8A] hover:bg-blue-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition cursor-pointer"
              >
                <Plus className="w-4 h-4" /> + Add Category
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {categories
              .filter((c: any) => {
                const cEvId = c.eventId?._id ? c.eventId._id.toString() : c.eventId?.toString();
                return cEvId === selectedCatEvent._id.toString();
              })
              .map((cat: any, idx: number) => {
                const registeredCount = getCategoryAthletesCount(
                  registrations,
                  categories,
                  selectedCatEvent._id,
                  cat._id,
                  cat.name
                );
                const subList = Array.isArray(cat.subcategories)
                  ? cat.subcategories
                  : (cat.subcategories || '')
                      .split(',')
                      .map((s: string) => s.trim())
                      .filter(Boolean);

                return (
                  <div
                    key={cat._id || idx}
                    className="bg-white rounded-3xl p-6 border border-slate-200 shadow-2xs space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1E3A8A] flex items-center justify-center font-bold">
                          <Layers className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-base font-black text-slate-900">{cat.name}</h3>
                          <span className="text-[11px] font-bold uppercase text-slate-400">
                            Division #{idx + 1}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <div className="bg-emerald-50 border border-emerald-200 px-3.5 py-1.5 rounded-xl text-right">
                          <span className="text-[11px] font-bold uppercase text-emerald-700 block">
                            Enrolled Athletes
                          </span>
                          <span className="text-sm font-black text-emerald-800">
                            {registeredCount} Registered
                          </span>
                        </div>

                        <div className="bg-slate-50 border px-3.5 py-1.5 rounded-xl text-right font-mono text-xs">
                          <span className="text-[11px] font-bold uppercase text-slate-400 block font-sans">
                            Base Fee
                          </span>
                          <span className="font-bold text-slate-800">
                            PKR {Number(cat.fee ?? cat.baseFee ?? 0).toLocaleString()}
                          </span>
                        </div>

                        <button
                          onClick={() =>
                            exportSingleCategoryCSV(registrations, categories, selectedCatEvent, cat)
                          }
                          className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                          <span>Export Sheet</span>
                        </button>

                        <button
                          onClick={() =>
                            setInlineConfirmation({
                              actionType: 'delete_category',
                              id: cat._id,
                              title: cat.name,
                            })
                          }
                          className="p-2 text-slate-400 hover:text-red-600 rounded-xl hover:bg-red-50 transition cursor-pointer"
                          title="Delete Category"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-black uppercase text-slate-500 mb-2.5">
                        Sub-Divisions Breakdown:
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                        {subList.map((subItem: any, sIdx: number) => {
                          const subTitle =
                            typeof subItem === 'string'
                              ? subItem
                              : subItem.name || subItem.title || 'Division';
                          const subCount = getSubcategoryAthletesCount(
                            registrations,
                            categories,
                            selectedCatEvent._id,
                            cat._id,
                            cat.name,
                            subTitle
                          );

                          return (
                            <div
                              key={sIdx}
                              className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex justify-between items-center text-xs"
                            >
                              <span className="font-bold text-slate-800 truncate mr-2">{subTitle}</span>
                              <span
                                className={`px-2.5 py-1 rounded-xl text-[11px] font-black font-mono ${
                                  subCount > 0
                                    ? 'bg-blue-100 text-[#1E3A8A]'
                                    : 'bg-slate-200/70 text-slate-500'
                                }`}
                              >
                                {subCount} Registered
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
}

const isHexObjectId = (val: any): boolean =>
  typeof val === 'string' && /^[0-9a-fA-F]{24}$/.test(val.trim());

interface AthleteCategoryDetail {
  categoryName: string;
  subCategory?: string;
  fee?: number;
}

const getAthleteDetailedCategories = (
  athlete: any,
  categoriesList: any[] = []
): AthleteCategoryDetail[] => {
  const rawList = Array.isArray(athlete.selectedCategories) && athlete.selectedCategories.length > 0
    ? athlete.selectedCategories
    : Array.isArray(athlete.categories) && athlete.categories.length > 0
    ? athlete.categories
    : [];

  const list: AthleteCategoryDetail[] = [];

  if (rawList.length > 0) {
    rawList.forEach((item: any) => {
      let mainName = '';
      let subName = '';
      let fee: number | undefined = undefined;

      if (typeof item === 'object' && item !== null) {
        fee = Number(item.fee) > 0 ? Number(item.fee) : undefined;
        const candidateName = item.categoryName || item.name || item.title || '';
        if (candidateName && !isHexObjectId(candidateName)) {
          mainName = candidateName.trim();
        } else {
          const cid = String(item.categoryId || item._id || item.id || '').trim();
          if (cid) {
            const match = categoriesList.find((c: any) => String(c._id || c.id || '') === cid);
            if (match?.name) mainName = match.name;
          }
        }

        const candidateSub = item.subCategory || item.selectedSubcategory || item.division || item.subDivision || '';
        if (candidateSub && !isHexObjectId(candidateSub) && candidateSub.toLowerCase() !== 'white') {
          subName = candidateSub.trim();
        }
      } else if (typeof item === 'string' && item.trim()) {
        const strId = item.trim();
        const match = categoriesList.find((c: any) => String(c._id || c.id || '') === strId);
        if (match?.name) {
          mainName = match.name;
        } else if (!isHexObjectId(strId)) {
          mainName = strId;
        }
      }

      if (!mainName && athlete.categoryName && !isHexObjectId(athlete.categoryName)) {
        mainName = athlete.categoryName.trim();
      }

      if (!subName) {
        const fallbackSub = athlete.subCategory || athlete.selectedSubcategory || athlete.division || athlete.belt || '';
        if (fallbackSub && !isHexObjectId(fallbackSub) && fallbackSub.toLowerCase() !== 'white') {
          subName = fallbackSub.trim();
        }
      }

      if (mainName) {
        // Prevent duplicate (categoryName + subCategory) entries
        const alreadyInList = list.some(
          (x) => x.categoryName.toLowerCase() === mainName.toLowerCase() && (x.subCategory || '') === (subName || '')
        );
        if (!alreadyInList) {
          list.push({
            categoryName: mainName,
            subCategory: subName || undefined,
            fee,
          });
        }
      }
    });
  }

  // Fallback if rawList had no entries
  if (list.length === 0) {
    let mainName = athlete.categoryName;
    if (mainName && isHexObjectId(mainName)) {
      const match = categoriesList.find((c: any) => String(c._id || c.id || '') === mainName.trim());
      mainName = match?.name || '';
    }
    const sub = athlete.subCategory || athlete.division || athlete.belt || 'Standard Open';
    list.push({
      categoryName: mainName || 'Standard Category',
      subCategory: sub && !isHexObjectId(sub) ? sub : undefined,
    });
  }

  return list;
};

/**
 * Athletes of the open team that match the search; all of them when the query is the team itself.
 * Each keeps its position in the unsearched list, which the edit and delete actions use.
 */
const findAthletes = (reg: any, batch: number | 'all', search: AdminSearch): Array<{ p: any; idx: number }> =>
  filterOrAll(
    getAthletes(reg)
      .filter((p: any) => batch === 'all' || p._batchNumber === batch)
      .map((p: any, idx: number) => ({ p, idx })),
    ({ p }) => search.athlete(p),
    (reg.batches || [reg]).some(search.team)
  );

export function RegistrationsTab({
  events,
  registrations,
  categories,
  selectedRegEvent,
  setSelectedRegEvent,
  inspectReg,
  setInspectReg,
  detailActiveTab,
  setDetailActiveTab,
  handleVerifyPayment,
  showNotice,
  fetchAdminData,
  setRegistrations,
  search,
  onClearSearch,
}: any) {
  const [expandedBatchIdx, setExpandedBatchIdx] = useState<number | null>(null);
  const [batchFilter, setBatchFilter] = useState<number | 'all'>('all');

  // Team Edit States
  const [editingTeam, setEditingTeam] = useState<any | null>(null);
  const [teamForm, setTeamForm] = useState({
    teamName: '',
    coachName: '',
    phone: '',
    email: '',
  });

  interface EditableAthleteCategory {
    categoryId: string;
    categoryName: string;
    subCategory: string;
    fee: number;
    lateFee: number;
  }

  const MAX_ATHLETE_CATEGORIES = 3;

  // Athlete Edit & Remove States
  const [editingAthlete, setEditingAthlete] = useState<{
    athlete: any;
    index: number;
    localIndexInBatch: number;
    batchId: string;
  } | null>(null);

  const [athleteForm, setAthleteForm] = useState<{
    name: string;
    age: string;
    gender: string;
    cnic: string;
    selectedCategories: EditableAthleteCategory[];
  }>({
    name: '',
    age: '',
    gender: 'Male',
    cnic: '',
    selectedCategories: [],
  });

  // Resolve available categories for the currently inspected event
  const getInspectEventCategories = () => {
    const evId =
      getEntityEventId(selectedRegEvent) ||
      getEntityEventId(inspectReg) ||
      (Array.isArray(inspectReg?.batches) && inspectReg.batches[0]
        ? getEntityEventId(inspectReg.batches[0])
        : '');

    const fromAllCats = (Array.isArray(categories) ? categories : []).filter(
      (c: any) => !evId || getEntityEventId(c) === evId
    );
    if (fromAllCats.length > 0) return fromAllCats;

    const matchedEv =
      selectedRegEvent ||
      (Array.isArray(events)
        ? events.find((ev: any) => String(ev._id || ev.id || '') === evId)
        : null);
    if (Array.isArray(matchedEv?.categories) && matchedEv.categories.length > 0) {
      return matchedEv.categories.filter((c: any) => typeof c === 'object' && c !== null && c.name);
    }
    return Array.isArray(categories) ? categories : [];
  };

  const getEventCategoryFee = (cat: any, isUSD: boolean): number => {
    if (!cat || typeof cat !== 'object') return 0;
    if (isUSD) {
      const valUSD = cat.baseFeeUSD ?? cat.feeUSD ?? cat.priceUSD;
      return valUSD !== undefined && valUSD !== null && Number(valUSD) > 0 ? Number(valUSD) : 20;
    }
    const valPKR = cat.fee ?? cat.baseFee ?? cat.entryFee ?? cat.price ?? 0;
    return Number(valPKR) || 0;
  };

  const getEventCategorySubs = (cat: any): string[] => {
    if (!cat || typeof cat !== 'object') return [];
    const raw = cat.subcategories ?? cat.subCategories ?? cat.subDivisions ?? cat.divisions ?? [];
    if (Array.isArray(raw)) {
      return raw
        .map((s: any) => (typeof s === 'string' ? s.trim() : String(s?.name || s?.title || '').trim()))
        .filter(Boolean);
    }
    if (typeof raw === 'string') {
      return raw.split(',').map((s) => s.trim()).filter(Boolean);
    }
    return [];
  };

  const [deletingAthlete, setDeletingAthlete] = useState<{
    athlete: any;
    index: number;
    batchId: string;
  } | null>(null);

  const [actionLoading, setActionLoading] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const handleOpenEditTeam = (team: any) => {
    setEditingTeam(team);
    setTeamForm({
      teamName: team.teamName || team.teamId?.teamName || '',
      coachName: team.coachName || team.teamHead?.name || team.teamId?.teamHeadName || '',
      phone: team.coachPhone || team.phone || team.teamHead?.phone || team.teamId?.contactPhone || '',
      email: team.coachEmail || team.email || team.teamHead?.email || team.teamId?.email || '',
    });
  };

  const handleSaveTeamEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeam) return;
    try {
      setActionLoading(true);
      const batchIds = Array.isArray(editingTeam.batches) && editingTeam.batches.length > 0
        ? editingTeam.batches.map((b: any) => getRegId(b)).filter(Boolean)
        : [getRegId(editingTeam)].filter(Boolean);

      const payload = {
        teamName: teamForm.teamName.trim(),
        coachName: teamForm.coachName.trim(),
        coachPhone: teamForm.phone.trim(),
        phone: teamForm.phone.trim(),
        coachEmail: teamForm.email.trim(),
        email: teamForm.email.trim(),
      };

      for (const bId of batchIds) {
        try {
          await api.put(`/admin/registrations/${bId}`, payload);
        } catch (_) {
          try {
            await api.put(`/admin/registrations/${bId}/status`, payload);
          } catch (e2) {
            await api.put(`/portal/registrations/${bId}`, payload);
          }
        }
      }

      setInspectReg((prev: any) => {
        if (!prev) return prev;
        return {
          ...prev,
          teamName: payload.teamName,
          coachName: payload.coachName,
          coachPhone: payload.phone,
          phone: payload.phone,
          coachEmail: payload.email,
          email: payload.email,
          teamHead: {
            ...prev.teamHead,
            name: payload.coachName,
            phone: payload.phone,
            email: payload.email,
          },
          batches: Array.isArray(prev.batches)
            ? prev.batches.map((b: any) => ({
                ...b,
                teamName: payload.teamName,
                coachName: payload.coachName,
                coachPhone: payload.phone,
                phone: payload.phone,
                coachEmail: payload.email,
                email: payload.email,
              }))
            : prev.batches,
        };
      });

      if (typeof setRegistrations === 'function') {
        setRegistrations((prev: any[]) =>
          prev.map((r: any) => {
            if (batchIds.includes(getRegId(r))) {
              return {
                ...r,
                ...payload,
              };
            }
            return r;
          })
        );
      }

      if (typeof fetchAdminData === 'function') {
        fetchAdminData();
      }

      setEditingTeam(null);
      if (typeof showNotice === 'function') {
        showNotice('Team details updated successfully!', 'success', 'Team Updated');
      } else {
        setActionSuccess('Team details updated successfully!');
        setTimeout(() => setActionSuccess(null), 3000);
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to update team.';
      if (typeof showNotice === 'function') {
        showNotice(msg, 'error', 'Error');
      } else {
        alert(msg);
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenEditAthlete = (athlete: any, index: number, batchId: string) => {
    let localIndexInBatch = index;
    if (inspectReg && Array.isArray(inspectReg.batches)) {
      const targetBatch = inspectReg.batches.find((b: any) => getRegId(b) === batchId);
      if (targetBatch) {
        const batchAths = getAthletes(targetBatch);
        const bIdx = batchAths.findIndex(
          (a: any) =>
            (a._id && athlete._id && String(a._id) === String(athlete._id)) ||
            ((a.name || '').trim().toLowerCase() === (athlete.name || '').trim().toLowerCase() &&
              (a.cnic || a.cnicOrBForm || '').trim() === (athlete.cnic || athlete.cnicOrBForm || '').trim())
        );
        if (bIdx !== -1) localIndexInBatch = bIdx;
      }
    }

    const eventCats = getInspectEventCategories();
    const isUSD = isInternationalReg(inspectReg);
    const findMatch = (idVal: any, nameVal: any) => {
      const idStr = idVal ? String(idVal).trim() : '';
      const nameLower = nameVal ? String(nameVal).trim().toLowerCase() : '';
      if (idStr) {
        const byId = eventCats.find((ec: any) => String(ec._id || ec.id || '') === idStr);
        if (byId) return byId;
      }
      if (nameLower) {
        const byName = eventCats.find(
          (ec: any) => String(ec.name || ec.title || '').trim().toLowerCase() === nameLower
        );
        if (byName) return byName;
      }
      return null;
    };

    const rawCats =
      Array.isArray(athlete.selectedCategories) && athlete.selectedCategories.length > 0
        ? athlete.selectedCategories
        : Array.isArray(athlete.categories) && athlete.categories.length > 0
        ? athlete.categories
        : [];

    const parsedCategories: EditableAthleteCategory[] = [];

    if (rawCats.length > 0) {
      rawCats.forEach((item: any, catIdx: number) => {
        if (typeof item === 'object' && item !== null) {
          const cid = String(item.categoryId || item._id || item.id || '').trim();
          const candidateName = String(item.categoryName || item.name || item.title || '').trim();
          const matched = findMatch(cid, isHexObjectId(candidateName) ? '' : candidateName);
          const resolvedName = matched
            ? String(matched.name || matched.title || candidateName)
            : !isHexObjectId(candidateName) && candidateName
            ? candidateName
            : catIdx === 0 && athlete.categoryName && !isHexObjectId(athlete.categoryName)
            ? String(athlete.categoryName)
            : cid
            ? `Category (${cid.slice(-6)})`
            : 'Unknown Category';
          const resolvedSub =
            String(
              item.subCategory ||
                item.selectedSubcategory ||
                item.division ||
                item.subDivision ||
                athlete.subCategory ||
                athlete.division ||
                'Standard Open'
            ).trim() || 'Standard Open';
          const resolvedFee =
            item.fee !== undefined && item.fee !== null && !isNaN(Number(item.fee)) && Number(item.fee) > 0
              ? Number(item.fee)
              : matched
              ? getEventCategoryFee(matched, isUSD)
              : 0;
          const resolvedLateFee =
            item.lateFee !== undefined && item.lateFee !== null && !isNaN(Number(item.lateFee))
              ? Number(item.lateFee)
              : Number(matched?.lateFee ?? 0);

          parsedCategories.push({
            categoryId: String(matched?._id || matched?.id || cid || ''),
            categoryName: resolvedName,
            subCategory: resolvedSub,
            fee: resolvedFee,
            lateFee: resolvedLateFee,
          });
        } else if (typeof item === 'string' && item.trim()) {
          const strVal = item.trim();
          const matched = findMatch(strVal, isHexObjectId(strVal) ? '' : strVal);
          const resolvedSubs = matched ? getEventCategorySubs(matched) : [];
          const fallbackName =
            catIdx === 0 && athlete.categoryName && !isHexObjectId(athlete.categoryName)
              ? String(athlete.categoryName)
              : `Category (${strVal.slice(-6)})`;
          parsedCategories.push({
            categoryId: String(matched?._id || matched?.id || (isHexObjectId(strVal) ? strVal : '')),
            categoryName: matched ? String(matched.name || matched.title) : (isHexObjectId(strVal) ? fallbackName : strVal),
            subCategory: String(athlete.subCategory || athlete.division || resolvedSubs[0] || 'Standard Open').trim(),
            fee: matched ? getEventCategoryFee(matched, isUSD) : 0,
            lateFee: Number(matched?.lateFee ?? 0),
          });
        }
      });
    }

    if (parsedCategories.length === 0) {
      const matched = findMatch(athlete.categoryId, athlete.categoryName);
      const subs = matched ? getEventCategorySubs(matched) : [];
      parsedCategories.push({
        categoryId: String(matched?._id || matched?.id || athlete.categoryId || ''),
        categoryName: matched ? String(matched.name || matched.title) : String(athlete.categoryName || eventCats[0]?.name || 'Standard Category'),
        subCategory: String(athlete.subCategory || athlete.division || athlete.belt || subs[0] || 'Standard Open').trim(),
        fee: matched ? getEventCategoryFee(matched, isUSD) : 0,
        lateFee: Number(matched?.lateFee ?? 0),
      });
    }

    setEditingAthlete({ athlete, index, localIndexInBatch, batchId });
    setAthleteForm({
      name: athlete.name || '',
      age: athlete.age ? String(athlete.age) : '',
      gender: athlete.gender || 'Male',
      cnic: athlete.cnic || athlete.cnicOrBForm || athlete.bForm || '',
      selectedCategories: parsedCategories,
    });
  };

  const handleEditModalCategoryChange = (slotIdx: number, selectedKey: string) => {
    const eventCats = getInspectEventCategories();
    const isUSD = isInternationalReg(inspectReg);
    const matched = eventCats.find(
      (c: any) => String(c._id || c.id || c.name) === selectedKey
    );
    if (!matched) return;

    const subs = getEventCategorySubs(matched);
    const newFee = getEventCategoryFee(matched, isUSD);
    const newLateFee = Number(isUSD ? (matched.lateFeeUSD ?? 5) : (matched.lateFee ?? 0));

    setAthleteForm((prev) => ({
      ...prev,
      selectedCategories: prev.selectedCategories.map((slot, i) => {
        if (i !== slotIdx) return slot;
        const keepSub = subs.length === 0 || subs.includes(slot.subCategory);
        return {
          categoryId: String(matched._id || matched.id || ''),
          categoryName: String(matched.name || matched.title || 'Category'),
          subCategory: keepSub ? slot.subCategory : (subs[0] || 'Standard Open'),
          fee: newFee,
          lateFee: newLateFee,
        };
      }),
    }));
  };

  const handleEditModalSubChange = (slotIdx: number, newSub: string) => {
    setAthleteForm((prev) => ({
      ...prev,
      selectedCategories: prev.selectedCategories.map((slot, i) =>
        i === slotIdx ? { ...slot, subCategory: newSub } : slot
      ),
    }));
  };

  const handleAddCategorySlotInModal = () => {
    const eventCats = getInspectEventCategories();
    if (athleteForm.selectedCategories.length >= MAX_ATHLETE_CATEGORIES) return;
    const isUSD = isInternationalReg(inspectReg);
    const unusedCat =
      eventCats.find(
        (ec: any) =>
          !athleteForm.selectedCategories.some(
            (sc) =>
              (sc.categoryId && String(ec._id || ec.id || '') === sc.categoryId) ||
              sc.categoryName.toLowerCase() === String(ec.name || '').toLowerCase()
          )
      ) || eventCats[0];

    if (!unusedCat) {
      setAthleteForm((prev) => ({
        ...prev,
        selectedCategories: [
          ...prev.selectedCategories,
          { categoryId: '', categoryName: 'Category', subCategory: 'Standard Open', fee: 0, lateFee: 0 },
        ],
      }));
      return;
    }

    const subs = getEventCategorySubs(unusedCat);
    setAthleteForm((prev) => ({
      ...prev,
      selectedCategories: [
        ...prev.selectedCategories,
        {
          categoryId: String(unusedCat._id || unusedCat.id || ''),
          categoryName: String(unusedCat.name || unusedCat.title || 'Category'),
          subCategory: subs[0] || 'Standard Open',
          fee: getEventCategoryFee(unusedCat, isUSD),
          lateFee: Number(isUSD ? (unusedCat.lateFeeUSD ?? 5) : (unusedCat.lateFee ?? 0)),
        },
      ],
    }));
  };

  const handleRemoveCategorySlotInModal = (slotIdx: number) => {
    if (athleteForm.selectedCategories.length <= 1) return;
    setAthleteForm((prev) => ({
      ...prev,
      selectedCategories: prev.selectedCategories.filter((_, i) => i !== slotIdx),
    }));
  };

  const handleSaveAthleteEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAthlete) return;
    if (!athleteForm.selectedCategories || athleteForm.selectedCategories.length === 0) {
      alert('Please keep at least one category for this athlete.');
      return;
    }

    try {
      setActionLoading(true);
      const { athlete, index, localIndexInBatch, batchId } = editingAthlete;
      const athleteId = athlete._id || localIndexInBatch;
      const isUSD = isInternationalReg(inspectReg);

      const formattedCategories = athleteForm.selectedCategories.map((c) => ({
        categoryId: c.categoryId || undefined,
        _id: c.categoryId || undefined,
        id: c.categoryId || undefined,
        categoryName: c.categoryName.trim(),
        name: c.categoryName.trim(),
        subCategory: (c.subCategory || 'Standard Open').trim(),
        selectedSubcategory: (c.subCategory || 'Standard Open').trim(),
        division: (c.subCategory || 'Standard Open').trim(),
        fee: Number(c.fee) || 0,
        lateFee: Number(c.lateFee) || 0,
        currency: isUSD ? 'USD' : 'PKR',
      }));

      const primaryCat = formattedCategories[0];

      const body = {
        name: athleteForm.name.trim(),
        age: Number(athleteForm.age) || 0,
        gender: athleteForm.gender,
        cnic: athleteForm.cnic.trim(),
        cnicOrBForm: athleteForm.cnic.trim(),
        categoryId: primaryCat?.categoryId || null,
        categoryName: primaryCat?.categoryName || '',
        subCategory: primaryCat?.subCategory || 'Standard Open',
        division: primaryCat?.subCategory || 'Standard Open',
        belt: primaryCat?.subCategory || 'Standard Open',
        selectedCategories: formattedCategories,
        categories: formattedCategories,
        athleteIndex: localIndexInBatch,
        originalName: athlete.name,
        originalCnic: athlete.cnic || athlete.cnicOrBForm,
      };

      let updatedRegFromServer: any = null;
      try {
        const putRes = await api.put(`/admin/registrations/${batchId}/athletes/${athleteId}`, body);
        updatedRegFromServer = putRes.data?.data || null;
      } catch (e1: any) {
        if (e1?.response?.status === 400) {
          throw e1;
        }
        try {
          const putRes2 = await api.put(`/portal/registrations/${batchId}/athletes/${athleteId}`, body);
          updatedRegFromServer = putRes2.data?.data || null;
        } catch (e2: any) {
          if (e2?.response?.status === 400) {
            throw e2;
          }
          // Fallback: update via status mutation if athlete endpoint had an issue
          const statusRes = await api.put(`/admin/registrations/${batchId}/status`, {
            athletes: (inspectReg.batches?.find((b: any) => getRegId(b) === batchId)?.athletes || []).map((ath: any, i: number) => {
              if ((ath._id && athlete._id && String(ath._id) === String(athlete._id)) || i === localIndexInBatch) {
                return { ...ath, ...body };
              }
              return ath;
            }),
          });
          updatedRegFromServer = statusRes.data?.data || null;
        }
      }

      setInspectReg((prev: any) => {
        if (!prev) return prev;
        const updateList = (list: any[]) =>
          list.map((ath, i) => {
            if ((ath._id && athlete._id && String(ath._id) === String(athlete._id)) || i === index) {
              return {
                ...ath,
                ...body,
                selectedCategories: formattedCategories,
                categories: formattedCategories,
              };
            }
            return ath;
          });

        const updatedBatches = Array.isArray(prev.batches)
          ? prev.batches.map((b: any) => {
              if (getRegId(b) !== batchId) return b;
              if (updatedRegFromServer) {
                return { ...b, ...updatedRegFromServer };
              }
              return { ...b, athletes: updateList(b.athletes || []) };
            })
          : prev.batches;

        const nextTotalDue = updatedBatches
          ? updatedBatches.reduce((sum: number, b: any) => sum + (Number(b.totalAmountDue) || 0), 0)
          : (updatedRegFromServer ? Number(updatedRegFromServer.totalAmountDue) : prev.totalAmountDue);

        const nextRemaining = updatedBatches
          ? updatedBatches.reduce((sum: number, b: any) => sum + (Number(b.remainingBalance) || 0), 0)
          : (updatedRegFromServer ? Number(updatedRegFromServer.remainingBalance) : prev.remainingBalance);

        return {
          ...prev,
          athletes: updateList(prev.athletes || []),
          batches: updatedBatches,
          ...(nextTotalDue !== undefined ? { totalAmountDue: nextTotalDue } : {}),
          ...(nextRemaining !== undefined ? { remainingBalance: nextRemaining } : {}),
        };
      });

      if (typeof setRegistrations === 'function') {
        setRegistrations((prevList: any[]) =>
          prevList.map((r: any) => {
            if (getRegId(r) === batchId) {
              if (updatedRegFromServer) {
                return { ...r, ...updatedRegFromServer };
              }
              const updatedAths = (r.athletes || []).map((ath: any, i: number) => {
                if ((ath._id && athlete._id && String(ath._id) === String(athlete._id)) || i === localIndexInBatch) {
                  return { ...ath, ...body };
                }
                return ath;
              });
              return { ...r, athletes: updatedAths };
            }
            return r;
          })
        );
      }

      if (typeof fetchAdminData === 'function') {
        fetchAdminData();
      }

      setEditingAthlete(null);
      if (typeof showNotice === 'function') {
        showNotice('Athlete details and categories updated successfully!', 'success', 'Athlete Updated');
      } else {
        setActionSuccess('Athlete details and categories updated successfully!');
        setTimeout(() => setActionSuccess(null), 2800);
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to update athlete.';
      if (typeof showNotice === 'function') {
        showNotice(msg, 'error', 'Error');
      } else {
        alert(msg);
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmDeleteAthlete = async () => {
    if (!deletingAthlete) return;
    try {
      setActionLoading(true);
      const { athlete, index, batchId } = deletingAthlete;
      const athleteId = athlete._id || index;

      try {
        await api.delete(`/admin/registrations/${batchId}/athletes/${athleteId}`);
      } catch (e1) {
        await api.delete(`/portal/registrations/${batchId}/athletes/${athleteId}`);
      }

      setInspectReg((prev: any) => {
        if (!prev) return prev;
        const filterList = (list: any[]) =>
          list.filter((ath, i) => {
            if (ath._id && athlete._id) return ath._id !== athlete._id;
            return i !== index;
          });

        const newAthletes = filterList(prev.athletes || []);
        const newBatches = Array.isArray(prev.batches)
          ? prev.batches.map((b: any) =>
              getRegId(b) === batchId
                ? {
                    ...b,
                    athletes: filterList(b.athletes || []),
                    totalAthletes: Math.max(0, (b.totalAthletes || 1) - 1),
                    athletesCount: Math.max(0, (b.athletesCount || 1) - 1),
                  }
                : b
            )
          : prev.batches;

        return {
          ...prev,
          athletes: newAthletes,
          totalAthletes: Math.max(0, (prev.totalAthletes || 1) - 1),
          athletesCount: Math.max(0, (prev.athletesCount || 1) - 1),
          batches: newBatches,
        };
      });

      if (typeof setRegistrations === 'function') {
        setRegistrations((prevList: any[]) =>
          prevList.map((r: any) => {
            if (getRegId(r) === batchId) {
              const updatedAths = (r.athletes || []).filter((ath: any, i: number) => {
                if (ath._id && athlete._id) return String(ath._id) !== String(athlete._id);
                return i !== index;
              });
              return {
                ...r,
                athletes: updatedAths,
                totalAthletes: Math.max(0, updatedAths.length),
                athletesCount: Math.max(0, updatedAths.length),
              };
            }
            return r;
          })
        );
      }

      if (typeof fetchAdminData === 'function') {
        fetchAdminData();
      }

      setDeletingAthlete(null);
      if (typeof showNotice === 'function') {
        showNotice('Athlete removed from registration.', 'reject', 'Athlete Removed');
      } else {
        setActionSuccess('Athlete removed from registration.');
        setTimeout(() => setActionSuccess(null), 2800);
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to remove athlete.';
      if (typeof showNotice === 'function') {
        showNotice(msg, 'error', 'Error');
      } else {
        alert(msg);
      }
    } finally {
      setActionLoading(false);
    }
  };

  const targetEvId = selectedRegEvent ? String(selectedRegEvent._id || selectedRegEvent.id) : '';
  const evRegs = selectedRegEvent
    ? registrations.filter((r: any) => getEntityEventId(r) === targetEvId)
    : [];
  // Grouped first, so a team found through one athlete still opens with all of its batches.
  const consolidatedTeams: ConsolidatedTeamGroup[] = selectedRegEvent
    ? filterOrAll(
        groupRegistrationsByTeam(evRegs),
        (team) => team.batches.some(search.registration),
        search.event(selectedRegEvent)
      )
    : [];

  return (
    <div className="space-y-6 animate-in fade-in">
      {!selectedRegEvent && (
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-2xl border shadow-2xs">
            <h2 className="text-xl font-black text-slate-900">Team Registrations Hub</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select an event below to view registered teams and export rosters.
            </p>
          </div>

          {search.active && events.length === 0 && <SearchEmpty query={search.query} onClear={onClearSearch} />}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {events.map((ev: any) => {
              const evId = String(ev._id || ev.id);
              const eventRegs = registrations.filter(
                (r: any) => getEntityEventId(r) === evId
              );
              const consolidated = groupRegistrationsByTeam(eventRegs);
              return (
                <div
                  key={ev._id}
                  onClick={() => setSelectedRegEvent(ev)}
                  className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs hover:border-[#1E3A8A] transition cursor-pointer space-y-3"
                >
                  <div className="flex justify-between items-start">
                    <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">
                      {ev.eventType}
                    </span>
                    <span className="text-xs font-bold text-slate-500">
                      {consolidated.length} {consolidated.length === 1 ? 'Team' : 'Teams'}
                      {eventRegs.length > consolidated.length && (
                        <span className="text-[11px] text-purple-600 ml-1 font-semibold">
                          ({eventRegs.length} Batches)
                        </span>
                      )}
                    </span>
                  </div>
                  <h3 className="font-black text-slate-900 text-base">{ev.title}</h3>
                  <div className="text-xs text-blue-600 font-bold pt-2 border-t flex items-center justify-between">
                    <span>Open Registered Teams</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {selectedRegEvent && !inspectReg && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 sm:p-6 rounded-2xl border shadow-2xs">
            <div>
              <button
                onClick={() => setSelectedRegEvent(null)}
                className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 mb-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to All Events
              </button>
              <h2 className="text-xl font-black text-slate-900">
                {selectedRegEvent.title} &mdash; Registered Teams
              </h2>
            </div>

            <button
              onClick={() => {
                exportCategoryWiseCSV(selectedRegEvent, evRegs);
              }}
              className="w-full sm:w-auto px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Category-Wise Excel</span>
            </button>
          </div>

          {search.active && consolidatedTeams.length === 0 ? (
            <SearchEmpty query={search.query} onClear={onClearSearch} onWiden={() => setSelectedRegEvent(null)} />
          ) : (
          <div className="bg-white rounded-2xl border shadow-2xs overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[650px]">
              <thead>
                <tr className="border-b bg-slate-50 text-[11px] font-black text-slate-400 uppercase">
                  <th className="py-3.5 px-5">#</th>
                  <th className="py-3.5 px-5">TEAM NAME</th>
                  <th className="py-3.5 px-5">HEAD / COACH</th>
                  <th className="py-3.5 px-5">ATHLETES</th>
                  <th className="py-3.5 px-5">PAYMENT</th>
                  <th className="py-3.5 px-5">STATUS</th>
                  <th className="py-3.5 px-5 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y text-slate-700">
                {consolidatedTeams.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400 font-semibold">
                      No teams have registered for this event yet.
                    </td>
                  </tr>
                ) : (
                  consolidatedTeams.map((team: ConsolidatedTeamGroup, idx: number) => {
                    const batchCount = team.batches.length;
                    return (
                      <tr key={team.id || idx} className="hover:bg-slate-50 transition">
                        <td className="py-3 px-5 font-bold text-slate-400">{idx + 1}</td>
                        <td className="py-3 px-5 font-black text-slate-900">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span>{team.teamName}</span>
                            {batchCount > 1 && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-purple-50 text-purple-700 border border-purple-200">
                                {batchCount} Batches
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-5 font-medium text-slate-700">{team.coachName}</td>
                        <td className="py-3 px-5 font-bold text-slate-900">
                          <div>{team.totalAthletesCount} Athletes</div>
                          {team.totalCategoryEntries > team.totalAthletesCount && (
                            <span className="text-[11px] font-black text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200 inline-block mt-0.5">
                              {team.totalCategoryEntries} Category Entries
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-5">
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 uppercase">
                            {team.paymentOption}
                          </span>
                        </td>
                        <td className="py-3 px-5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase ${
                              team.registrationStatus === 'approved'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : team.registrationStatus === 'rejected'
                                ? 'bg-red-50 text-red-700 border border-red-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {team.registrationStatus.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-5 text-right">
                          <button
                            onClick={() => setInspectReg(team)}
                            className="px-3.5 py-1.5 border border-slate-200 rounded-xl text-blue-700 font-bold hover:bg-blue-50 cursor-pointer transition shadow-2xs"
                          >
                            View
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
        </div>
      )}

      {selectedRegEvent && inspectReg && (
        <div className="space-y-6">
          <button
            onClick={() => setInspectReg(null)}
            className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Teams List
          </button>

          {search.active && findAthletes(inspectReg, detailActiveTab === 'team_members' ? batchFilter : 'all', search).length === 0 && (
            <SearchEmpty
              query={search.query}
              onClear={onClearSearch}
              onWiden={() => setInspectReg(null)}
              widenLabel="Look in all teams"
            />
          )}

          <div className="bg-white rounded-3xl p-5 sm:p-8 border shadow-2xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-[#0B132B] text-white flex items-center justify-center font-black text-xl sm:text-2xl shrink-0">
                {(inspectReg.teamName || inspectReg.teamId?.teamName)?.charAt(0) || 'T'}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                    {inspectReg.teamName || inspectReg.teamId?.teamName || 'Team'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => handleOpenEditTeam(inspectReg)}
                    className="px-2.5 py-1 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#1E3A8A] font-bold text-xs border border-blue-200 flex items-center gap-1.5 cursor-pointer transition shadow-2xs"
                    title="Edit Team & Coach Information"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Edit Team Data</span>
                  </button>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                      inspectReg.registrationStatus === 'approved'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : inspectReg.registrationStatus === 'rejected'
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {inspectReg.registrationStatus}
                  </span>
                  {inspectReg.batches && inspectReg.batches.length > 1 && (
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
                      {inspectReg.batches.length} Batches Consolidated
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Event: {selectedRegEvent.title} &bull; {getAthletes(inspectReg).length} Athletes Total
                  {(() => {
                    const totalEntries = getAthletes(inspectReg).reduce((acc: number, a: any) => {
                      const raw = Array.isArray(a.selectedCategories) && a.selectedCategories.length > 0
                        ? a.selectedCategories
                        : Array.isArray(a.categories) && a.categories.length > 0
                        ? a.categories
                        : [];
                      return acc + (raw.length > 0 ? raw.length : 1);
                    }, 0);
                    return totalEntries > getAthletes(inspectReg).length ? (
                      <span className="ml-2 font-bold text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
                        {totalEntries} Category Entries
                      </span>
                    ) : null;
                  })()}
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-2 border-b pb-2 overflow-x-auto max-w-full scrollbar-none">
            {['team_head', 'team_members', 'payment_details'].map((tb) => (
              <button
                key={tb}
                onClick={() => setDetailActiveTab(tb as any)}
                className={`px-4 py-2 rounded-xl text-xs font-bold capitalize whitespace-nowrap cursor-pointer ${
                  detailActiveTab === tb ? 'bg-[#1E3A8A] text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tb.replace('_', ' ')}
              </button>
            ))}
          </div>

          {detailActiveTab === 'team_head' && (
            <div className="space-y-4">
              <div className="bg-white p-6 rounded-3xl border shadow-2xs space-y-2 text-xs">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-black text-sm text-slate-900 uppercase tracking-wide">Head Coach & Team Information</h4>
                  <button
                    type="button"
                    onClick={() => handleOpenEditTeam(inspectReg)}
                    className="px-2.5 py-1 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#1E3A8A] font-bold text-xs border border-blue-200 flex items-center gap-1.5 cursor-pointer transition shadow-2xs"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Edit Details</span>
                  </button>
                </div>
                <div className="font-bold text-sm text-slate-900">
                  {inspectReg.coachName ||
                    inspectReg.teamHead?.name ||
                    inspectReg.teamId?.teamHeadName ||
                    'Head Coach'}
                </div>
                <div className="text-slate-500">
                  Phone:{' '}
                  <span className="font-semibold text-slate-800">
                    {inspectReg.coachPhone ||
                      inspectReg.phone ||
                      inspectReg.teamHead?.phone ||
                      inspectReg.teamId?.contactPhone ||
                      '—'}
                  </span>
                </div>
                <div className="text-slate-500">
                  Email:{' '}
                  <span className="font-semibold text-slate-800">
                    {inspectReg.coachEmail ||
                      inspectReg.email ||
                      inspectReg.teamHead?.email ||
                      inspectReg.teamId?.email ||
                      '—'}
                  </span>
                </div>
              </div>

              {inspectReg.batches && inspectReg.batches.length > 1 && (
                <div className="bg-white p-6 rounded-3xl border shadow-2xs space-y-3">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                    <div>
                      <h4 className="font-black text-sm text-slate-900 uppercase tracking-wide">
                        Registration Batches Breakdown ({inspectReg.batches.length} Batches)
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Click on any batch to view its registered team members and attached payment slip.
                      </p>
                    </div>
                    <span className="text-[11px] font-black uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">
                      Interactive Breakdown
                    </span>
                  </div>

                  <div className="divide-y border border-slate-200 rounded-2xl overflow-hidden text-xs">
                    {inspectReg.batches.map((b: any, bIdx: number) => {
                      const bAthletes = getAthletes(b);
                      const isExpanded = expandedBatchIdx === bIdx;
                      const slipForBatch = inspectReg.paymentSlips?.find(
                        (s: any) => s.batchNumber === bIdx + 1 || s.batchId === getRegId(b)
                      );

                      return (
                        <div key={bIdx} className="transition">
                          <div
                            onClick={() => setExpandedBatchIdx(isExpanded ? null : bIdx)}
                            className={`p-3.5 flex justify-between items-center cursor-pointer transition select-none ${
                              isExpanded ? 'bg-blue-50/70 font-bold' : 'bg-slate-50/50 hover:bg-slate-100/70'
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="w-6 h-6 rounded-lg bg-[#0B132B] text-white flex items-center justify-center font-black text-[11px]">
                                #{bIdx + 1}
                              </span>
                              <div>
                                <span className="font-black text-slate-900 text-xs mr-2">
                                  Batch #{bIdx + 1}
                                </span>
                                <span className="text-[11px] text-slate-400">
                                  Submitted on {new Date(b.createdAt || b.paymentDate || Date.now()).toLocaleDateString()}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="px-2.5 py-1 rounded-md font-bold bg-blue-50 text-[#1E3A8A] border border-blue-200">
                                {bAthletes.length} {bAthletes.length === 1 ? 'Athlete' : 'Athletes'}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-md text-[11px] font-black uppercase ${
                                  (b.registrationStatus || b.status) === 'approved'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : (b.registrationStatus || b.status) === 'rejected'
                                    ? 'bg-red-50 text-red-700 border border-red-200'
                                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}
                              >
                                {b.registrationStatus || b.status || 'under_review'}
                              </span>
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4 text-slate-500" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-slate-500" />
                              )}
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="p-4 bg-white border-t border-slate-200 space-y-4 animate-in fade-in">
                              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-2 border-b border-slate-100">
                                <span className="font-black text-xs text-slate-800 uppercase tracking-wide">
                                  🥋 Athletes in Batch #{bIdx + 1} ({bAthletes.length} Competitors)
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setBatchFilter(bIdx + 1);
                                    setDetailActiveTab('team_members');
                                  }}
                                  className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                                >
                                  <span>View in Athletes Tab</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              {bAthletes.length === 0 ? (
                                <div className="p-4 text-center text-slate-400 text-xs">
                                  No athletes are registered in this batch.
                                </div>
                              ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  {bAthletes.map((ath: any, aIdx: number) => {
                                    const cnic = ath.cnic || ath.cnicOrBForm || ath.bForm || 'N/A';
                                    const belt = ath.subCategory || ath.division || ath.belt || 'Standard Open';
                                    const bDetailedCats = getAthleteDetailedCategories(ath, categories);

                                    return (
                                      <div
                                        key={aIdx}
                                        className="p-3 bg-slate-50/80 rounded-xl border border-slate-200 text-xs space-y-2 hover:bg-slate-50 transition"
                                      >
                                        <div className="flex justify-between items-start">
                                          <div>
                                            <div className="font-black text-slate-900 text-sm">{ath.name}</div>
                                            <span className="text-[11px] text-slate-400 font-bold uppercase">
                                              Athlete ID: #{ath._id ? ath._id.toString().slice(-6).toUpperCase() : `ATH-${aIdx + 1}`}
                                            </span>
                                          </div>
                                          {bDetailedCats.length > 1 ? (
                                            <span className="px-2 py-0.5 rounded text-[11px] font-black uppercase bg-purple-100 text-purple-800 border border-purple-200">
                                              {bDetailedCats.length} Categories
                                            </span>
                                          ) : (
                                            <span className="px-2 py-0.5 rounded text-[11px] font-black uppercase bg-blue-100 text-[#1E3A8A]">
                                              {bDetailedCats[0]?.subCategory || belt}
                                            </span>
                                          )}
                                        </div>

                                        <div className="grid grid-cols-3 gap-2 bg-white p-2 rounded-lg border border-slate-200/80 text-[11px]">
                                          <div>
                                            <span className="text-slate-400 block text-[11px] font-bold uppercase">Age</span>
                                            <span className="font-bold text-slate-800">{ath.age ? `${ath.age} Yrs` : 'N/A'}</span>
                                          </div>
                                          <div>
                                            <span className="text-slate-400 block text-[11px] font-bold uppercase">Gender</span>
                                            <span className="font-bold text-slate-800 capitalize">{ath.gender || 'N/A'}</span>
                                          </div>
                                          <div>
                                            <span className="text-slate-400 block text-[11px] font-bold uppercase">CNIC</span>
                                            <span className="font-mono font-bold text-slate-800 text-[11px]">{cnic}</span>
                                          </div>
                                        </div>

                                        <div className="pt-1.5 border-t border-slate-200/80 flex flex-wrap gap-1.5">
                                          {bDetailedCats.map((catItem, cIdx) => (
                                            <span
                                              key={cIdx}
                                              className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold inline-flex items-center gap-1"
                                            >
                                              <span>🥋</span>
                                              <span>{catItem.categoryName}</span>
                                              {catItem.subCategory && (
                                                <span className="text-emerald-700 font-semibold">({catItem.subCategory})</span>
                                              )}
                                            </span>
                                          ))}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}

                              {slipForBatch && (
                                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs">
                                  <div className="space-y-0.5">
                                    <div className="font-bold text-slate-800">
                                      Batch #{bIdx + 1} Payment:{' '}
                                      <span className="text-emerald-700 font-black">
                                        PKR {Number(slipForBatch.amountPaid).toLocaleString()}
                                      </span>
                                    </div>
                                    <div className="text-[11px] text-slate-500">
                                      Method: <b>{slipForBatch.paymentMethod || 'Bank Transfer'}</b> &bull; Tx ID:{' '}
                                      <b className="font-mono">{slipForBatch.transactionId}</b>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    {slipForBatch.slipUrl && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          window.open(slipForBatch.slipUrl, '_blank');
                                        }}
                                        className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                        <span>View Slip</span>
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleVerifyPayment(slipForBatch.batchId, 'approved');
                                      }}
                                      className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                                    >
                                      Approve Batch
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {detailActiveTab === 'team_members' && (
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-2xs space-y-5 animate-in fade-in">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h4 className="font-black text-base text-slate-900">
                    Registered Athletes / Competitors
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Athlete personal details, age, CNIC/B-Form, weight/belt division, and registered categories.
                  </p>
                </div>
                <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-blue-50 text-[#1E3A8A] border border-blue-200">
                  {getAthletes(inspectReg).length} Total Athletes
                </span>
              </div>

              {actionSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2 text-emerald-800 text-xs font-bold animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{actionSuccess}</span>
                </div>
              )}

              {/* Batch Filter Pills */}
              {inspectReg.batches && inspectReg.batches.length > 1 && (
                <div className="flex flex-wrap items-center gap-2 bg-slate-50 p-2.5 rounded-2xl border border-slate-200 text-xs">
                  <span className="text-[11px] font-black uppercase text-slate-400 mr-1">Filter Batch:</span>
                  <button
                    type="button"
                    onClick={() => setBatchFilter('all')}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                      batchFilter === 'all'
                        ? 'bg-[#1E3A8A] text-white shadow-2xs'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    All Athletes ({getAthletes(inspectReg).length})
                  </button>
                  {inspectReg.batches.map((b: any, bIdx: number) => {
                    const bCount = getAthletes(b).length;
                    return (
                      <button
                        key={bIdx}
                        type="button"
                        onClick={() => setBatchFilter(bIdx + 1)}
                        className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                          batchFilter === bIdx + 1
                            ? 'bg-purple-600 text-white shadow-2xs'
                            : 'bg-white text-purple-700 border border-purple-200 hover:bg-purple-50'
                        }`}
                      >
                        Batch #{bIdx + 1} ({bCount})
                      </button>
                    );
                  })}
                </div>
              )}

              {getAthletes(inspectReg).length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs font-semibold bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  This team registration has no athletes.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {findAthletes(inspectReg, batchFilter, search).map(({ p, idx }) => {
                    const detailedCats = getAthleteDetailedCategories(p, categories);

                    const cnicDisplay = p.cnic || p.cnicOrBForm || p.bForm || 'N/A';
                    const ageDisplay = p.age ? `${p.age} Yrs` : 'N/A';
                    const genderDisplay = p.gender || 'N/A';
                    const beltOrDivision =
                      p.subCategory ||
                      p.division ||
                      p.subDivision ||
                      p.belt ||
                      p.weightCategory ||
                      'Standard Open';

                    return (
                      <div
                        key={idx}
                        className="p-5 bg-slate-50/80 hover:bg-slate-50 rounded-2xl border border-slate-200 shadow-2xs space-y-3.5 transition"
                      >
                        <div className="flex justify-between items-start gap-2">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-[#0B132B] text-white flex items-center justify-center font-black text-xs shadow-xs">
                              #{idx + 1}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h5 className="font-black text-sm text-slate-900 leading-tight">
                                  {p.name}
                                </h5>
                                {p._batchNumber && inspectReg.batches && inspectReg.batches.length > 1 && (
                                  <span className="px-1.5 py-0.5 rounded text-[11px] font-black uppercase bg-purple-50 text-purple-700 border border-purple-200">
                                    Batch #{p._batchNumber}
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">
                                Athlete ID: #
                                {p._id ? p._id.toString().slice(-6).toUpperCase() : `ATH-${idx + 1}`}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap justify-end">
                            {detailedCats.length > 1 ? (
                              <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase bg-purple-100 text-purple-800 border border-purple-200">
                                {detailedCats.length} Categories Enrolled
                              </span>
                            ) : (
                              <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase bg-blue-100 text-[#1E3A8A] border border-blue-200">
                                {detailedCats[0]?.subCategory || beltOrDivision}
                              </span>
                            )}
                            <button
                              type="button"
                              title="Edit Athlete Info"
                              onClick={() => handleOpenEditAthlete(p, idx, p._batchId || getRegId(inspectReg))}
                              className="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 text-blue-700 font-bold text-xs border border-slate-200 hover:border-blue-300 flex items-center gap-1 cursor-pointer transition shadow-2xs"
                            >
                              <Edit className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              title="Remove Athlete"
                              onClick={() => setDeletingAthlete({ athlete: p, index: idx, batchId: p._batchId || getRegId(inspectReg) })}
                              className="px-2.5 py-1 rounded-lg bg-white hover:bg-red-50 text-red-600 font-bold text-xs border border-slate-200 hover:border-red-300 flex items-center gap-1 cursor-pointer transition shadow-2xs"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 bg-white p-3 rounded-xl border border-slate-200 text-xs">
                          <div>
                            <span className="text-slate-400 block text-[11px] font-bold uppercase">
                              Age
                            </span>
                            <span className="font-bold text-slate-800">{ageDisplay}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[11px] font-bold uppercase">
                              Gender
                            </span>
                            <span className="font-bold text-slate-800 capitalize">
                              {genderDisplay}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[11px] font-bold uppercase">
                              CNIC / B-Form
                            </span>
                            <span className="font-mono font-bold text-slate-800 text-[11px]">
                              {cnicDisplay}
                            </span>
                          </div>
                        </div>

                        <div className="pt-2.5 border-t border-slate-200 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                              {detailedCats.length > 1 ? `Registered Categories (${detailedCats.length}):` : 'Registered Category:'}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {detailedCats.map((catItem, cIdx) => (
                              <div
                                key={cIdx}
                                className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-200 text-xs font-bold flex items-center gap-2 shadow-2xs"
                              >
                                <span className="text-emerald-700 font-extrabold">🥋</span>
                                <span className="font-black text-slate-900">{catItem.categoryName}</span>
                                {catItem.subCategory && (
                                  <span className="px-2 py-0.5 rounded-md bg-white border border-emerald-200 text-emerald-700 text-[11px] font-extrabold uppercase">
                                    {catItem.subCategory}
                                  </span>
                                )}
                                {catItem.fee ? (
                                  <span className="font-mono text-[11px] font-bold text-emerald-800 bg-emerald-100/70 px-1.5 py-0.5 rounded">
                                    {isInternationalReg(inspectReg) ? `$${catItem.fee}` : `PKR ${catItem.fee.toLocaleString()}`}
                                  </span>
                                ) : null}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {detailActiveTab === 'payment_details' && (
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-6 animate-in fade-in">
              <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                <div>
                  <h4 className="font-black text-sm text-slate-900">
                    Payment &amp; Transaction Details
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Payment verification summary across all batches for this team
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-[11px] font-black uppercase ${
                    inspectReg.paymentOption === 'half'
                      ? 'bg-blue-50 text-blue-700 border border-blue-200'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  {inspectReg.paymentOption === 'half' ? 'Half Payment' : 'Full Payment'}
                </span>
              </div>

              {/* Consolidated Financial Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs">
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase block">Total Due</span>
                  <span className="text-sm font-black text-slate-900">
                    PKR {Number(inspectReg.totalAmountDue || 0).toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase block">Total Paid</span>
                  <span className="text-sm font-black text-emerald-700">
                    PKR {Number(inspectReg.totalAmountPaid || 0).toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase block">Remaining</span>
                  <span className={`text-sm font-black ${Number(inspectReg.remainingBalance || 0) > 0 ? 'text-red-600' : 'text-slate-600'}`}>
                    PKR {Number(inspectReg.remainingBalance || 0).toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase block">Batches</span>
                  <span className="text-sm font-black text-purple-700">
                    {inspectReg.batches?.length || 1} Batch{(inspectReg.batches?.length || 1) > 1 ? 'es' : ''}
                  </span>
                </div>
              </div>

              {/* Payment Proofs Grid */}
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h5 className="font-black text-xs text-slate-900 uppercase tracking-wide">
                    Attached Payment Proofs &amp; Bank Slips ({(inspectReg.paymentSlips || []).length} Receipts)
                  </h5>
                  <span className="text-[11px] text-slate-400">
                    Review and verify batch payment receipts
                  </span>
                </div>

                {(!inspectReg.paymentSlips || inspectReg.paymentSlips.length === 0) ? (
                  <div className="h-40 rounded-2xl border border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center text-slate-400">
                    <CreditCard className="w-8 h-8 opacity-40 mb-1" />
                    <span className="text-xs font-bold">No receipt image or payment proof attached</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {inspectReg.paymentSlips.map((slip: ConsolidatedPaymentSlip, sIdx: number) => (
                      <div
                        key={sIdx}
                        className="p-4 bg-slate-50/70 hover:bg-slate-50 rounded-2xl border border-slate-200 space-y-3 transition"
                      >
                        <div className="flex justify-between items-center pb-2 border-b border-slate-200/80">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-xs text-slate-900">
                              Batch #{slip.batchNumber} Receipt
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {new Date(slip.paymentDate).toLocaleDateString()}
                            </span>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-black uppercase ${
                              slip.status === 'approved'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : slip.status === 'rejected'
                                ? 'bg-red-50 text-red-700 border border-red-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {slip.status}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="text-[11px] text-slate-400 block font-bold uppercase">Method</span>
                            <span className="font-bold text-slate-800">{slip.paymentMethod || 'Bank Transfer'}</span>
                          </div>
                          <div>
                            <span className="text-[11px] text-slate-400 block font-bold uppercase">Tx ID</span>
                            <span className="font-mono font-bold text-slate-900 text-[11px] truncate block">
                              {slip.transactionId}
                            </span>
                          </div>
                          <div>
                            <span className="text-[11px] text-slate-400 block font-bold uppercase">Amount Paid</span>
                            <span className="font-bold text-emerald-700">
                              PKR {Number(slip.amountPaid).toLocaleString()}
                            </span>
                          </div>
                          <div>
                            <span className="text-[11px] text-slate-400 block font-bold uppercase">Amount Due</span>
                            <span className="font-bold text-slate-700">
                              PKR {Number(slip.amountDue).toLocaleString()}
                            </span>
                          </div>
                        </div>

                        {slip.slipUrl ? (
                          <div className="rounded-xl border border-slate-200 bg-white p-2 flex flex-col items-center gap-2">
                            <div className="w-full h-44 rounded-lg overflow-hidden bg-slate-900 flex items-center justify-center">
                              <img
                                src={slip.slipUrl}
                                alt={`Batch #${slip.batchNumber} Receipt`}
                                className="w-full h-full object-contain cursor-pointer hover:scale-105 transition-transform"
                                onClick={() => window.open(slip.slipUrl, '_blank')}
                              />
                            </div>
                            <div className="w-full flex items-center justify-between px-1">
                              <span className="text-[11px] text-slate-400 font-bold">Click to enlarge</span>
                              <button
                                type="button"
                                onClick={() =>
                                  downloadReceiptImage(
                                    slip.slipUrl,
                                    `Receipt_${inspectReg.teamName}_Batch${slip.batchNumber}.jpg`
                                  )
                                }
                                className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold transition inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Download className="w-3 h-3" />
                                <span>Download</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="h-32 rounded-xl border border-dashed border-slate-200 bg-white flex flex-col items-center justify-center text-slate-400">
                            <CreditCard className="w-6 h-6 opacity-40 mb-1" />
                            <span className="text-[11px] font-bold">No receipt image attached</span>
                          </div>
                        )}

                        <div className="flex items-center gap-2 pt-2 border-t border-slate-200">
                          <button
                            type="button"
                            onClick={() => handleVerifyPayment(slip.batchId, 'approved')}
                            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                              slip.status === 'approved'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{slip.status === 'approved' ? 'Approved' : 'Approve Batch'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleVerifyPayment(slip.batchId, 'rejected')}
                            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                              slip.status === 'rejected'
                                ? 'bg-red-100 text-red-800 border border-red-300'
                                : 'bg-[#E63946] hover:bg-red-700 text-white'
                            }`}
                          >
                            <X className="w-3 h-3" />
                            <span>{slip.status === 'rejected' ? 'Rejected' : 'Reject Batch'}</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-3 border-t">
            {inspectReg.batches && inspectReg.batches.length > 1 ? (
              <>
                <button
                  onClick={async () => {
                    for (const b of inspectReg.batches) {
                      await handleVerifyPayment(getRegId(b), 'approved');
                    }
                  }}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer transition shadow-xs flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Approve Entire Team ({inspectReg.batches.length} Batches)</span>
                </button>
                <button
                  onClick={async () => {
                    for (const b of inspectReg.batches) {
                      await handleVerifyPayment(getRegId(b), 'rejected');
                    }
                  }}
                  className="px-5 py-2.5 bg-[#E63946] hover:bg-red-700 text-white rounded-xl text-xs font-bold cursor-pointer transition shadow-xs flex items-center gap-1.5"
                >
                  <X className="w-4 h-4" />
                  <span>Reject Entire Team ({inspectReg.batches.length} Batches)</span>
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => handleVerifyPayment(getRegId(inspectReg), 'approved')}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer transition shadow-xs"
                >
                  Approve
                </button>
                <button
                  onClick={() => handleVerifyPayment(getRegId(inspectReg), 'rejected')}
                  className="px-5 py-2.5 bg-[#E63946] hover:bg-red-700 text-white rounded-xl text-xs font-bold cursor-pointer transition shadow-xs"
                >
                  Reject
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* MODAL: EDIT ATHLETE */}
      {editingAthlete && (() => {
        const eventCats = getInspectEventCategories();
        const isUSD = isInternationalReg(inspectReg);
        const athleteCategoriesFeeTotal = athleteForm.selectedCategories.reduce(
          (sum, c) => sum + (Number(c.fee) || 0),
          0
        );

        return (
          <div
            className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs p-4 flex justify-center items-center animate-in fade-in"
            onClick={() => !actionLoading && setEditingAthlete(null)}
          >
            <div
              className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl relative border border-slate-200 space-y-5 my-auto max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-lg font-black text-slate-900 tracking-tight">Edit Athlete Details</h3>
                  <p className="text-xs text-slate-500">
                    Update personal details and edit, add, or remove any of this athlete&apos;s enrolled categories.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => setEditingAthlete(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveAthleteEdit} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Athlete Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={athleteForm.name}
                    onChange={(e) => setAthleteForm({ ...athleteForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-xl font-bold text-xs outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                      Age (Years) *
                    </label>
                    <input
                      type="number"
                      required
                      min={3}
                      max={90}
                      value={athleteForm.age}
                      onChange={(e) => setAthleteForm({ ...athleteForm, age: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-xl font-bold text-xs outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                      Gender
                    </label>
                    <select
                      value={athleteForm.gender}
                      onChange={(e) => setAthleteForm({ ...athleteForm, gender: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-xl font-bold text-xs outline-none cursor-pointer"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                      CNIC / B-Form Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={athleteForm.cnic}
                      onChange={(e) => setAthleteForm({ ...athleteForm, cnic: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-xl font-mono font-bold text-xs outline-none"
                    />
                  </div>
                </div>

                {/* ALL ENROLLED CATEGORIES (UP TO 3 SLOTS) */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-black uppercase text-slate-800 flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-blue-600" />
                        <span>
                          Enrolled Categories ({athleteForm.selectedCategories.length} / {Math.max(MAX_ATHLETE_CATEGORIES, athleteForm.selectedCategories.length)})
                        </span>
                      </span>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Edit any enrolled category independently or add/remove categories.
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={actionLoading || athleteForm.selectedCategories.length >= MAX_ATHLETE_CATEGORIES}
                      onClick={handleAddCategorySlotInModal}
                      className="px-3 py-1.5 bg-[#1E3A8A] hover:bg-blue-900 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed transition shadow-2xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Category</span>
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {athleteForm.selectedCategories.map((slot, slotIdx) => {
                      const matchedCat = eventCats.find(
                        (ec: any) =>
                          (slot.categoryId && String(ec._id || ec.id || '') === slot.categoryId) ||
                          String(ec.name || ec.title || '').trim().toLowerCase() === slot.categoryName.trim().toLowerCase()
                      );
                      const selectVal = matchedCat
                        ? String(matchedCat._id || matchedCat.id || matchedCat.name)
                        : `__legacy__:${slot.categoryName}`;
                      const subOptions = matchedCat ? getEventCategorySubs(matchedCat) : [];

                      return (
                        <div
                          key={slotIdx}
                          className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[11px] font-black uppercase tracking-wider text-blue-800 bg-blue-50 px-2.5 py-0.5 rounded-lg border border-blue-200">
                                Category {slotIdx + 1}
                              </span>
                              {!matchedCat && (
                                <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-300 text-[10px] font-black uppercase">
                                  Deleted Category &mdash; Select Replacement
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg text-[11px]">
                                {isUSD
                                  ? `$${Number(slot.fee || 0).toLocaleString()} USD`
                                  : `PKR ${Number(slot.fee || 0).toLocaleString()}`}
                              </span>
                              <button
                                type="button"
                                disabled={actionLoading || athleteForm.selectedCategories.length <= 1}
                                onClick={() => handleRemoveCategorySlotInModal(slotIdx)}
                                title={
                                  athleteForm.selectedCategories.length <= 1
                                    ? 'Athlete must have at least one category'
                                    : 'Remove this category'
                                }
                                className="p-1 text-slate-400 hover:text-red-600 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed rounded-lg hover:bg-red-50 transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                Category
                              </label>
                              {eventCats.length > 0 ? (
                                <select
                                  value={selectVal}
                                  onChange={(e) => handleEditModalCategoryChange(slotIdx, e.target.value)}
                                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 focus:bg-white focus:border-blue-500 rounded-xl font-bold text-xs outline-none cursor-pointer"
                                >
                                  {!matchedCat && (
                                    <option value={selectVal}>
                                      [Deleted Category] {slot.categoryName}
                                    </option>
                                  )}
                                  {eventCats.map((ec: any, ecIdx: number) => {
                                    const ecKey = String(ec._id || ec.id || ec.name || ecIdx);
                                    const ecFee = getEventCategoryFee(ec, isUSD);
                                    return (
                                      <option key={ecKey} value={ecKey}>
                                        {ec.name} — {isUSD ? `$${ecFee.toLocaleString()} USD` : `PKR ${ecFee.toLocaleString()}`}
                                      </option>
                                    );
                                  })}
                                </select>
                              ) : (
                                <input
                                  type="text"
                                  value={slot.categoryName}
                                  onChange={(e) =>
                                    setAthleteForm((prev) => ({
                                      ...prev,
                                      selectedCategories: prev.selectedCategories.map((s, i) =>
                                        i === slotIdx ? { ...s, categoryName: e.target.value } : s
                                      ),
                                    }))
                                  }
                                  placeholder="Category Name"
                                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs outline-none"
                                />
                              )}
                            </div>

                            <div>
                              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                                Belt / Sub-Division
                              </label>
                              {subOptions.length > 0 ? (
                                <select
                                  value={slot.subCategory}
                                  onChange={(e) => handleEditModalSubChange(slotIdx, e.target.value)}
                                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 focus:bg-white focus:border-blue-500 rounded-xl font-bold text-xs outline-none cursor-pointer"
                                >
                                  {!subOptions.includes(slot.subCategory) && slot.subCategory && (
                                    <option value={slot.subCategory}>{slot.subCategory}</option>
                                  )}
                                  {subOptions.map((subOpt, sIdx) => (
                                    <option key={sIdx} value={subOpt}>
                                      {subOpt}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <input
                                  type="text"
                                  value={slot.subCategory}
                                  onChange={(e) => handleEditModalSubChange(slotIdx, e.target.value)}
                                  placeholder="e.g. Yellow Belt, Under 54kg"
                                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs outline-none"
                                />
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-600">Athlete Categories Fee Subtotal:</span>
                    <span className="font-mono font-black text-emerald-700 text-sm">
                      {isUSD
                        ? `$${athleteCategoriesFeeTotal.toLocaleString()} USD`
                        : `PKR ${athleteCategoriesFeeTotal.toLocaleString()}`}
                    </span>
                  </div>
                </div>

                <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => setEditingAthlete(null)}
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs cursor-pointer transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-5 py-2.5 bg-[#1E3A8A] hover:bg-blue-900 text-white rounded-xl font-bold text-xs cursor-pointer transition shadow-xs"
                  >
                    {actionLoading ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* MODAL: DELETE ATHLETE CONFIRMATION */}
      {deletingAthlete && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs p-4 flex justify-center items-center animate-in fade-in"
          onClick={() => !actionLoading && setDeletingAthlete(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl relative border border-slate-200 space-y-4 my-auto text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">Remove Athlete from Registration?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to remove <strong className="text-slate-800">{deletingAthlete.athlete.name}</strong> from this team registration? This cannot be undone.
              </p>
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setDeletingAthlete(null)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs cursor-pointer transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleConfirmDeleteAthlete}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs cursor-pointer transition shadow-xs"
              >
                {actionLoading ? 'Removing...' : 'Yes, Remove Athlete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: EDIT TEAM DATA */}
      {editingTeam && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs p-4 flex justify-center items-center animate-in fade-in"
          onClick={() => !actionLoading && setEditingTeam(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl relative border border-slate-200 space-y-5 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-black text-slate-900 tracking-tight">Edit Team & Coach Data</h3>
                <p className="text-xs text-slate-500">Update team name, head coach name, phone, and email.</p>
              </div>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setEditingTeam(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTeamEdit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Team / Club Name *
                </label>
                <input
                  type="text"
                  required
                  value={teamForm.teamName}
                  onChange={(e) => setTeamForm({ ...teamForm, teamName: e.target.value })}
                  placeholder="e.g. Al-Fatah Taekwondo Academy"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-xl font-bold text-xs outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Head Coach Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={teamForm.coachName}
                  onChange={(e) => setTeamForm({ ...teamForm, coachName: e.target.value })}
                  placeholder="e.g. Master Asif Ali Nadir"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-xl font-bold text-xs outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Contact Phone Number
                  </label>
                  <input
                    type="text"
                    value={teamForm.phone}
                    onChange={(e) => setTeamForm({ ...teamForm, phone: e.target.value })}
                    placeholder="e.g. 03001234567"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-xl font-mono font-bold text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Contact Email Address
                  </label>
                  <input
                    type="email"
                    value={teamForm.email}
                    onChange={(e) => setTeamForm({ ...teamForm, email: e.target.value })}
                    placeholder="e.g. coach@teamkabirian.com"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-xl font-bold text-xs outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => setEditingTeam(null)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2.5 bg-[#1E3A8A] hover:bg-blue-900 text-white rounded-xl font-bold text-xs cursor-pointer transition shadow-xs"
                >
                  {actionLoading ? 'Saving...' : 'Save Team Data'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}