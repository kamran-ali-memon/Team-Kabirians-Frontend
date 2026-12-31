'use client';

import { useEffect, useRef, useState, useMemo, Fragment } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { uploadDirectToCloudinary } from '@/lib/upload';
import {
  LayoutDashboard, Calendar, Users, CreditCard, Video,
  Trophy, Plus, LogOut, Trash2, AlertCircle, Clock,
  CheckCircle2, Printer, ArrowRight, X, ChevronRight, Bell,
  Search, Award, FileText, Check, Settings, ExternalLink,
  Layers, Folder, FolderOpen, Download, FileSpreadsheet,
  MapPin, BookOpen, Image as ImageIcon, User as UserIcon,
  ArrowLeft, Activity, AlertTriangle, Filter, ChevronLeft,
  Play, Edit, Menu, XCircle, Lock, Unlock, Medal
} from 'lucide-react';
import { VideosTab, PaymentsTab } from './_components/PaymentsAndVideosTabs';
import { RegistrationsTab } from './_components/CategoriesAndRegsTabs';
import UniversalAthletePlayer, {
  extractYouTubeId,
  getGoogleDriveEmbedUrl,
  getSafeExternalVideoUrl,
} from '@/components/UniversalAthletePlayer';
import {
  doesAthleteMatchCategory as helperMatchCategory,
  doesAthleteMatchSubcategory as helperMatchSubcategory,
  findMatchedCategoryItem,
  getCategoryAthletesCount as helperCatCount,
  getSubcategoryAthletesCount as helperSubCount,
  getAthletes,
  getEntityEventId,
  getPlayerVideoUrl,
  groupRegistrationsByTeam,
  isInternationalReg,
  downloadReceiptImage,
} from './_utils/adminHelpers';
import {
  ALL_ATHLETES,
  buildDivisionSlotRows,
  effectivePoolFilter,
  filterRowsByPool,
  slotPayload,
  type DivisionSlotRow,
  type PoolFilter,
} from './_utils/resultRows';
import { createAdminSearch, createFolderSearch, filterOrAll } from './_utils/adminSearch';
import SearchEmpty from './_components/SearchEmpty';
import ResultScoringPanel, { type ScoringSlot } from './_components/ResultScoringPanel';
import PoolControls from './_components/PoolControls';
import SavedResultCards, { SavedCardBadges, SavedCardsError } from './_components/SavedResultCards';
import { cardsInCategory, cardsInDivision, divisionNames, useSavedResultCards } from './_utils/savedCards';
import ResultCard, { type ResultCardData } from '@/components/ResultCard';
import OverallStandingsTab from './_components/OverallStandingsTab';
import ResultCardEditor from './_components/ResultCardEditor';
import { pickWinners, type ResultCardSeed } from './_utils/resultCardSeed';
import type { SavedResultCard } from '@/lib/resultCards';
import ResultBadge from '@/components/ResultBadge';
import { collectResultRows, exportResultsSheet, exportTeamMedalTally } from './_utils/resultExports';
import { findSlotResult, formatScore, poolLabel, sortByScoreDesc } from '@/lib/results';

export default function AdminDashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const fetchInFlight = useRef(false);

  // Active Navigation Tab
  const [activeNav, setActiveNav] = useState<
    'Dashboard' | 'Events' | 'Categories' | 'Team Registrations' | 'Payments' | 'Online Videos' | 'Offline Registrations' | 'Results' | 'Overall Standings' | 'Users' | 'Settings' | 'Activity Logs' | 'Notifications' | 'Profile'
  >('Dashboard');

  // Mobile Drawer State
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Backend States
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  // In-Page Confirmation & Notifications
  const [inlineConfirmation, setInlineConfirmation] = useState<{
    actionType: 'delete_event' | 'delete_category' | 'verify_payment' | 'delete_registration' | 'delete_user';
    id: string;
    title: string;
    meta?: any;
  } | null>(null);

  interface AlertToast {
    id: string;
    type: 'success' | 'reject' | 'error' | 'info';
    message: string;
    title: string;
  }

  const [alerts, setAlerts] = useState<AlertToast[]>([]);

  const showNotice = (
    message: string,
    type: 'success' | 'reject' | 'error' | 'info' = 'success',
    title?: string
  ) => {
    const id = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const autoTitle =
      title ||
      (type === 'success'
        ? 'Success'
        : type === 'reject'
        ? 'Action Rejected'
        : type === 'error'
        ? 'Error'
        : 'Notice');

    const newAlert: AlertToast = {
      id,
      type,
      message,
      title: autoTitle,
    };

    setAlerts((prev) => [...prev, newAlert]);

    // Exactly 2.8 seconds (~2-3 seconds) baad gayab
    setTimeout(() => {
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    }, 2800);
  };

  const dismissAlert = (id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  // Events Filter & Selected Modal
  const [eventTabFilter, setEventTabFilter] = useState<'all' | 'active' | 'upcoming' | 'past'>('all');
  const [selectedEventStats, setSelectedEventStats] = useState<any | null>(null);

  // Drilldown States
  const [selectedCatEvent, setSelectedCatEvent] = useState<any | null>(null);
  const [selectedCategoryRoster, setSelectedCategoryRoster] = useState<{
    categoryName: string;
    subCategoryName?: string;
    athletes: any[];
  } | null>(null);
  const [selectedRegEvent, setSelectedRegEvent] = useState<any | null>(null);
  const [inspectReg, setInspectReg] = useState<any | null>(null);
  const [detailActiveTab, setDetailActiveTab] = useState<'team_head' | 'team_members' | 'payment_details'>('team_head');

  // Payments States
  const [selectedPaymentEvent, setSelectedPaymentEvent] = useState<any | null>(null);
  const [paymentFilterTab, setPaymentFilterTab] = useState<'all' | 'pending' | 'full' | 'rejected'>('all');
  const [selectedPaymentProof, setSelectedPaymentProof] = useState<any | null>(null);
  const [editingPaymentAmount, setEditingPaymentAmount] = useState<number | string>('');
  const [zoomedReceiptUrl, setZoomedReceiptUrl] = useState<string | null>(null);
  const [perSlipAmounts, setPerSlipAmounts] = useState<Record<string, number>>({});
  const [activeSlipTab, setActiveSlipTab] = useState<'all' | number>('all');
  const [paymentPage, setPaymentPage] = useState(1);
  const [paymentPageSize, setPaymentPageSize] = useState<number | 'all'>('all');

  // Online Videos States
  const [videoView, setVideoView] = useState<'review' | 'tracker'>('review');
  const [selectedVideoEvent, setSelectedVideoEvent] = useState<any | null>(null);
  const [selectedVideoCategory, setSelectedVideoCategory] = useState<any | null>(null);
  const [selectedVideoSubcategory, setSelectedVideoSubcategory] = useState<string | null>(null);
  const [activeVideoPlayer, setActiveVideoPlayer] = useState<{
    url: string;
    videoProvider?: string | null;
    youtubeId?: string | null;
    playerName: string;
    teamName: string;
    categoryName: string;
    subName: string;
    // Slot identity, present when opened from the video review table (enables in-player scoring)
    eventId?: string;
    registrationId?: string;
    athleteId?: string;
    athleteIndex?: number;
    categoryId?: string;
    categoryIndex?: number;
    pool?: number | null;
  } | null>(null);

  // Helper function to extract YouTube ID
  const getYouTubeVideoId = (urlOrId?: string | null) => extractYouTubeId(urlOrId);

  // Offline Events States
  const [selectedOfflineEvent, setSelectedOfflineEvent] = useState<any | null>(null);
  const [printablePassReg, setPrintablePassReg] = useState<any | null>(null);

  // Results States
  const [selectedResultEvent, setSelectedResultEvent] = useState<any | null>(null);
  const [selectedResultCategory, setSelectedResultCategory] = useState<any | null>(null);
  const [selectedResultSubcategory, setSelectedResultSubcategory] = useState<string | null>(null);
  const [assigningPlayer, setAssigningPlayer] = useState<{
    slot: ScoringSlot;
    existing: any | null;
  } | null>(null);
  const [resultCardData, setResultCardData] = useState<ResultCardData | null>(null);
  const [poolCardSeed, setPoolCardSeed] = useState<ResultCardSeed | null>(null);
  const savedCards = useSavedResultCards(
    activeNav === 'Results' && selectedResultEvent ? String(selectedResultEvent._id || selectedResultEvent.id) : null,
    poolCardSeed !== null
  );
  // Pool tab per division (event + category + sub-category); each division starts on "All".
  const [resultPoolFilters, setResultPoolFilters] = useState<Record<string, PoolFilter>>({});
  const resultDivisionKey = `${selectedResultEvent?._id || ''}|${selectedResultCategory?._id || ''}|${selectedResultSubcategory || ''}`;
  const resultPoolFilter: PoolFilter = resultPoolFilters[resultDivisionKey] ?? 'all';
  const setResultPoolFilter = (filter: PoolFilter) =>
    setResultPoolFilters((prev) => ({ ...prev, [resultDivisionKey]: filter }));
  const [resultSortMode, setResultSortMode] = useState<'score' | 'roster'>('score');
  const [poolBusy, setPoolBusy] = useState(false);


  // Create Event Form States
  const [showCreateEventModal, setShowCreateEventModal] = useState(false);
  const [activeRuleTextModal, setActiveRuleTextModal] = useState<{ title: string; text: string } | null>(null);
  const [eventForm, setEventForm] = useState({
    title: '', description: '', eventType: 'online', eventDate: '',
    standardDeadline: '', lateFeeStartDate: '', registrationDeadline: '',
    lateFee: 500, ruleBookType: 'text' as 'text' | 'pdf', ruleBookText: '',
    bankName: '', accountTitle: '', accountNumber: '', iban: ''
  });
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [ruleBookPdfFile, setRuleBookPdfFile] = useState<File | null>(null);
  const [eventPublishing, setEventPublishing] = useState(false);
  const [publishStatusText, setPublishStatusText] = useState('');

  // Edit Event States
  const [showEditEventModal, setShowEditEventModal] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [editEventForm, setEditEventForm] = useState({
    title: '', description: '', eventType: 'online', eventDate: '',
    standardDeadline: '', lateFeeStartDate: '', registrationDeadline: '',
    lateFee: 500, ruleBookType: 'text' as 'text' | 'pdf', ruleBookText: '',
    status: 'upcoming', existingCoverUrl: '', existingPdfUrl: '',
    bankName: '', accountTitle: '', accountNumber: '', iban: '',
    videoSubmissionsOpen: false,
  });
  const [editCoverFile, setEditCoverFile] = useState<File | null>(null);
  const [editRuleBookPdfFile, setEditRuleBookPdfFile] = useState<File | null>(null);
  const [editUpdating, setEditUpdating] = useState(false);

  // Categories in Edit Modal
  const [editCategories, setEditCategories] = useState<
    Array<{ _id?: string; name: string; fee?: number; baseFee: number; lateFee: number; baseFeeUSD?: number; lateFeeUSD?: number; subcategories: string }>
  >([]);
  const [newEditCatName, setNewEditCatName] = useState('');
  const [newEditCatFee, setNewEditCatFee] = useState<number>(0);
  const [newEditCatLateFee, setNewEditCatLateFee] = useState<number>(0);
  const [newEditCatFeeUSD, setNewEditCatFeeUSD] = useState<number>(20);
  const [newEditCatLateFeeUSD, setNewEditCatLateFeeUSD] = useState<number>(5);
  const [newEditCatSubs, setNewEditCatSubs] = useState('');
  const [editingCatIndex, setEditingCatIndex] = useState<number | null>(null);

  // Categories in Create Modal
  const [modalCategories, setModalCategories] = useState<
    Array<{ name: string; fee?: number; baseFee: number; lateFee: number; baseFeeUSD: number; lateFeeUSD: number; subcategories: string }>
  >([]);
  const [newCatName, setNewCatName] = useState('');
  const [newCatFee, setNewCatFee] = useState<number>(0);
  const [newCatLateFee, setNewCatLateFee] = useState<number>(0);
  const [newCatFeeUSD, setNewCatFeeUSD] = useState<number>(20);
  const [newCatLateFeeUSD, setNewCatLateFeeUSD] = useState<number>(5);
  const [newCatSubs, setNewCatSubs] = useState('');

  // Single Category Modal
  const [showAddSingleCategoryModal, setShowAddSingleCategoryModal] = useState(false);
  const [singleCatForm, setSingleCatForm] = useState({
    name: '', baseFee: 0, lateFee: 0, baseFeeUSD: 20, lateFeeUSD: 5, subcategories: 'Under 54 kg, Under 58 kg',
  });

  // Tab 10: Settings State
  const [settingsForm, setSettingsForm] = useState({
    websiteName: 'Team Kabirians Taekwondo',
    contactEmail: '',
    contactPhone: '+92 300 1234567',
    address: 'Karachi, Pakistan'
  });
  const [settingsSaved, setSettingsSaved] = useState(false);

  // Helper: Safe Registration ID Extractor
  const getRegId = (reg: any): string => {
    if (!reg) return '';
    if (typeof reg === 'string') return reg.trim();
    const raw = reg._id || reg.id || reg.registrationId;
    if (!raw) return '';
    if (typeof raw === 'object' && raw.$oid) return String(raw.$oid);
    return String(raw).trim();
  };

  // Sync editing payment amount whenever modal opens
  useEffect(() => {
    if (selectedPaymentProof) {
      const initAmount =
        selectedPaymentProof.totalAmountPaid !== undefined && selectedPaymentProof.totalAmountPaid !== null
          ? selectedPaymentProof.totalAmountPaid
          : selectedPaymentProof.totalAmountDue || 0;
      setEditingPaymentAmount(initAmount);
    }
  }, [selectedPaymentProof]);

  // Auto-sync polling every 15 seconds
  useEffect(() => {
    fetchAdminData();
    const interval = setInterval(() => {
      // Skip hidden tabs and never stack a poll on top of a slow one.
      if (document.hidden || fetchInFlight.current) return;
      fetchAdminData(true);
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  const fetchAdminData = async (silent = false) => {
    fetchInFlight.current = true;
    try {
      if (!silent) setLoading(true);
      const res = await api.get('/admin/dashboard', { skipCache: silent });
      if (res.data?.success) {
        const d = res.data.data;
        setHasLoaded(true);
        setLoadFailed(false);
        setRegistrations(d.registrations || []);
        setEvents(d.events || []);
        setCategories(d.categories || []);

        const savedLocal = typeof window !== 'undefined' ? localStorage.getItem('tlp_official_results') : null;
        const parsedLocal = savedLocal ? JSON.parse(savedLocal) : [];
        const backendResults = Array.isArray(d.results) ? d.results : [];
        setResults(backendResults.length > 0 ? backendResults : parsedLocal);

        setLogs(d.logs || []);

        let notifs = Array.isArray(d.notifications) ? d.notifications : [];
        if (notifs.length === 0) {
          try {
            const notifRes = await api.get('/admin/notifications');
            const nData = notifRes.data?.data || notifRes.data?.notifications || notifRes.data || [];
            if (Array.isArray(nData) && nData.length > 0) {
              notifs = nData;
            }
          } catch (e) {}
        }
        setNotifications(notifs);

        let fetchedUsers: any[] = Array.isArray(d.users) ? d.users : [];
        if (fetchedUsers.length === 0 && Array.isArray(d.registrations) && d.registrations.length > 0) {
          const seenEmails = new Set<string>();
          const fallbackUsers: any[] = [];

          d.registrations.forEach((reg: any, i: number) => {
            const email = (
              reg.userEmail || reg.email || reg.teamHeadEmail || reg.coachEmail || reg.user?.email || ''
            ).trim().toLowerCase();

            const name = reg.userName || reg.name || reg.teamHeadName || reg.coachName || reg.teamName || reg.teamId?.teamName || reg.user?.name || 'Coach / Team Head';
            const userRole = reg.user?.role || reg.role || 'TEAM_HEAD';

            if (email && !seenEmails.has(email)) {
              seenEmails.add(email);
              fallbackUsers.push({
                _id: reg.userId || reg.user?._id || reg.teamHeadId || `user-${i + 1}`,
                name: name,
                email: email,
                role: userRole,
                createdAt: reg.createdAt || new Date().toISOString(),
                status: 'active',
              });
            }
          });

          if (fallbackUsers.length > 0) {
            fetchedUsers = fallbackUsers;
          }
        }
        setUsersList(fetchedUsers);

        if (d.settings) {
          setSettingsForm(d.settings);
        } else if (typeof window !== 'undefined') {
          const localSettings = localStorage.getItem('tlp_platform_settings');
          if (localSettings) setSettingsForm(JSON.parse(localSettings));
        }
      }
    } catch (err: any) {
      if (err.response?.status === 401) router.replace('/admin/login');
      else setLoadFailed(true);
    } finally {
      fetchInFlight.current = false;
      if (!silent) setLoading(false);
    }
  };

  const handleSignOut = () => {
    localStorage.clear();
    document.cookie = 'token=; path=/; max-age=0';
    document.cookie = 'role=; path=/; max-age=0';
    router.replace('/admin/login');
  };

  // Status Helpers
  const isRegPending = (st: string) => {
    const s = (st || '').toLowerCase();
    return s === 'under_review' || s === 'pending_payment' || s === 'pending';
  };
  const isRegApproved = (st: string) => (st || '').toLowerCase() === 'approved';
  const isRegRejected = (st: string) => (st || '').toLowerCase() === 'rejected';

  // Helper: International Registration Check
  const isInternationalReg = (r: any) => {
    if (!r) return false;
    if (r.isInternational === true || r.isInternational === 'true' || r.isUSD === true) return true;
    const curr = (r.currency || r.paymentCurrency || r.regCurrency || '').toUpperCase();
    if (curr === 'USD') return true;
    const country = (r.country || r.teamCountry || '').toLowerCase();
    if (country === 'international' || (country && country !== 'pakistan' && country !== 'pk')) return true;

    const aths = getAthletes(r);
    if (aths.some((a: any) => (a.currency || '').toUpperCase() === 'USD' || a.isInternational === true)) {
      return true;
    }

    const amount = Number(r.totalAmountPaid || r.totalAmountDue || r.totalAmount || 0);
    if (amount > 0 && amount <= 150) {
      return true;
    }

    return false;
  };

  // KPIs
  const totalAthletesCount = registrations.reduce((sum, r) => {
    const aths = getAthletes(r);
    if (aths.length > 0) return sum + aths.length;
    const metaCount = Number(r.athleteCount || r.totalAthletes || r.athletesCount || 1);
    return sum + (isNaN(metaCount) || metaCount <= 0 ? 1 : metaCount);
  }, 0);
  const totalRegistrations = totalAthletesCount;
  const pendingPayments = registrations.filter((r) => isRegPending(r.registrationStatus || r.status)).length;
  const fullPayments = registrations.filter((r) => isRegApproved(r.registrationStatus || r.status)).length;
  const pendingApprovals = pendingPayments;
  const totalEventsCount = events.length;
  const totalTeamsCount = new Set(
    registrations.map((r) => (r.teamName || r.teamId?.teamName || '').trim()).filter(Boolean)
  ).size || 0;

  const pakistaniTeamsCount = new Set(
    registrations
      .filter((r) => !isInternationalReg(r))
      .map((r) => (r.teamName || r.teamId?.teamName || '').trim())
      .filter(Boolean)
  ).size || 0;

  const internationalTeamsCount = new Set(
    registrations
      .filter((r) => isInternationalReg(r))
      .map((r) => (r.teamName || r.teamId?.teamName || '').trim())
      .filter(Boolean)
  ).size || 0;

  // ---- Search (header search bar) ----
  // One query for the whole portal: it stays on when switching tabs, and every tab filters with this object.
  const search = useMemo(() => createAdminSearch(searchQuery, categories), [searchQuery, categories]);
  const isSearching = search.active;
  const changeSearch = (value: string) => {
    setSearchQuery(value);
    setPaymentPage(1);
  };
  const clearSearch = () => {
    changeSearch('');
    searchInputRef.current?.focus();
  };
  const searchInputRef = useRef<HTMLInputElement>(null);

  // A tournament is listed when its own details, a category, a team or an athlete in it matches.
  const searchedEvents = useMemo(() => {
    if (!search.active) return events;
    const ids = new Set<string>([
      ...categories.filter(search.category).map((c) => getEntityEventId(c)),
      ...registrations.filter(search.registration).map((r) => getEntityEventId(r)),
    ]);
    return events.filter((ev) => ids.has(String(ev._id || ev.id || '')) || search.event(ev));
  }, [events, categories, registrations, search]);

  // Folders and rows of the tournament that is open on the current tab.
  const openFolderEvent =
    activeNav === 'Online Videos' ? selectedVideoEvent
    : activeNav === 'Results' ? selectedResultEvent
    : activeNav === 'Categories' ? selectedCatEvent
    : null;
  const folderSearch = useMemo(
    () => createFolderSearch(search, openFolderEvent, registrations, categories),
    [search, openFolderEvent, registrations, categories]
  );

  const registrationEmail = (r: any) =>
    String(r.userEmail || r.email || r.teamHeadEmail || r.coachEmail || r.user?.email || '').trim().toLowerCase();
  // A user also matches through the teams and athletes they registered.
  const searchedUsers = useMemo(() => {
    if (!search.active) return usersList;
    const emails = new Set(registrations.filter(search.registration).map(registrationEmail).filter(Boolean));
    return usersList.filter(
      (u) =>
        search.fields([u.name, u.email, u.role, u.teamName], [u.phone, u.phoneNumber, u.cnic]) ||
        emails.has(String(u.email || '').trim().toLowerCase())
    );
  }, [usersList, registrations, search]);

  const searchedLogs = useMemo(
    () => logs.filter((l) => search.fields([l.action, l.details, l.description, l.user?.name || l.user || 'Admin', l.user?.email, l.ipAddress])),
    [logs, search]
  );

  // Dashboard has no list of its own, so it links to the tabs that have matches.
  const searchMatches = useMemo(() => {
    if (!search.active || activeNav !== 'Dashboard') return [];
    return [
      { nav: 'Events' as const, label: 'Events', count: searchedEvents.length },
      {
        nav: 'Team Registrations' as const,
        label: 'Teams',
        count: groupRegistrationsByTeam(registrations.filter(search.registration)).length,
      },
      { nav: 'Categories' as const, label: 'Categories', count: categories.filter(search.category).length },
      { nav: 'Users' as const, label: 'Users', count: searchedUsers.length },
    ].filter((m) => m.count > 0);
  }, [search, activeNav, searchedEvents, registrations, categories, searchedUsers]);

  // Filtered Events
  const filteredEventsByTab = searchedEvents.filter((ev) => {
    const st = ev.status || 'upcoming';
    if (eventTabFilter === 'active') return st === 'live';
    if (eventTabFilter === 'upcoming') return st === 'upcoming';
    if (eventTabFilter === 'past') return st === 'closed' || st === 'ended';
    return true;
  });

  const onlineEvents = searchedEvents.filter((e) => e.eventType === 'online');
  const offlineEvents = searchedEvents.filter((e) => e.eventType === 'physical');
  const offlineRegistrations = selectedOfflineEvent
    ? filterOrAll(
        registrations.filter((r) => getEntityEventId(r) === String(selectedOfflineEvent._id || selectedOfflineEvent.id)),
        search.registration,
        search.event(selectedOfflineEvent)
      )
    : [];

  // Payments filtering for Selected Event
  const currentEventRegistrations = selectedPaymentEvent
    ? registrations.filter((r) => {
        const eId = getEntityEventId(r);
        return eId === String(selectedPaymentEvent._id || selectedPaymentEvent.id);
      })
    : [];

  const consolidatedPaymentTeams = useMemo(() => {
    return groupRegistrationsByTeam(currentEventRegistrations);
  }, [currentEventRegistrations]);

  const searchedPaymentTeams = filterOrAll(
    consolidatedPaymentTeams,
    (team) => team.batches.some(search.registration),
    selectedPaymentEvent ? search.event(selectedPaymentEvent) : false
  );

  const filteredPayments = searchedPaymentTeams.filter((team: any) => {
    const st = (team.registrationStatus || team.status || '').toLowerCase();
    if (paymentFilterTab === 'pending') return isRegPending(st);
    if (paymentFilterTab === 'full') return isRegApproved(st);
    if (paymentFilterTab === 'rejected') return isRegRejected(st);
    return true;
  });

  const effectiveItemsPerPage = paymentPageSize === 'all' ? Math.max(filteredPayments.length, 1) : Number(paymentPageSize);
  const totalPaymentPages = Math.ceil(filteredPayments.length / effectiveItemsPerPage) || 1;
  const paginatedPayments = paymentPageSize === 'all'
    ? filteredPayments
    : filteredPayments.slice((paymentPage - 1) * effectiveItemsPerPage, paymentPage * effectiveItemsPerPage);

  const doesAthleteMatchCategory = (
    player: any,
    categoryId: string,
    categoryName: string,
    totalEventCatsCount: number
  ) => {
    return helperMatchCategory(player, categoryId, categoryName, totalEventCatsCount, categories);
  };

  const doesAthleteMatchSubcategory = (
    player: any,
    targetSubName: string,
    allCategorySubs: string[] = [],
    categoryId?: string,
    categoryName?: string
  ) => {
    return helperMatchSubcategory(player, targetSubName, allCategorySubs, categoryId, categoryName);
  };

  const getCategoryAthletesCount = (eventId: string, categoryId: string, categoryName: string) => {
    return helperCatCount(registrations, categories, eventId, categoryId, categoryName);
  };

  const getSubcategoryAthletesCount = (eventId: string, categoryId: string, categoryName: string, subName: string) => {
    return helperSubCount(registrations, categories, eventId, categoryId, categoryName, subName);
  };

  const getAthletesForCategory = (eventId: string, categoryId: string, categoryName: string, subName?: string) => {
    const targetEvId = String(eventId || '').trim();

    const eventRegs = registrations.filter((r) => {
      const rEvId = getEntityEventId(r);
      return !targetEvId || rEvId === targetEvId;
    });

    const list: any[] = [];
    eventRegs.forEach((reg) => {
      const teamName = reg.teamName || reg.teamId?.teamName || 'Registered Team';
      const coachName = reg.coachName || reg.teamHead?.name || reg.teamId?.teamHeadName || 'Coach';
      const coachPhone = reg.coachPhone || reg.phone || reg.teamId?.contactPhone || '—';
      const status = reg.registrationStatus || reg.status || 'under_review';
      const pStatus = isRegApproved(status) ? 'Paid / Cleared' : isRegPending(status) ? 'Pending Review' : 'Rejected';

      getAthletes(reg).forEach((player: any) => {
        const isCatMatch = doesAthleteMatchCategory(player, categoryId, categoryName, categories.length);

        if (isCatMatch) {
          if (!subName || subName === 'All Athletes' || doesAthleteMatchSubcategory(player, subName, [], categoryId, categoryName)) {
            // Find the category entry specific to this category using exact ID/name matching
            const matchedCat = findMatchedCategoryItem(player, categoryId, categoryName);

            const specificSub =
              (matchedCat && typeof matchedCat === 'object' && (matchedCat.subCategory || matchedCat.selectedSubcategory || matchedCat.division || matchedCat.subDivision)) ||
              player.subCategory || player.division || player.belt || 'Standard Open';

            list.push({
              ...player,
              subCategory: specificSub,
              division: specificSub,
              selectedSubcategory: specificSub,
              categoryName: (matchedCat && (matchedCat.categoryName || matchedCat.name)) || categoryName,
              teamName,
              coachName,
              coachPhone,
              paymentStatus: pStatus,
            });
          }
        }
      });
    });

    return list;
  };

  // Enhanced Verify Payment Handler with Custom Editable Amount
  const handleVerifyPayment = async (
    registrationOrId: any,
    status: 'approved' | 'rejected',
    customAmountOverride?: number
  ) => {
    const registrationId = typeof registrationOrId === 'string' ? registrationOrId : getRegId(registrationOrId);

    if (!registrationId || registrationId === 'undefined' || registrationId === 'null') {
      showNotice('Registration ID not found. Please refresh the page and try again.', 'error');
      return;
    }

    try {
      const finalAmount =
        customAmountOverride !== undefined && !isNaN(customAmountOverride)
          ? Number(customAmountOverride)
          : Number(editingPaymentAmount);

      const bodyPayload = {
        id: registrationId,
        _id: registrationId,
        registrationId,
        status,
        registrationStatus: status,
        customAmount: finalAmount,
        totalAmountPaid: finalAmount,
        totalAmountDue: finalAmount,
      };

      try {
        await api.put(`/portal/registrations/${registrationId}/payment-status`, bodyPayload);
      } catch (ep1) {
        try {
          await api.put(`/admin/registrations/${registrationId}/status`, bodyPayload);
        } catch (ep2) {
          try {
            await api.patch(`/admin/registrations/${registrationId}/status`, bodyPayload);
          } catch (ep3) {
            await api.put(`/admin/registrations/${registrationId}/verify-payment`, bodyPayload);
          }
        }
      }

      setRegistrations((prev) =>
        prev.map((r) =>
          getRegId(r) === registrationId
            ? {
                ...r,
                registrationStatus: status,
                status: status,
                paymentStatus: status === 'approved' ? 'Paid' : 'Rejected',
                totalAmountPaid: finalAmount,
                totalAmountDue: finalAmount,
                remainingBalance: 0,
              }
            : r
        )
      );

      if (selectedPaymentProof && getRegId(selectedPaymentProof) === registrationId) {
        setSelectedPaymentProof((prev: any) => ({
          ...prev,
          registrationStatus: status,
          status,
          totalAmountPaid: finalAmount,
          totalAmountDue: finalAmount,
        }));
      }

      if (
        inspectReg &&
        (getRegId(inspectReg) === registrationId ||
          inspectReg.batches?.some((b: any) => getRegId(b) === registrationId))
      ) {
        setInspectReg((prev: any) => {
          if (!prev) return null;
          const updatedBatches = (prev.batches || []).map((b: any) =>
            getRegId(b) === registrationId
              ? {
                  ...b,
                  registrationStatus: status,
                  status,
                  paymentStatus: status === 'approved' ? 'Paid' : 'Rejected',
                }
              : b
          );
          const anyUnder = updatedBatches.some((b: any) => {
            const st = (b.registrationStatus || b.status || '').toLowerCase();
            return st === 'under_review' || st === 'pending_payment' || st === 'pending';
          });
          const allApp =
            updatedBatches.length > 0 &&
            updatedBatches.every((b: any) => (b.registrationStatus || b.status) === 'approved');
          const allRej =
            updatedBatches.length > 0 &&
            updatedBatches.every((b: any) => (b.registrationStatus || b.status) === 'rejected');
          const newStatus = anyUnder
            ? 'under_review'
            : allApp
            ? 'approved'
            : allRej
            ? 'rejected'
            : status;

          return {
            ...prev,
            registrationStatus: newStatus,
            status: newStatus,
            batches: updatedBatches,
            paymentSlips: (prev.paymentSlips || []).map((s: any) =>
              s.batchId === registrationId ? { ...s, status } : s
            ),
          };
        });
      }

      setSelectedPaymentProof(null);
      await fetchAdminData();
      const isApproved = status === 'approved';
      showNotice(
        isApproved
          ? `Payment successfully APPROVED with amount: PKR ${Number(finalAmount).toLocaleString()}!`
          : `Payment batch has been REJECTED.`,
        isApproved ? 'success' : 'reject',
        isApproved ? 'Payment Approved' : 'Payment Rejected'
      );
    } catch (err: any) {
      console.error('Verify Payment Error:', err);
      showNotice(err.response?.data?.message || 'Payment verification failed.', 'error', 'Verification Failed');
    }
  };

  // Compile all payment slips across batches for selectedPaymentProof
  const selectedPaymentSlips = useMemo(() => {
    if (!selectedPaymentProof) return [];
    if (Array.isArray(selectedPaymentProof.paymentSlips) && selectedPaymentProof.paymentSlips.length > 0) {
      return selectedPaymentProof.paymentSlips;
    }
    if (Array.isArray(selectedPaymentProof.batches) && selectedPaymentProof.batches.length > 0) {
      const list: any[] = [];
      selectedPaymentProof.batches.forEach((b: any, bIdx: number) => {
        const bNum = bIdx + 1;
        const bId = getRegId(b);
        const sUrl =
          b.paymentSlipUrl ||
          b.paymentProofUrl ||
          b.slipUrl ||
          b.receiptUrl ||
          b.proofUrl ||
          b.paymentProof ||
          b.paymentSlip ||
          '';
        list.push({
          batchId: bId,
          batchNumber: bNum,
          transactionId: b.transactionId || `TX-BATCH-${bNum}`,
          paymentMethod: b.paymentMethod || 'Bank Transfer',
          paymentDate: b.paymentDate || b.createdAt,
          amountPaid: Number(b.totalAmountPaid !== undefined ? b.totalAmountPaid : (b.totalAmountDue || 0)),
          amountDue: Number(b.totalAmountDue || 0),
          remainingBalance: Number(b.remainingBalance || 0),
          slipUrl: sUrl,
          status: b.registrationStatus || b.status || 'under_review',
          registration: b,
        });
        if (b.remainingSlipUrl || b.remainingPaymentSlipUrl) {
          list.push({
            batchId: bId,
            batchNumber: bNum,
            transactionId: b.remainingTransactionId || `REM-${bNum}`,
            paymentMethod: b.paymentMethod || 'Bank Transfer',
            paymentDate: b.remainingPaymentDate || b.updatedAt,
            amountPaid: Number(b.remainingBalance || 0),
            amountDue: Number(b.remainingBalance || 0),
            remainingBalance: 0,
            slipUrl: b.remainingSlipUrl || b.remainingPaymentSlipUrl,
            status: b.registrationStatus || b.status || 'under_review',
            registration: b,
          });
        }
      });
      return list;
    }
    const sUrl =
      selectedPaymentProof.paymentSlipUrl ||
      selectedPaymentProof.paymentProofUrl ||
      selectedPaymentProof.slipUrl ||
      selectedPaymentProof.receiptUrl ||
      selectedPaymentProof.proofUrl ||
      selectedPaymentProof.paymentProof ||
      selectedPaymentProof.paymentSlip ||
      '';
    const singleList: any[] = [
      {
        batchId: getRegId(selectedPaymentProof),
        batchNumber: 1,
        transactionId: selectedPaymentProof.transactionId || 'N/A',
        paymentMethod: selectedPaymentProof.paymentMethod || 'Bank Transfer',
        paymentDate: selectedPaymentProof.paymentDate || selectedPaymentProof.createdAt,
        amountPaid: Number(
          selectedPaymentProof.totalAmountPaid !== undefined
            ? selectedPaymentProof.totalAmountPaid
            : (selectedPaymentProof.totalAmountDue || 0)
        ),
        amountDue: Number(selectedPaymentProof.totalAmountDue || 0),
        remainingBalance: Number(selectedPaymentProof.remainingBalance || 0),
        slipUrl: sUrl,
        status: selectedPaymentProof.registrationStatus || selectedPaymentProof.status || 'under_review',
        registration: selectedPaymentProof,
      },
    ];
    if (selectedPaymentProof.remainingSlipUrl || selectedPaymentProof.remainingPaymentSlipUrl) {
      singleList.push({
        batchId: getRegId(selectedPaymentProof),
        batchNumber: 1,
        transactionId: selectedPaymentProof.remainingTransactionId || `REM-2`,
        paymentMethod: selectedPaymentProof.paymentMethod || 'Bank Transfer',
        paymentDate: selectedPaymentProof.remainingPaymentDate || selectedPaymentProof.updatedAt,
        amountPaid: Number(selectedPaymentProof.remainingBalance || 0),
        amountDue: Number(selectedPaymentProof.remainingBalance || 0),
        remainingBalance: 0,
        slipUrl: selectedPaymentProof.remainingSlipUrl || selectedPaymentProof.remainingPaymentSlipUrl,
        status: selectedPaymentProof.registrationStatus || selectedPaymentProof.status || 'under_review',
        registration: selectedPaymentProof,
      });
    }
    return singleList;
  }, [selectedPaymentProof]);

  // Sync editable fees when selectedPaymentProof opens
  useEffect(() => {
    if (selectedPaymentProof) {
      const map: Record<string, number> = {};
      selectedPaymentSlips.forEach((s: any, idx: number) => {
        const key = s.batchId ? `${s.batchId}_${idx}` : `slip_${idx}`;
        map[key] = Number(s.amountPaid !== undefined ? s.amountPaid : (s.amountDue || 0));
      });
      setPerSlipAmounts(map);
      setActiveSlipTab('all');
    }
  }, [selectedPaymentProof, selectedPaymentSlips]);

  // Dynamic sum of all edited slips
  const totalVerifiedModalAmount = useMemo(() => {
    if (selectedPaymentSlips.length === 0) return Number(editingPaymentAmount) || 0;
    let sum = 0;
    selectedPaymentSlips.forEach((s: any, idx: number) => {
      const key = s.batchId ? `${s.batchId}_${idx}` : `slip_${idx}`;
      const val = perSlipAmounts[key];
      sum += val !== undefined ? Number(val) : Number(s.amountPaid || s.amountDue || 0);
    });
    return sum;
  }, [selectedPaymentSlips, perSlipAmounts, editingPaymentAmount]);

  // Handler to approve all slips and batches in a consolidated team
  const handleVerifyAllSlips = async (status: 'approved' | 'rejected') => {
    if (!selectedPaymentProof) return;
    try {
      if (selectedPaymentSlips.length === 0) {
        await handleVerifyPayment(getRegId(selectedPaymentProof), status, Number(editingPaymentAmount));
        return;
      }

      const processedBatchIds = new Set<string>();
      for (let idx = 0; idx < selectedPaymentSlips.length; idx++) {
        const s = selectedPaymentSlips[idx];
        const bId = s.batchId || getRegId(selectedPaymentProof);
        if (!bId || processedBatchIds.has(bId)) continue;
        processedBatchIds.add(bId);

        const key = s.batchId ? `${s.batchId}_${idx}` : `slip_${idx}`;
        const slipAmt = perSlipAmounts[key] !== undefined ? perSlipAmounts[key] : (s.amountPaid || s.amountDue || 0);

        const bodyPayload = {
          id: bId,
          _id: bId,
          registrationId: bId,
          status,
          registrationStatus: status,
          customAmount: slipAmt,
          totalAmountPaid: slipAmt,
          totalAmountDue: slipAmt,
        };

        try {
          await api.put(`/portal/registrations/${bId}/payment-status`, bodyPayload);
        } catch (e1) {
          try {
            await api.put(`/admin/registrations/${bId}/status`, bodyPayload);
          } catch (e2) {}
        }
      }

      setSelectedPaymentProof(null);
      await fetchAdminData();
      const isApproved = status === 'approved';
      showNotice(
        isApproved
          ? `All of this team's receipts and batches have been approved.`
          : `All of this team's receipts and batches have been rejected.`,
        isApproved ? 'success' : 'reject',
        isApproved ? 'All Batches Approved' : 'All Batches Rejected'
      );
    } catch (err: any) {
      showNotice(err.message || 'Could not verify the payment. Please try again.', 'error', 'Error');
    }
  };

  const handlePrintSlip = () => {
    const wrapper = document.getElementById('printable-slip-wrapper');
    if (wrapper) wrapper.scrollTop = 0;
    window.scrollTo(0, 0);
    setTimeout(() => window.print(), 150);
  };

  const handleAddCategoryToModal = () => {
    if (!newCatName.trim()) {
      showNotice('Please enter a category name first.', 'error');
      return;
    }
    setModalCategories([
      ...modalCategories,
      {
        name: newCatName.trim(),
        baseFee: Number(newCatFee) || 0,
        lateFee: Number(newCatLateFee) || 0,
        baseFeeUSD: Number(newCatFeeUSD) || 20,
        lateFeeUSD: Number(newCatLateFeeUSD) || 0,
        subcategories: newCatSubs.trim() || 'Open Division',
      },
    ]);
    setNewCatName('');
    setNewCatFee(0);
    setNewCatLateFee(0);
    setNewCatFeeUSD(20);
    setNewCatLateFeeUSD(5);
    setNewCatSubs('');
  };

  const handleCreateSingleCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCatEvent) return;
    try {
      const subcats = singleCatForm.subcategories.split(',').map((s) => s.trim()).filter(Boolean);
      const catPayload = {
        eventId: selectedCatEvent._id,
        event: selectedCatEvent._id,
        tournamentId: selectedCatEvent._id,
        name: singleCatForm.name.trim(),
        baseFee: Number(singleCatForm.baseFee) || 0,
        fee: Number(singleCatForm.baseFee) || 0,
        lateFee: Number(singleCatForm.lateFee) || 0,
        baseFeeUSD: Number(singleCatForm.baseFeeUSD) || 20,
        lateFeeUSD: Number(singleCatForm.lateFeeUSD) || 0,
        subcategories: subcats.length > 0 ? subcats : ['Open Division'],
        status: 'active',
      };

      let createdCat: any = null;
      try {
        const res = await api.post('/categories', catPayload);
        createdCat = res.data?.data || res.data;
      } catch (err1) {
        try {
          const res = await api.post(`/events/${selectedCatEvent._id}/categories`, catPayload);
          createdCat = res.data?.data || res.data;
        } catch (err2) {
          const res = await api.post('/admin/categories', catPayload);
          createdCat = res.data?.data || res.data;
        }
      }

      setShowAddSingleCategoryModal(false);
      setSingleCatForm({ name: '', baseFee: 0, lateFee: 0, baseFeeUSD: 20, lateFeeUSD: 5, subcategories: '' });
      if (createdCat && createdCat._id) {
        setCategories((prev) => [...prev, createdCat]);
      }
      fetchAdminData();
      showNotice('Category added successfully to tournament.', 'success');
    } catch (err: any) {
      showNotice(err.response?.data?.message || 'Failed to add category.', 'error');
    }
  };

  // ---------- RESULTS: scoring, medals, pools ----------
  const upsertResultInState = (saved: any) => {
    if (!saved?._id) return;
    setResults((prev) => {
      const exists = prev.some((r) => String(r._id) === String(saved._id));
      const updated = exists
        ? prev.map((r) => (String(r._id) === String(saved._id) ? { ...r, ...saved } : r))
        : [...prev, saved];
      localStorage.setItem('tlp_official_results', JSON.stringify(updated));
      return updated;
    });
  };

  const getSlotResult = (eventId: string, row: DivisionSlotRow) =>
    findSlotResult(results, {
      eventId,
      registrationId: row.registrationId,
      athleteId: row.athleteId,
      playerName: row.playerName,
      teamName: row.teamName,
      categoryId: row.categoryId,
      categoryName: row.categoryName,
      categoryIndex: row.categoryIndex,
      subCategory: row.subCategory,
    });

  const rowToScoringSlot = (eventId: string, row: DivisionSlotRow): ScoringSlot => ({
    eventId,
    registrationId: row.registrationId,
    athleteId: row.athleteId,
    athleteIndex: row.athleteIndex,
    playerName: row.playerName,
    teamName: row.teamName,
    categoryId: row.categoryId,
    categoryName: row.categoryName,
    categoryIndex: row.categoryIndex,
    subCategory: row.subCategory,
    pool: row.pool,
  });

  const openResultCard = (event: any, result: any, fallback?: Partial<ResultCardData>) => {
    setResultCardData({
      resultId: result?._id,
      eventTitle: event?.title || result?.eventId?.title || 'Tournament',
      eventDate: event?.eventDate || result?.eventId?.eventDate || null,
      athleteName: result?.playerName || fallback?.athleteName || '',
      teamName: result?.teamName || fallback?.teamName,
      categoryName: result?.categoryName || fallback?.categoryName,
      subCategory: result?.subCategory || fallback?.subCategory,
      pool: result?.pool ?? fallback?.pool ?? null,
      score: result?.score,
      position: result?.position,
      isPublished: Boolean(result?.isPublished),
    });
  };

  const openPoolResultCard = (
    event: any,
    category: any,
    subCategory: string,
    divisionRows: DivisionSlotRow[],
    targetPool: PoolFilter
  ) => {
    const eventId = String(event?._id || event?.id || '');
    const entries = filterRowsByPool(divisionRows, targetPool).map((row) => {
      const result = getSlotResult(eventId, row);
      const reg = registrations.find((r) => getRegId(r) === row.registrationId);
      const athlete = getAthletes(reg)[row.athleteIndex];
      return {
        athleteId: row.athleteId,
        playerName: row.playerName,
        teamName: row.teamName,
        country: athlete?.country || reg?.country || reg?.teamCountry || '',
        city: athlete?.city || reg?.city || '',
        isInternational: isInternationalReg(reg),
        position: result?.position,
        score: result?.score,
      };
    });

    setPoolCardSeed({
      eventId,
      eventTitle: event?.title || 'Tournament',
      categoryId: String(category?._id || ''),
      categoryName: category?.name || '',
      subCategory,
      pool: typeof targetPool === 'number' ? targetPool : null,
      ...pickWinners(entries),
    });
  };

  /** Saved cards of the open tournament that belong to one category folder. */
  const savedCardsOf = (category: any) => cardsInCategory(savedCards.cards, category, resultEventCategories);
  const resultEventCategories = categories.filter(
    (c) => getEntityEventId(c) === String(selectedResultEvent?._id || selectedResultEvent?.id)
  );

  // Result folders also match through their saved cards, whose winners may not be registered athletes.
  const visibleResultCategories = resultEventCategories.filter(
    (cat) => folderSearch.category(cat) || savedCardsOf(cat).some(search.card)
  );
  const resultDivisionMatches = (division: string) =>
    folderSearch.division(selectedResultCategory, division) ||
    cardsInDivision(savedCardsOf(selectedResultCategory), selectedResultCategory, division).some(search.card);
  const resultCategoryHasMatches =
    selectedResultCategory &&
    (folderSearch.category(selectedResultCategory) || savedCardsOf(selectedResultCategory).some(search.card));
  const leaveResultFolder = () => {
    setSelectedResultEvent(null);
    setSelectedResultCategory(null);
    setSelectedResultSubcategory(null);
  };

  const openSavedCard = (card: SavedResultCard) =>
    setPoolCardSeed({
      eventId: String(selectedResultEvent?._id || selectedResultEvent?.id),
      eventTitle: selectedResultEvent?.title || 'Tournament',
      categoryId: card.categoryId || '',
      categoryName: card.categoryName,
      subCategory: card.subCategory,
      pool: card.pool ?? null,
      // The editor loads the winners from the saved card itself.
      winners: {},
      leftOut: [],
    });

  const handleToggleResult = async (id: string, explicitState?: boolean) => {
    try {
      const res = await api.put(
        `/admin/results/${id}/toggle-publish`,
        explicitState === undefined ? {} : { isPublished: explicitState }
      );
      if (res.data?.data) upsertResultInState(res.data.data);
      return true;
    } catch (err: any) {
      showNotice(err.response?.data?.message || 'Could not change result visibility.', 'error');
      return false;
    }
  };

  const handleBulkPublishSubcategoryResults = async (publishState: boolean, rowsInView: DivisionSlotRow[]) => {
    const evId = String(selectedResultEvent?._id || '');
    const matchingResults = rowsInView
      .map((row) => getSlotResult(evId, row))
      .filter((r, i, arr) => r && arr.findIndex((x) => x && String(x._id) === String(r._id)) === i);

    if (matchingResults.length === 0) {
      showNotice('Save scores or medals for these athletes first.', 'error');
      return;
    }

    let changed = 0;
    for (const rs of matchingResults) {
      if (Boolean(rs.isPublished) !== publishState && (await handleToggleResult(String(rs._id), publishState))) changed++;
    }

    showNotice(
      publishState
        ? `${changed} result(s) published. Everything in view is now public (live).`
        : `${changed} result(s) set to private. Everything in view is now a draft.`,
      'success'
    );
  };

  const runPoolSplit = async (event: any, category: any, subName: string, poolCount: number) => {
    const eventId = String(event?._id || event?.id || '');
    const rows = buildDivisionSlotRows(registrations, categories, eventId, category, subName);
    if (rows.length === 0) {
      showNotice('No athletes are registered in this division.', 'error');
      return;
    }
    setPoolBusy(true);
    try {
      const res = await api.post('/admin/pools/auto-split', {
        eventId,
        categoryId: category?._id,
        categoryName: category?.name,
        subCategory: subName,
        poolCount,
        slots: rows.map(slotPayload),
      });
      await fetchAdminData(true);
      showNotice(res.data?.message || 'Pools updated.', 'success');
    } catch (err: any) {
      showNotice(err.response?.data?.message || 'Could not split this division into pools.', 'error');
    } finally {
      setPoolBusy(false);
    }
  };

  const runPoolAssign = async (eventId: string, row: DivisionSlotRow, pool: number | null) => {
    setPoolBusy(true);
    try {
      const res = await api.put('/admin/pools/assign', { eventId, ...slotPayload(row), pool });
      await fetchAdminData(true);
      showNotice(res.data?.message || 'Pool updated.', 'success');
    } catch (err: any) {
      showNotice(err.response?.data?.message || 'Could not move this athlete.', 'error');
    } finally {
      setPoolBusy(false);
    }
  };

  const runRankPool = async (eventId: string, rows: DivisionSlotRow[], label: string) => {
    const resultIds = rows
      .map((row) => getSlotResult(eventId, row)?._id)
      .filter(Boolean)
      .map(String);
    if (resultIds.length === 0) {
      showNotice(`Save scores for the athletes in ${label} first.`, 'error');
      return;
    }
    setPoolBusy(true);
    try {
      const res = await api.post('/admin/results/rank-pool', { eventId, resultIds: Array.from(new Set(resultIds)) });
      (res.data?.data || []).forEach(upsertResultInState);
      const ties = Array.isArray(res.data?.ties) ? res.data.ties : [];
      const unscored = Number(res.data?.unscored || 0);
      const extra = [
        ties.length > 0 ? `Tie on ${ties.map((t: any) => `${t.score} (${t.players.join(' & ')})`).join(', ')}: check the order.` : '',
        unscored > 0 ? `${unscored} athlete(s) without a score were left unchanged.` : '',
      ]
        .filter(Boolean)
        .join(' ');
      showNotice(`${res.data?.message || 'Medals awarded.'} ${extra}`.trim(), ties.length > 0 ? 'info' : 'success');
    } catch (err: any) {
      showNotice(err.response?.data?.message || 'Could not award medals for this pool.', 'error');
    } finally {
      setPoolBusy(false);
    }
  };

  const handleOpenEditEvent = (ev: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingEventId(ev._id);
    setEditEventForm({
      title: ev.title || '',
      description: ev.description || '',
      eventType: ev.eventType || 'online',
      eventDate: ev.eventDate ? new Date(ev.eventDate).toISOString().split('T')[0] : '',
      standardDeadline: ev.standardDeadline ? new Date(ev.standardDeadline).toISOString().split('T')[0] : (ev.registrationDeadline ? new Date(ev.registrationDeadline).toISOString().split('T')[0] : ''),
      lateFeeStartDate: ev.lateFeeStartDate ? new Date(ev.lateFeeStartDate).toISOString().split('T')[0] : '',
      registrationDeadline: ev.registrationDeadline ? new Date(ev.registrationDeadline).toISOString().split('T')[0] : '',
      lateFee: ev.lateFee || 0,
      ruleBookType: ev.ruleBookPdfUrl ? 'pdf' : 'text',
      ruleBookText: ev.ruleBookText || '',
      status: ev.status || 'upcoming',
      existingCoverUrl: ev.coverImageUrl || '',
      existingPdfUrl: ev.ruleBookPdfUrl || '',
      bankName: ev.bankName || ev.bankDetails?.bankName || '',
      accountTitle: ev.accountTitle || ev.bankDetails?.accountTitle || '',
      accountNumber: ev.accountNumber || ev.bankDetails?.accountNumber || '',
      iban: ev.iban || ev.bankDetails?.iban || '',
      videoSubmissionsOpen: Boolean(ev.videoSubmissionsOpen || ev.isVideoUnlocked || false),
    });

    const eventCats = categories.filter((c) => {
      const cEvId = c.eventId?._id ? c.eventId._id.toString() : c.eventId?.toString();
      return cEvId === ev._id.toString();
    });

    setEditCategories(
      eventCats.map((c) => ({
        _id: c._id,
        name: c.name,
        baseFee: Number(c.fee ?? c.baseFee ?? 0),
        lateFee: c.lateFee || 0,
        baseFeeUSD: c.baseFeeUSD ?? 20,
        lateFeeUSD: c.lateFeeUSD ?? 5,
        subcategories: Array.isArray(c.subcategories)
          ? c.subcategories.map((s: any) => (typeof s === 'string' ? s : s.name || s.title || '')).join(', ')
          : (c.subcategories || ''),
      }))
    );

    setEditCoverFile(null);
    setEditRuleBookPdfFile(null);
    setEditingCatIndex(null);
    setNewEditCatName('');
    setNewEditCatFee(0);
    setNewEditCatLateFee(0);
    setNewEditCatFeeUSD(20);
    setNewEditCatLateFeeUSD(5);
    setNewEditCatSubs('');
    setShowEditEventModal(true);
  };

  const handleStartEditCategoryInModal = (index: number) => {
    const cat = editCategories[index];
    if (!cat) return;
    setEditingCatIndex(index);
    setNewEditCatName(cat.name || '');
    setNewEditCatFee(Number(cat.baseFee ?? 0));
    setNewEditCatLateFee(cat.lateFee || 0);
    setNewEditCatFeeUSD(cat.baseFeeUSD ?? 20);
    setNewEditCatLateFeeUSD(cat.lateFeeUSD ?? 5);
    setNewEditCatSubs(cat.subcategories || '');
  };

  const handleSaveCategoryInEditModal = () => {
    if (editingCatIndex === null || !editCategories[editingCatIndex]) return;
    if (!newEditCatName.trim()) {
      showNotice('Please enter a category name.', 'error');
      return;
    }
    const updated = [...editCategories];
    updated[editingCatIndex] = {
      ...updated[editingCatIndex],
      name: newEditCatName.trim(),
      baseFee: Number(newEditCatFee) || 0,
      lateFee: Number(newEditCatLateFee) || 0,
      baseFeeUSD: Number(newEditCatFeeUSD) || 20,
      lateFeeUSD: Number(newEditCatLateFeeUSD) || 0,
      subcategories: newEditCatSubs.trim() || 'Open Division',
    };
    setEditCategories(updated);
    setEditingCatIndex(null);
    setNewEditCatName('');
    setNewEditCatFee(0);
    setNewEditCatLateFee(0);
    setNewEditCatFeeUSD(20);
    setNewEditCatLateFeeUSD(5);
    setNewEditCatSubs('');
    showNotice('Category updated.', 'success');
  };

  const handleCancelCategoryInEditModal = () => {
    setEditingCatIndex(null);
    setNewEditCatName('');
    setNewEditCatFee(0);
    setNewEditCatLateFee(0);
    setNewEditCatFeeUSD(20);
    setNewEditCatLateFeeUSD(5);
    setNewEditCatSubs('');
  };

  const handleAddCategoryInEditModal = () => {
    if (!newEditCatName.trim()) {
      showNotice('Please enter a category name.', 'error');
      return;
    }
    setEditCategories([
      ...editCategories,
      {
        name: newEditCatName.trim(),
        baseFee: Number(newEditCatFee) || 0,
        lateFee: Number(newEditCatLateFee) || 0,
        baseFeeUSD: Number(newEditCatFeeUSD) || 20,
        lateFeeUSD: Number(newEditCatLateFeeUSD) || 0,
        subcategories: newEditCatSubs.trim() || 'Open Division',
      },
    ]);
    setNewEditCatName('');
    setNewEditCatFee(0);
    setNewEditCatLateFee(0);
    setNewEditCatFeeUSD(20);
    setNewEditCatLateFeeUSD(5);
    setNewEditCatSubs('');
  };

  const handleRemoveCategoryInEditModal = (index: number) => {
    if (editingCatIndex === index) {
      handleCancelCategoryInEditModal();
    } else if (editingCatIndex !== null && editingCatIndex > index) {
      setEditingCatIndex(editingCatIndex - 1);
    }
    setEditCategories(editCategories.filter((_, i) => i !== index));
  };

  const handleUpdateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEventId) return;
    setEditUpdating(true);
    try {
      let coverImageUrl = editEventForm.existingCoverUrl;
      let ruleBookPdfUrl = editEventForm.existingPdfUrl;

      if (editCoverFile) {
        setPublishStatusText('Uploading updated cover banner...');
        const res: any = await uploadDirectToCloudinary({ file: editCoverFile, uploadType: 'Cover' });
        coverImageUrl = res?.secure_url || res?.url || '';
      }

      if (editEventForm.ruleBookType === 'pdf' && editRuleBookPdfFile) {
        setPublishStatusText('Uploading updated rulebook PDF...');
        const res: any = await uploadDirectToCloudinary({ file: editRuleBookPdfFile, uploadType: 'RuleBook' });
        ruleBookPdfUrl = res?.secure_url || res?.url || '';
      }

      setPublishStatusText('Saving tournament & category updates...');

      const eventPayload = {
        title: editEventForm.title,
        description: editEventForm.description,
        coverImageUrl,
        ruleBookPdfUrl: editEventForm.ruleBookType === 'pdf' ? ruleBookPdfUrl : '',
        ruleBookText: editEventForm.ruleBookType === 'text' ? editEventForm.ruleBookText : '',
        eventType: editEventForm.eventType,
        eventDate: editEventForm.eventDate,
        standardDeadline: editEventForm.standardDeadline,
        lateFeeStartDate: editEventForm.lateFeeStartDate,
        registrationDeadline: editEventForm.registrationDeadline || editEventForm.standardDeadline,
        lateFee: Number(editEventForm.lateFee) || 0,
        bankName: editEventForm.bankName,
        accountTitle: editEventForm.accountTitle,
        accountNumber: editEventForm.accountNumber,
        iban: editEventForm.iban,
        bankDetails: {
          bankName: editEventForm.bankName,
          accountTitle: editEventForm.accountTitle,
          accountNumber: editEventForm.accountNumber,
          iban: editEventForm.iban,
        },
        status: editEventForm.status,
        videoSubmissionsOpen: editEventForm.videoSubmissionsOpen,
        isVideoUnlocked: editEventForm.videoSubmissionsOpen,
        categories: editCategories,
      };

      let updateSucceeded = false;

      // 1. Primary Attempt: PUT /events/:id
      try {
        await api.put(`/events/${editingEventId}`, eventPayload);
        updateSucceeded = true;
      } catch (primaryErr: any) {
        console.warn('Primary PUT /events/:id failed:', primaryErr?.response?.status, primaryErr?.message);

        // 2. Secondary Attempt: PUT /admin/events/:id
        try {
          await api.put(`/admin/events/${editingEventId}`, eventPayload);
          updateSucceeded = true;
        } catch (adminErr: any) {
          console.warn('Secondary PUT /admin/events/:id failed:', adminErr?.response?.status, adminErr?.message);
        }
      }

      // 3. Fallback: If event endpoint returned 403 or failed, update categories individually
      if (!updateSucceeded) {
        setPublishStatusText('Saving categories directly...');

        const categoryPromises = editCategories.map(async (cat) => {
          const subcats = Array.isArray(cat.subcategories)
            ? cat.subcategories
            : String(cat.subcategories || '')
                .split(',')
                .map((s: string) => s.trim())
                .filter(Boolean);

          const catBody = {
            eventId: editingEventId,
            event: editingEventId,
            name: (cat.name || 'Category').trim(),
            baseFee: Number(cat.baseFee) || 0,
            fee: Number(cat.baseFee) || 0,
            lateFee: Number(cat.lateFee) || 0,
            baseFeeUSD: Number(cat.baseFeeUSD) || 20,
            lateFeeUSD: Number(cat.lateFeeUSD) || 5,
            subcategories: subcats.length > 0 ? subcats : ['white', 'blue', 'green'],
            status: 'active',
          };

          if (cat._id) {
            return api.put(`/categories/${cat._id}`, catBody);
          } else {
            return api.post('/categories', catBody);
          }
        });

        await Promise.allSettled(categoryPromises);

        // Try status update if possible
        try {
          await api.put(`/events/${editingEventId}/status`, { status: editEventForm.status });
        } catch (_) {}
      }

      setShowEditEventModal(false);
      setEditingCatIndex(null);
      setEditingEventId(null);
      if (selectedEventStats && selectedEventStats._id === editingEventId) setSelectedEventStats(null);
      fetchAdminData();
      showNotice('Tournament and categories updated successfully!', 'success');
    } catch (err: any) {
      showNotice(err.response?.data?.message || 'Failed to update tournament.', 'error');
    } finally {
      setEditUpdating(false);
      setPublishStatusText('');
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setEventPublishing(true);
    try {
      let coverImageUrl = '';
      let ruleBookPdfUrl = '';

      if (coverFile) {
        setPublishStatusText('Uploading cover banner...');
        const res: any = await uploadDirectToCloudinary({ file: coverFile, uploadType: 'Cover' });
        coverImageUrl = res?.secure_url || res?.url || '';
      }

      if (eventForm.ruleBookType === 'pdf' && ruleBookPdfFile) {
        setPublishStatusText('Uploading rulebook PDF...');
        const res: any = await uploadDirectToCloudinary({ file: ruleBookPdfFile, uploadType: 'RuleBook' });
        ruleBookPdfUrl = res?.secure_url || res?.url || '';
      }

      setPublishStatusText('Saving tournament records and categories...');
      await api.post('/events', {
        title: eventForm.title,
        description: eventForm.description,
        coverImageUrl,
        ruleBookPdfUrl: eventForm.ruleBookType === 'pdf' ? ruleBookPdfUrl : '',
        ruleBookText: eventForm.ruleBookType === 'text' ? eventForm.ruleBookText : '',
        eventType: eventForm.eventType,
        eventDate: eventForm.eventDate,
        standardDeadline: eventForm.standardDeadline,
        lateFeeStartDate: eventForm.lateFeeStartDate,
        registrationDeadline: eventForm.registrationDeadline || eventForm.standardDeadline,
        lateFee: Number(eventForm.lateFee) || 0,
        bankName: eventForm.bankName,
        accountTitle: eventForm.accountTitle,
        accountNumber: eventForm.accountNumber,
        iban: eventForm.iban,
        bankDetails: {
          bankName: eventForm.bankName,
          accountTitle: eventForm.accountTitle,
          accountNumber: eventForm.accountNumber,
          iban: eventForm.iban,
        },
        categories: modalCategories,
      });

      setShowCreateEventModal(false);
      setEventForm({
        title: '', description: '', eventType: 'online', eventDate: '',
        standardDeadline: '', lateFeeStartDate: '', registrationDeadline: '',
        lateFee: 500, ruleBookType: 'text' as 'text' | 'pdf', ruleBookText: '',
        bankName: '', accountTitle: '', accountNumber: '', iban: ''
      });
      setCoverFile(null);
      setRuleBookPdfFile(null);
      fetchAdminData();
      showNotice('Tournament published successfully!', 'success');
    } catch (err: any) {
      showNotice(err.response?.data?.message || err.message || 'Failed to create event.', 'error');
    } finally {
      setEventPublishing(false);
      setPublishStatusText('');
    }
  };

  const handleExecuteConfirmedAction = async () => {
    if (!inlineConfirmation) return;
    try {
      if (inlineConfirmation.actionType === 'delete_event') {
        await api.delete(`/events/${inlineConfirmation.id}`);
        setSelectedEventStats(null);
        showNotice(`Tournament "${inlineConfirmation.title}" deleted successfully.`, 'success');
      } else if (inlineConfirmation.actionType === 'delete_category') {
        await api.delete(`/categories/${inlineConfirmation.id}`);
        showNotice(`Category "${inlineConfirmation.title}" deleted successfully.`, 'success');
      } else if (inlineConfirmation.actionType === 'verify_payment') {
        const status = inlineConfirmation.meta?.status || 'approved';
        await handleVerifyPayment(inlineConfirmation.id, status);
      } else if (inlineConfirmation.actionType === 'delete_user') {
        try {
          await api.delete(`/admin/users/${inlineConfirmation.id}`);
        } catch (e1) {
          try {
            await api.delete(`/users/${inlineConfirmation.id}`);
          } catch (e2) {}
        }
        setUsersList((prev) => prev.filter((u) => (u._id || u.id) !== inlineConfirmation.id));
        showNotice(`User "${inlineConfirmation.title}" deleted successfully.`, 'success');
      }
      fetchAdminData();
    } catch (err: any) {
      showNotice(err.response?.data?.message || 'Operation failed.', 'error');
    } finally {
      setInlineConfirmation(null);
    }
  };

  const handleChangeEventStatus = async (id: string, status: string) => {
    try {
      await api.put(`/events/${id}/status`, { status });
      setEvents((prev) => prev.map((e) => (e._id === id ? { ...e, status } : e)));
      if (selectedEventStats && selectedEventStats._id === id) {
        setSelectedEventStats({ ...selectedEventStats, status });
      }
      showNotice(`Tournament status updated to ${status.toUpperCase()}.`, 'success');
    } catch (err: any) {
      showNotice('Failed to update status.', 'error');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem('tlp_platform_settings', JSON.stringify(settingsForm));
      try {
        await api.put('/admin/settings', settingsForm);
      } catch (apiErr) {}
      setSettingsSaved(true);
      showNotice('Platform settings saved successfully!', 'success');
      setTimeout(() => setSettingsSaved(false), 3000);
    } catch (err) {
      showNotice('Failed to update settings.', 'error');
    }
  };

  const exportCategoryWiseCSV = (targetEvent: any, eventRegs: any[]) => {
    const headers = [
      'Category Name', 'Subcategory / Division', 'Team Name', 'Team Head',
      'Contact Phone', 'Athlete Name', 'Weight Category', 'Payment Option',
      'Fee Due (PKR)', 'Fee Paid (PKR)', 'Status'
    ];
    const rows: string[][] = [];
    const flatAthletes: any[] = [];

    eventRegs.forEach((reg) => {
      const tName = reg.teamName || reg.teamId?.teamName || 'Team';
      const tHead = reg.coachName || reg.teamHead?.name || reg.teamId?.teamHeadName || 'Coach';
      const phone = reg.coachPhone || reg.phone || reg.teamId?.contactPhone || '—';
      const payType = 'Full Payment';
      const due = reg.remainingBalance || 0;
      const paid = reg.totalAmountPaid || 0;
      const st = reg.registrationStatus || 'under_review';

      getAthletes(reg).forEach((player: any) => {
        const rawCats = (player.selectedCategories && player.selectedCategories.length > 0)
          ? player.selectedCategories
          : [{ categoryName: player.categoryName || 'General', selectedSubcategory: player.subCategory || player.division || 'Open' }];

        rawCats.forEach((cat: any) => {
          flatAthletes.push({
            catName: cat.categoryName || cat.name || player.categoryName || 'General',
            subName: cat.selectedSubcategory || player.subCategory || player.division || player.belt || 'Open Division',
            tName, tHead, phone,
            playerName: player.name,
            weight: player.weightCategory || player.subCategory || '—',
            payType, due, paid, st
          });
        });
      });
    });

    flatAthletes.sort((a, b) => a.catName.localeCompare(b.catName) || a.subName.localeCompare(b.subName));
    flatAthletes.forEach((item) => {
      rows.push([
        `"${item.catName}"`, `"${item.subName}"`, `"${item.tName}"`, `"${item.tHead}"`,
        `"${item.phone}"`, `"${item.playerName}"`, `"${item.weight}"`, `"${item.payType}"`,
        `"${item.due}"`, `"${item.paid}"`, `"${item.st}"`
      ]);
    });

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `${(targetEvent.title || 'Event').replace(/\s+/g, '_')}_Roster.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportSingleCategoryCSV = (targetEvent: any, targetCategory: any) => {
    const eventRegs = registrations.filter((r) => {
      const eId = getEntityEventId(r);
      return eId === String(targetEvent._id || targetEvent.id);
    });

    const headers = [
      'Category Name', 'Subcategory / Division', 'Athlete Name', 'Weight Category',
      'Team Name', 'Coach / Head', 'Phone Number', 'Payment Status', 'Amount Paid (PKR)'
    ];
    const rows: string[][] = [];
    const flatAthletes: any[] = [];

    eventRegs.forEach((reg) => {
      const tName = reg.teamName || reg.teamId?.teamName || 'Team';
      const tHead = reg.coachName || reg.teamHead?.name || reg.teamId?.teamHeadName || 'Coach';
      const phone = reg.coachPhone || reg.phone || reg.teamId?.contactPhone || '—';
      const paid = reg.totalAmountPaid || 0;
      const st = reg.registrationStatus || 'under_review';

      getAthletes(reg).forEach((player: any) => {
        if (doesAthleteMatchCategory(player, targetCategory._id, targetCategory.name, categories.length)) {
          const matchedCat = findMatchedCategoryItem(player, targetCategory._id, targetCategory.name);
          const specificSub =
            (matchedCat && typeof matchedCat === 'object' && (matchedCat.subCategory || matchedCat.selectedSubcategory || matchedCat.division || matchedCat.subDivision)) ||
            player.subCategory || player.division || player.belt || player.selectedSubcategory || 'Open Division';
          flatAthletes.push({
            catName: targetCategory.name,
            subName: specificSub,
            playerName: player.name,
            weight: player.weightCategory || specificSub || '—',
            tName, tHead, phone, st, paid,
          });
        }
      });
    });

    flatAthletes.sort((a, b) => a.subName.localeCompare(b.subName) || a.playerName.localeCompare(b.playerName));
    flatAthletes.forEach((item) => {
      rows.push([
        `"${item.catName}"`, `"${item.subName}"`, `"${item.playerName}"`, `"${item.weight}"`,
        `"${item.tName}"`, `"${item.tHead}"`, `"${item.phone}"`, `"${item.st}"`, `"${item.paid}"`
      ]);
    });

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `${(targetEvent.title || 'Event').replace(/\s+/g, '_')}_${targetCategory.name.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] w-full font-sans text-slate-800 relative">
      {/* 0. FLOATING FOREGROUND ALERTS & NOTIFICATIONS CENTER (Z-INDEX 99999 - IN FRONT OF ALL MODALS) */}
      <div
        aria-live="polite"
        className="fixed top-5 right-5 sm:top-6 sm:right-6 z-[99999] flex flex-col gap-2.5 max-w-sm sm:max-w-md w-[calc(100%-2.5rem)] pointer-events-none select-none"
      >
        {alerts.map((al) => {
          const isSuccess = al.type === 'success';
          const isReject = al.type === 'reject';
          const isError = al.type === 'error';

          return (
            <div
              key={al.id}
              className={`pointer-events-auto w-full p-4 rounded-2xl shadow-2xl border backdrop-blur-md flex items-start justify-between gap-3 transition-all duration-300 transform animate-in slide-in-from-top-3 fade-in ${
                isSuccess
                  ? 'bg-emerald-600/95 border-emerald-400 text-white shadow-emerald-950/25 ring-2 ring-emerald-300/30'
                  : isReject
                  ? 'bg-rose-600/95 border-rose-400 text-white shadow-rose-950/25 ring-2 ring-rose-300/30'
                  : isError
                  ? 'bg-red-700/95 border-red-500 text-white shadow-red-950/25 ring-2 ring-red-400/30'
                  : 'bg-slate-900/95 border-slate-700 text-white shadow-slate-950/30 ring-2 ring-slate-600/30'
              }`}
            >
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${
                    isSuccess
                      ? 'bg-emerald-500/80 text-white'
                      : isReject || isError
                      ? 'bg-rose-500/80 text-white'
                      : 'bg-slate-800 text-slate-200'
                  }`}
                >
                  {isSuccess && <CheckCircle2 className="w-5 h-5" />}
                  {isReject && <XCircle className="w-5 h-5" />}
                  {isError && <AlertTriangle className="w-5 h-5" />}
                  {!isSuccess && !isReject && !isError && <AlertCircle className="w-5 h-5" />}
                </div>

                <div className="flex-1 min-w-0 pt-0.5">
                  <h5 className="text-xs font-black tracking-wide uppercase leading-tight mb-0.5">
                    {al.title}
                  </h5>
                  <p className="text-xs font-medium text-white/95 leading-relaxed break-words">
                    {al.message}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => dismissAlert(al.id)}
                className="text-white/70 hover:text-white p-1 rounded-lg hover:bg-white/10 transition cursor-pointer shrink-0"
                title="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>

      {isMobileMenuOpen && (
        <div
          onClick={() => setIsMobileMenuOpen(false)}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* 1. SIDEBAR */}
      <aside
        className={`fixed top-0 bottom-0 left-0 h-screen w-64 bg-[#0B132B] text-slate-300 flex flex-col justify-between z-50 transition-transform duration-300 ease-in-out select-none print:hidden ${
          isMobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col flex-1 min-h-0">
          <div className="h-20 flex items-center justify-between px-6 border-b border-slate-800 shrink-0">
            <div className="flex items-center gap-3">
              <img src="/assets/team-kabirians-shield.png" alt="" width={36} height={36} className="w-9 h-9 rounded-xl bg-white object-contain p-0.5" />
              <div>
                <div className="text-white font-black text-lg leading-none">Team <span className="text-red-400">Kabirians</span></div>
                <div className="text-[11px] uppercase font-bold text-slate-300 mt-1">Admin Portal</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(false)}
              className="lg:hidden text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-4 space-y-1 text-xs font-bold overflow-y-auto flex-1 scrollbar-none">
            {[
              { id: 'Dashboard', icon: LayoutDashboard, label: 'Dashboard' },
              { id: 'Events', icon: Calendar, label: 'Events' },
              { id: 'Categories', icon: Layers, label: 'Categories' },
              { id: 'Team Registrations', icon: Users, label: 'Team Registrations' },
              { id: 'Payments', icon: CreditCard, label: 'Payments' },
              { id: 'Online Videos', icon: Video, label: 'Online Video Submissions' },
              { id: 'Offline Registrations', icon: MapPin, label: 'Offline Registrations' },
              { id: 'Results', icon: Trophy, label: 'Results' },
              { id: 'Overall Standings', icon: Medal, label: 'Overall Standings' },
              { id: 'Users', icon: UserIcon, label: 'Users' },
              { id: 'Settings', icon: Settings, label: 'Settings' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveNav(item.id as any);
                  setSelectedPaymentEvent(null);
                  setSelectedPaymentProof(null);
                  setSelectedCatEvent(null);
                  setSelectedRegEvent(null);
                  setSelectedVideoEvent(null);
                  setSelectedVideoCategory(null);
                  setSelectedVideoSubcategory(null);
                  setSelectedOfflineEvent(null);
                  setSelectedResultEvent(null);
                  setSelectedResultCategory(null);
                  setSelectedResultSubcategory(null);
                  setInspectReg(null);
                  setInlineConfirmation(null);
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition cursor-pointer ${
                  activeNav === item.id ? 'bg-[#E63946] text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <item.icon className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-4 m-4 rounded-2xl bg-gradient-to-b from-slate-900 to-[#101b3d] border border-slate-800 text-center shrink-0">
          <div className="text-[11px] font-bold text-white">Organize • Manage • Inspire</div>
          <div className="text-[11px] text-slate-400 mt-0.5 font-medium">Team Kabirians Championship</div>
        </div>
      </aside>

      {/* 2. MAIN VIEWPORT */}
      <div className="lg:pl-64 flex flex-col min-h-screen w-full min-w-0">
        <header className="h-20 bg-white border-b border-slate-200 px-3 sm:px-8 flex items-center justify-between sticky top-0 z-30 print:hidden">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 lg:hidden bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-700 transition cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="relative w-32 sm:w-64 md:w-80 max-w-sm">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                ref={searchInputRef}
                type="search" aria-label="Search teams, athletes, categories, phone or CNIC" placeholder="Team, athlete, category, phone, CNIC..." value={searchQuery}
                onChange={(e) => changeSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') changeSearch('');
                  if (e.key === 'Enter' && searchQuery.trim() && activeNav === 'Dashboard') setActiveNav('Team Registrations');
                }}
                className="w-full pl-10 pr-9 py-2 text-xs border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-[#1E3A8A] bg-slate-50/50 [&::-webkit-search-cancel-button]:hidden"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="Clear search"
                  title="Clear search"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <button onClick={() => setActiveNav('Activity Logs')} className="text-xs font-bold text-slate-600 hover:text-[#1E3A8A] flex items-center gap-1.5 p-2 rounded-xl hover:bg-slate-50 cursor-pointer">
              <Activity className="w-4 h-4 text-blue-600" />
              <span className="hidden sm:inline">System Logs</span>
            </button>

            <button onClick={() => setActiveNav('Notifications')} className="relative p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 cursor-pointer">
              <Bell className="w-4 h-4" />
              {pendingApprovals > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#E63946] text-white text-[11px] font-black rounded-full flex items-center justify-center">
                  {pendingApprovals}
                </span>
              )}
            </button>

            <button onClick={() => setActiveNav('Profile')} className="flex items-center gap-3 pl-3 border-l border-slate-200 cursor-pointer">
              <div className="w-9 h-9 rounded-xl bg-[#0B132B] text-white font-black text-sm flex items-center justify-center">A</div>
              <div className="text-left hidden sm:block">
                <div className="text-xs font-bold text-slate-900">Admin</div>
                <div className="text-[11px] text-slate-400">Master Console</div>
              </div>
            </button>
            <button onClick={handleSignOut} title="Sign Out" className="text-slate-400 hover:text-red-600 cursor-pointer p-1.5"><LogOut className="w-4 h-4" /></button>
          </div>
        </header>

        <main className="p-8 space-y-6 flex-1 overflow-y-auto print:hidden">
          {loadFailed && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm text-amber-900">
              <span className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                {hasLoaded
                  ? 'Could not refresh. You are seeing the last data that loaded.'
                  : 'Could not load data from the server. Your records are not deleted. Retrying automatically.'}
              </span>
              <button type="button" onClick={() => fetchAdminData()} disabled={loading} className="px-4 py-2 rounded-xl bg-amber-900 text-white text-xs font-bold cursor-pointer disabled:opacity-60">
                {loading ? 'Loading...' : 'Try again'}
              </button>
            </div>
          )}
          {inlineConfirmation && (
            <div 
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in"
              onClick={() => setInlineConfirmation(null)}
            >
              <div 
                className="w-full max-w-lg bg-[#FFFDF5] border-2 border-amber-300 p-6 rounded-3xl shadow-2xl space-y-4 relative"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start gap-3.5">
                  <div className="p-2.5 bg-amber-100 rounded-2xl text-amber-700 shrink-0">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-base font-black text-slate-900">Confirmation Required</h4>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      Are you sure you want to proceed with this action for <span className="font-black text-slate-900">&quot;{inlineConfirmation.title}&quot;</span>? This cannot be undone.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-amber-200">
                  <button 
                    type="button" 
                    onClick={() => setInlineConfirmation(null)} 
                    className="px-5 py-2.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button 
                    type="button" 
                    onClick={handleExecuteConfirmedAction} 
                    className="px-6 py-2.5 bg-[#E63946] hover:bg-red-700 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-md"
                  >
                    Confirm &amp; Proceed
                  </button>
                </div>
              </div>
            </div>
          )}


          {isSearching && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900 print:hidden">
              <div className="flex flex-wrap items-center gap-2">
                <span role="status">
                  {activeNav === 'Settings' || activeNav === 'Profile' ? (
                    <>There is no list to search on this page. &ldquo;<strong>{search.query}</strong>&rdquo; stays on for the other tabs.</>
                  ) : activeNav === 'Dashboard' ? (
                    searchMatches.length > 0
                      ? <>Matches for &ldquo;<strong>{search.query}</strong>&rdquo;:</>
                      : <>No matches found for &lsquo;<strong>{search.query}</strong>&rsquo;</>
                  ) : (
                    <>Showing only matches for &ldquo;<strong>{search.query}</strong>&rdquo;.</>
                  )}
                </span>
                {searchMatches.map((m) => (
                  <button
                    key={m.nav}
                    type="button"
                    onClick={() => setActiveNav(m.nav)}
                    className="min-h-9 rounded-lg border border-blue-200 bg-white px-3 font-bold text-blue-800 hover:bg-blue-100 cursor-pointer"
                  >
                    {m.label} ({m.count})
                  </button>
                ))}
              </div>
              <button type="button" onClick={clearSearch} className="min-h-9 rounded-lg px-3 font-bold text-blue-800 hover:bg-blue-100 cursor-pointer">
                Clear search
              </button>
            </div>
          )}

          {/* TAB 1: DASHBOARD */}
          {activeNav === 'Dashboard' && (
            <div className="space-y-8 animate-in fade-in">
              <div className="flex justify-between items-center">
                <div>
                  <h1 className="text-2xl font-black text-slate-900">Dashboard</h1>
                  <p className="text-xs text-slate-500 mt-0.5">Real-time tournament overview and registration analytics.</p>
                </div>
                <button onClick={() => setShowCreateEventModal(true)} className="px-4 py-2.5 bg-[#E63946] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer">
                  <Plus className="w-4 h-4" /> Add New Event
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Total Registrations', val: totalRegistrations, icon: Users, bg: 'bg-blue-600', trend: 'Athletes Enrolled' },
                  { label: 'Pending Payments', val: pendingPayments, icon: CreditCard, bg: 'bg-[#E63946]', trend: 'Needs review' },
                  { label: 'Pakistani Teams', val: pakistaniTeamsCount, icon: Award, bg: 'bg-emerald-600', trend: 'National clubs' },
                  { label: 'International Teams', val: internationalTeamsCount, icon: Trophy, bg: 'bg-indigo-600', trend: 'Overseas clubs' },
                  { label: 'Full Payments', val: fullPayments, icon: CheckCircle2, bg: 'bg-teal-600', trend: 'Approved & Cleared' },
                  { label: 'Total Events', val: totalEventsCount, icon: Calendar, bg: 'bg-rose-600', trend: 'In system' },
                  { label: 'Categories Configured', val: categories.length, icon: Layers, bg: 'bg-purple-600', trend: 'Active divisions' },
                  { label: 'Participating Clubs', val: totalTeamsCount, icon: Users, bg: 'bg-slate-700', trend: 'Registered clubs' },
                ].map((k, idx) => (
                  <div key={idx} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
                    <div className={`w-10 h-10 rounded-xl ${k.bg} text-white flex items-center justify-center mb-3`}><k.icon className="w-5 h-5" /></div>
                    <div className="text-[11px] font-bold text-slate-500 uppercase">{k.label}</div>
                    <div className="text-2xl font-black text-slate-900 mt-1">{hasLoaded ? k.val : '–'}</div>
                    <div className="text-[11px] text-emerald-600 font-bold mt-1">{k.trend}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: EVENTS */}
          {activeNav === 'Events' && (
            <div className="space-y-6 animate-in fade-in">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border shadow-2xs">
                <div>
                  <h2 className="text-xl font-black text-slate-900">Events Management</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Click any championship card to inspect registered teams, payments, or edit tournament details.</p>
                </div>
                <button onClick={() => setShowCreateEventModal(true)} className="px-4 py-2.5 bg-[#E63946] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer">
                  <Plus className="w-4 h-4" /> Add New Event
                </button>
              </div>

              <div className="flex gap-2 bg-white p-2.5 rounded-2xl border shadow-2xs w-fit">
                {['all', 'active', 'upcoming', 'past'].map((tab) => (
                  <button
                    key={tab} onClick={() => setEventTabFilter(tab as any)}
                    className={`px-4 py-1.5 rounded-xl text-xs font-bold capitalize transition cursor-pointer ${
                      eventTabFilter === tab ? 'bg-[#E63946] text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {tab} Events
                  </button>
                ))}
              </div>

              {isSearching && filteredEventsByTab.length === 0 ? (
                <SearchEmpty
                  query={search.query}
                  onClear={clearSearch}
                  onWiden={eventTabFilter !== 'all' ? () => setEventTabFilter('all') : undefined}
                  widenLabel="Look in all events"
                />
              ) : filteredEventsByTab.length === 0 ? (
                <div className="bg-white rounded-3xl p-16 text-center text-slate-400 border">
                  No events found. Click &quot;Add New Event&quot; to create a tournament.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
                  {filteredEventsByTab.map((ev) => {
                    const evStatus = ev.status || 'upcoming';
                    const isLive = evStatus === 'live';
                    const isClosed = evStatus === 'closed';
                    const isEnded = evStatus === 'ended';
                    const matchedCategories = Array.isArray(ev.categories) && ev.categories.length > 0
                      ? ev.categories
                      : categories.filter((c) => (c.eventId?._id || c.eventId)?.toString() === ev._id.toString());

                    return (
                      <div
                        key={ev._id}
                        onClick={() => setSelectedEventStats(ev)}
                        className="bg-white rounded-3xl border border-slate-200 overflow-hidden flex flex-col justify-between shadow-2xs hover:shadow-lg hover:border-slate-300 transition-all cursor-pointer group relative h-full"
                      >
                        <div className="flex flex-col flex-1">
                          <div className="relative h-48 w-full bg-slate-900 overflow-hidden shrink-0">
                            {ev.coverImageUrl ? (
                              <img src={ev.coverImageUrl} alt={ev.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                            ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-tr from-slate-900 to-blue-950 text-white/40">
                                <ImageIcon className="w-12 h-12 mb-1 opacity-40" />
                                <span className="text-[11px] font-bold uppercase tracking-wider">Kabirians Event</span>
                              </div>
                            )}

                            <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5 flex-wrap justify-end max-w-[70%]">
                              <button
                                type="button"
                                onClick={(e) => handleOpenEditEvent(ev, e)}
                                title="Edit Tournament Details & Categories"
                                className="p-2 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow-md backdrop-blur-xs transition hover:scale-110 cursor-pointer shrink-0"
                              >
                                <Edit className="w-3.5 h-3.5 text-blue-600" />
                              </button>
                              {isLive && <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase bg-red-600 text-white shadow-md animate-pulse">LIVE NOW</span>}
                              {evStatus === 'upcoming' && <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-[#059669] text-white shadow-md">UPCOMING</span>}
                              {isClosed && <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase bg-amber-600 text-white shadow-md">CLOSED</span>}
                              {isEnded && <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase bg-slate-800 text-slate-300 shadow-md">ENDED</span>}
                            </div>

                            <div className="absolute bottom-3.5 left-3.5">
                              <span className="text-[11px] font-black uppercase px-3 py-1 rounded-full bg-black/70 text-white backdrop-blur-xs flex items-center gap-1.5 shadow">
                                {ev.eventType === 'online' ? <><span>🌐</span><span>ONLINE</span></> : <><span>📍</span><span>PHYSICAL</span></>}
                              </span>
                            </div>
                          </div>

                          <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                            <h3 className="text-xl font-black text-slate-900 leading-snug line-clamp-2">{ev.title}</h3>
                            {(ev.ruleBookPdfUrl || ev.ruleBookText) && (
                              <div className="pt-0.5">
                                {ev.ruleBookPdfUrl ? (
                                  <span
                                    onClick={(e) => { e.stopPropagation(); window.open(ev.ruleBookPdfUrl, '_blank'); }}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold border border-purple-200 transition cursor-pointer"
                                  >
                                    <FileText className="w-3.5 h-3.5" />
                                    <span>Official Rule Book (PDF)</span>
                                    <ExternalLink className="w-3 h-3 ml-0.5" />
                                  </span>
                                ) : (
                                  <span
                                    onClick={(e) => { e.stopPropagation(); setActiveRuleTextModal({ title: ev.title, text: ev.ruleBookText }); }}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#1E3A8A] text-xs font-bold border border-blue-200 transition cursor-pointer"
                                  >
                                    <BookOpen className="w-3.5 h-3.5" />
                                    <span>Read Event Rules</span>
                                  </span>
                                )}
                              </div>
                            )}

                            <div className="space-y-1.5 pt-1">
                              <div className="flex items-center justify-between text-xs font-bold">
                                <span className="text-slate-600">Categories:</span>
                                <span className="px-3 py-1 rounded-full bg-blue-50 text-[#1E3A8A] font-black text-xs">{matchedCategories.length} Listed</span>
                              </div>
                              {matchedCategories.length > 0 && (
                                <div className="max-h-32 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-100 bg-slate-50/70 px-2.5">
                                  {matchedCategories.map((cat: any, cIdx: number) => (
                                    <div key={cat._id || cIdx} className="py-1.5 flex items-center justify-between gap-2 text-[11px]">
                                      <span className="font-semibold text-slate-700 truncate">{cat.name || 'Category'}</span>
                                      <span className="font-mono font-bold text-emerald-700 shrink-0">
                                        PKR {Number(cat.fee ?? cat.baseFee ?? 0).toLocaleString()}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            <div className="bg-[#F8FAFC] p-4 rounded-2xl border border-slate-100 space-y-2 text-xs">
                              <div className="flex justify-between items-center gap-2">
                                <span className="text-slate-400 font-medium shrink-0">Date:</span>
                                <span className="font-black text-slate-800 truncate text-right">{new Date(ev.eventDate).toLocaleDateString()}</span>
                              </div>
                              <div className="flex justify-between items-center gap-2">
                                <span className="text-slate-400 font-medium shrink-0">Standard Deadline:</span>
                                <span className="font-black text-slate-800 truncate text-right">{new Date(ev.standardDeadline || ev.registrationDeadline).toLocaleDateString()}</span>
                              </div>
                              {ev.lateFeeStartDate && (
                                <div className="flex justify-between items-center gap-2">
                                  <span className="text-red-500 font-medium shrink-0">Late Fee Starts:</span>
                                  <span className="font-black text-red-600 truncate text-right">{new Date(ev.lateFeeStartDate).toLocaleDateString()}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="p-6 pt-0 mt-auto">
  <button
    type="button"
    onClick={(e) => {
      e.stopPropagation();
      setSelectedEventStats(ev);
    }}
    className="w-full py-3.5 bg-[#DC2626] hover:bg-red-700 text-white rounded-2xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 shadow-sm group-hover:shadow-md cursor-pointer"
  >
    <span>View Event Stats &amp; Teams</span>
    <ArrowRight className="w-4 h-4 shrink-0" />
  </button>
</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: CATEGORIES */}
          {activeNav === 'Categories' && (
            <div className="space-y-6 animate-in fade-in">
              {!selectedCatEvent ? (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border shadow-2xs">
                    <div>
                      <h2 className="text-xl font-black text-slate-900">Categories &amp; Sub-Divisions Hub</h2>
                      <p className="text-xs text-slate-500 mt-0.5">Select an event to view categories, weight divisions, and live registered athlete counts.</p>
                    </div>
                    <button onClick={() => setShowCreateEventModal(true)} className="px-4 py-2.5 bg-[#E63946] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer">
                      <Plus className="w-4 h-4" /> Add Event with Categories
                    </button>
                  </div>

                  {isSearching && searchedEvents.length === 0 && <SearchEmpty query={search.query} onClear={clearSearch} />}

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {searchedEvents.map((ev) => {
                      const evId = String(ev._id || ev.id);
                      const matchedCats = categories.filter((c) => getEntityEventId(c) === evId);
                      const eventRegs = registrations.filter((r) => getEntityEventId(r) === evId);
                      const totalAthletesInEvent = eventRegs.reduce((sum, r) => sum + getAthletes(r).length, 0);

                      return (
                        <div key={ev._id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs hover:border-[#1E3A8A] hover:shadow-md transition space-y-4 group">
                          <div className="flex justify-between items-start">
                            <span className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1E3A8A]">{ev.eventType}</span>
                            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full">{totalAthletesInEvent} Athletes</span>
                          </div>
                          <div onClick={() => setSelectedCatEvent(ev)} className="cursor-pointer">
                            <h3 className="font-black text-slate-900 text-base group-hover:text-[#1E3A8A] transition">{ev.title}</h3>
                            <p className="text-xs text-slate-400 mt-1">{matchedCats.length} Categories Configured</p>
                          </div>
                          <div className="pt-3 border-t flex items-center justify-between gap-2">
                            <button onClick={() => setSelectedCatEvent(ev)} className="text-xs text-blue-600 font-bold hover:underline flex items-center gap-1 cursor-pointer">
                              <span>Open Categories</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); exportCategoryWiseCSV(ev, eventRegs); }}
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
              ) : (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border shadow-2xs">
                    <div>
                      <button onClick={() => setSelectedCatEvent(null)} className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 mb-1.5 cursor-pointer">
                        <ArrowLeft className="w-3.5 h-3.5" /> Back to All Events
                      </button>
                      <h2 className="text-xl font-black text-slate-900">{selectedCatEvent.title} &mdash; Categories &amp; Divisions</h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        onClick={() => {
                          const evRegs = registrations.filter((r) => getEntityEventId(r) === String(selectedCatEvent._id || selectedCatEvent.id));
                          exportCategoryWiseCSV(selectedCatEvent, evRegs);
                        }}
                        className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                        <span>Export All Categories (Excel)</span>
                      </button>
                      <button onClick={() => setShowAddSingleCategoryModal(true)} className="px-4 py-2.5 bg-[#1E3A8A] hover:bg-blue-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition cursor-pointer">
                        <Plus className="w-4 h-4" /> + Add Category
                      </button>
                    </div>
                  </div>

                  {(() => {
                    const selEvId = String(selectedCatEvent._id || selectedCatEvent.id);
                    const eventCats = categories.filter((c) => getEntityEventId(c) === selEvId);
                    const allEvAthletes = registrations
                      .filter((r) => getEntityEventId(r) === selEvId)
                      .flatMap((r) => getAthletes(r));
                    const unassignedEventAthletes = allEvAthletes.filter((a: any) => {
                      return !eventCats.some((cat: any) => doesAthleteMatchCategory(a, cat._id, cat.name, eventCats.length));
                    });
                    const visibleCats = eventCats.filter(folderSearch.category);
                    const showUnassigned =
                      unassignedEventAthletes.length > 0 && (!isSearching || unassignedEventAthletes.some(search.athlete));

                    if (isSearching && visibleCats.length === 0 && !showUnassigned) {
                      return <SearchEmpty query={search.query} onClear={clearSearch} onWiden={() => setSelectedCatEvent(null)} />;
                    }

                    return (
                      <div className="space-y-4">
                        {showUnassigned && (
                          <div
                            onClick={() => {
                              setSelectedCategoryRoster({
                                categoryName: selectedCatEvent.title,
                                subCategoryName: 'Unassigned Division / Category',
                                athletes: unassignedEventAthletes
                              });
                            }}
                            className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center justify-between cursor-pointer hover:bg-amber-100/80 transition shadow-2xs"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-xl bg-amber-200 text-amber-900 flex items-center justify-center font-bold">
                                <Layers className="w-5 h-5" />
                              </div>
                              <div>
                                <h4 className="font-black text-amber-950 text-sm">Unassigned Division Grouping</h4>
                                <p className="text-[11px] text-amber-800">
                                  {unassignedEventAthletes.length} registered athletes have not been matched with any configured category. Click to inspect roster.
                                </p>
                              </div>
                            </div>
                            <span className="px-3 py-1 bg-amber-200 text-amber-950 font-black rounded-xl text-xs">
                              {unassignedEventAthletes.length} Athletes &rarr;
                            </span>
                          </div>
                        )}

                        {visibleCats.map((cat) => {
                          const registeredCount = getCategoryAthletesCount(selectedCatEvent._id, cat._id, cat.name);
                          const subList = divisionNames(cat).filter((name) => folderSearch.division(cat, name));

                          return (


                            <div key={cat._id || cat.name} className="bg-white rounded-3xl p-6 border border-slate-200 shadow-2xs space-y-4">
                              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-slate-100">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1E3A8A] flex items-center justify-center font-bold"><Layers className="w-5 h-5" /></div>
                                  <div>
                                    <h3 className="text-base font-black text-slate-900">{cat.name}</h3>
                                    <span className="text-[11px] font-bold uppercase text-slate-400">Division #{eventCats.indexOf(cat) + 1}</span>
                                  </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-3">
                                  <div
                                    onClick={() => {
                                      const roster = getAthletesForCategory(selectedCatEvent._id, cat._id, cat.name);
                                      setSelectedCategoryRoster({ categoryName: cat.name, athletes: roster });
                                    }}
                                    className="bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3.5 py-1.5 rounded-xl text-right cursor-pointer transition shadow-2xs group"
                                    title="Click to view enrolled athlete roster"
                                  >
                                    <span className="text-[11px] font-bold uppercase text-emerald-700 block">Enrolled Athletes</span>
                                    <span className="text-sm font-black text-emerald-800 flex items-center justify-end gap-1">
                                      {registeredCount} Registered
                                      <Users className="w-3.5 h-3.5 text-emerald-600 opacity-70 group-hover:opacity-100" />
                                    </span>
                                  </div>
                                  <div className="bg-slate-50 border border-slate-200 px-3.5 py-1.5 rounded-xl text-right font-mono text-xs">
                                    <span className="text-[11px] font-bold uppercase text-slate-400 block font-sans">Dual Pricing</span>
                                    <span className="font-bold text-slate-800">PKR {Number(cat.fee ?? cat.baseFee ?? 0).toLocaleString()}</span>
                                    <span className="text-[11px] text-blue-700 font-bold block">${cat.baseFeeUSD || 20} USD</span>
                                  </div>
                                  <button onClick={() => exportSingleCategoryCSV(selectedCatEvent, cat)} className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer">
                                    <FileSpreadsheet className="w-3.5 h-3.5" />
                                    <span>Export Sheet</span>
                                  </button>
                                  <button
                                    onClick={() => setInlineConfirmation({ actionType: 'delete_category', id: cat._id, title: cat.name })}
                                    className="p-2 text-slate-400 hover:text-red-600 rounded-xl hover:bg-red-50 transition cursor-pointer"
                                    title="Delete Category"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>

                              <div>
                                <div className="text-[11px] font-black uppercase text-slate-500 mb-2.5">Sub-Divisions Breakdown (Click to view roster):</div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                                  {subList.map((subTitle, sIdx) => {
                                    const subCount = getSubcategoryAthletesCount(selectedCatEvent._id, cat._id, cat.name, subTitle);
                                    return (
          
                                      <div
                                        key={sIdx}
                                        onClick={() => {
                                          const roster = getAthletesForCategory(selectedCatEvent._id, cat._id, cat.name, subTitle);
                                          setSelectedCategoryRoster({ categoryName: cat.name, subCategoryName: subTitle, athletes: roster });
                                        }}
                                        className="p-3 rounded-2xl bg-slate-50 hover:bg-blue-50/70 border border-slate-200 hover:border-blue-300 transition cursor-pointer flex justify-between items-center text-xs group"
                                        title={`Click to view athletes in ${subTitle}`}
                                      >
                                        <div className="truncate mr-2">
                                          <span className="font-bold text-slate-800 group-hover:text-[#1E3A8A] block truncate">{subTitle}</span>
                                          <span className="text-[11px] text-slate-400 group-hover:text-blue-600 font-medium">View roster &rarr;</span>
                                        </div>
                                        <span className={`px-2.5 py-1 rounded-xl text-[11px] font-black font-mono shrink-0 ${subCount > 0 ? 'bg-blue-100 text-[#1E3A8A]' : 'bg-slate-200/70 text-slate-500'}`}>
                                          {subCount}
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
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: TEAM REGISTRATIONS */}
          {activeNav === 'Team Registrations' && (
            <RegistrationsTab
              events={searchedEvents}
              registrations={registrations}
              search={search}
              onClearSearch={clearSearch}
              categories={categories}
              selectedRegEvent={selectedRegEvent}
              setSelectedRegEvent={setSelectedRegEvent}
              inspectReg={inspectReg}
              setInspectReg={setInspectReg}
              detailActiveTab={detailActiveTab}
              setDetailActiveTab={setDetailActiveTab}
              handleVerifyPayment={handleVerifyPayment}
              showNotice={showNotice}
              fetchAdminData={fetchAdminData}
              setRegistrations={setRegistrations}
            />
          )}

          {/* TAB 5: PAYMENTS */}
          {activeNav === 'Payments' && (
            <PaymentsTab
              events={searchedEvents}
              registrations={registrations}
              search={search}
              onClearSearch={clearSearch}
              selectedPaymentEvent={selectedPaymentEvent}
              setSelectedPaymentEvent={setSelectedPaymentEvent}
              paymentFilterTab={paymentFilterTab}
              setPaymentFilterTab={setPaymentFilterTab}
              paymentPage={paymentPage}
              setPaymentPage={setPaymentPage}
              paymentPageSize={paymentPageSize}
              setPaymentPageSize={setPaymentPageSize}
              itemsPerPage={effectiveItemsPerPage}
              currentEventRegistrations={currentEventRegistrations}
              consolidatedPaymentTeams={consolidatedPaymentTeams}
              searchedPaymentTeams={searchedPaymentTeams}
              filteredPayments={filteredPayments}
              totalPaymentPages={totalPaymentPages}
              paginatedPayments={paginatedPayments}
              setSelectedPaymentProof={setSelectedPaymentProof}
            />
          )}

          {/* TAB 6: ONLINE VIDEOS */}
          {activeNav === 'Online Videos' && (
            <VideosTab
              onlineEvents={onlineEvents}
              allOnlineEvents={events.filter((e) => e.eventType === 'online')}
              videoView={videoView}
              setVideoView={setVideoView}
              search={search}
              folderSearch={folderSearch}
              onClearSearch={clearSearch}
              categories={categories}
              registrations={registrations}
              selectedVideoEvent={selectedVideoEvent}
              setSelectedVideoEvent={setSelectedVideoEvent}
              selectedVideoCategory={selectedVideoCategory}
              setSelectedVideoCategory={setSelectedVideoCategory}
              selectedVideoSubcategory={selectedVideoSubcategory}
              setSelectedVideoSubcategory={setSelectedVideoSubcategory}
              setActiveVideoPlayer={setActiveVideoPlayer}
              fetchAdminData={fetchAdminData}
              results={results}
              poolBusy={poolBusy}
              onPoolSplit={runPoolSplit}
              onPoolAssign={runPoolAssign}
            />
          )}

          {/* TAB 7: OFFLINE REGISTRATIONS */}
          {activeNav === 'Offline Registrations' && (
            <div className="space-y-6 animate-in fade-in">
              <div className="flex justify-between items-center bg-white p-6 rounded-2xl border shadow-2xs">
                <div>
                  <h2 className="text-xl font-black text-slate-900">Offline / Physical Tournaments</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Physical Tournaments &gt; Team Slips &gt; View, Download &amp; Print Stamped Passes.</p>
                </div>
                {selectedOfflineEvent && (
                  <button onClick={() => setSelectedOfflineEvent(null)} className="text-xs font-bold text-blue-600 cursor-pointer">
                    &larr; Back to Physical Events
                  </button>
                )}
              </div>

              {isSearching && (selectedOfflineEvent ? offlineRegistrations : offlineEvents).length === 0 ? (
                <SearchEmpty
                  query={search.query}
                  onClear={clearSearch}
                  onWiden={selectedOfflineEvent ? () => setSelectedOfflineEvent(null) : undefined}
                />
              ) : !selectedOfflineEvent ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {offlineEvents.map((ev) => (
                    <div key={ev._id} onClick={() => setSelectedOfflineEvent(ev)} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs hover:border-emerald-600 transition cursor-pointer space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold"><MapPin className="w-6 h-6" /></div>
                      <h3 className="font-black text-slate-900 text-base">{ev.title}</h3>
                      <div className="text-xs text-emerald-700 font-bold pt-2 border-t flex items-center justify-between">
                        <span>View Team Slips</span>
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-2xl border shadow-2xs overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b bg-slate-50 text-[11px] font-black uppercase text-slate-400">
                        <th className="py-3 px-5">#</th>
                        <th className="py-3 px-5">TEAM</th>
                        <th className="py-3 px-5">CONTACT</th>
                        <th className="py-3 px-5">ATHLETES</th>
                        <th className="py-3 px-5 text-right">OFFICIAL STAMPED PASS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y text-xs">
                      {offlineRegistrations.map((reg, idx) => (
                        <tr key={getRegId(reg) || idx} className="hover:bg-slate-50">
                          <td className="py-3.5 px-5 font-bold text-slate-400">{idx + 1}</td>
                          <td className="py-3.5 px-5 font-black text-slate-900">{reg.teamName || reg.teamId?.teamName}</td>
                          <td className="py-3.5 px-5 font-mono">{reg.coachPhone || reg.phone || reg.teamId?.contactPhone || '—'}</td>
                          <td className="py-3.5 px-5 font-bold">{getAthletes(reg).length}</td>
                          <td className="py-3.5 px-5 text-right">
                            <button onClick={() => setPrintablePassReg(reg)} className="px-3.5 py-1.5 bg-[#0B132B] hover:bg-slate-900 text-white rounded-xl font-bold text-xs inline-flex items-center gap-1.5 shadow cursor-pointer">
                              <Printer className="w-3.5 h-3.5" /> View / Print Pass
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 8: RESULTS */}
          {activeNav === 'Results' && (
            <div className="space-y-6 animate-in fade-in">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div>
                    <h2 className="text-xl font-black text-slate-900 tracking-tight">
                      Tournament Results &amp; Podium Rankings
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Navigate by Event &rarr; Category &rarr; Sub-Category to assign medals. Keep results{' '}
                      <strong className="text-slate-700">Private (Draft)</strong> and publish when ready.
                    </p>
                  </div>
                  {selectedResultEvent && (
                    <button
                      onClick={() => {
                        if (selectedResultSubcategory) setSelectedResultSubcategory(null);
                        else if (selectedResultCategory) setSelectedResultCategory(null);
                        else setSelectedResultEvent(null);
                      }}
                      className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back One Level</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center flex-wrap gap-2 text-xs font-bold pt-2 border-t border-slate-100">
                  <span
                    onClick={() => {
                      setSelectedResultEvent(null);
                      setSelectedResultCategory(null);
                      setSelectedResultSubcategory(null);
                    }}
                    className={`cursor-pointer ${
                      !selectedResultEvent
                        ? 'text-[#1E3A8A] font-black'
                        : 'text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    All Tournaments
                  </span>
                  {selectedResultEvent && (
                    <>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                      <span
                        onClick={() => {
                          setSelectedResultCategory(null);
                          setSelectedResultSubcategory(null);
                        }}
                        className={`cursor-pointer ${
                          !selectedResultCategory
                            ? 'text-[#1E3A8A] font-black'
                            : 'text-slate-400 hover:text-slate-600'
                        }`}
                      >
                        {selectedResultEvent.title}
                      </span>
                    </>
                  )}
                  {selectedResultCategory && (
                    <>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                      <span
                        onClick={() => setSelectedResultSubcategory(null)}
                        className={`cursor-pointer ${
                          !selectedResultSubcategory
                            ? 'text-[#1E3A8A] font-black'
                            : 'text-slate-400 hover:text-slate-600'
                        }`}
                      >
                        {selectedResultCategory.name}
                      </span>
                    </>
                  )}
                  {selectedResultSubcategory && (
                    <>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                      <span className="text-[#E63946] font-black">{selectedResultSubcategory}</span>
                    </>
                  )}
                </div>
              </div>

              {/* LEVEL 1: ALL TOURNAMENTS */}
              {!selectedResultEvent && isSearching && searchedEvents.length === 0 && (
                <SearchEmpty query={search.query} onClear={clearSearch} />
              )}

              {!selectedResultEvent && (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {searchedEvents.map((ev) => {
                    const evId = String(ev._id || ev.id);
                    const matchedCats = categories.filter((c) => getEntityEventId(c) === evId);
                    const evResults = results.filter((rs) => getEntityEventId(rs) === evId);
                    const pubCount = evResults.filter((rs) => rs.isPublished).length;
                    const draftCount = evResults.length - pubCount;

                    return (
                      <div
                        key={ev._id}
                        onClick={() => setSelectedResultEvent(ev)}
                        className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs hover:border-amber-500 transition cursor-pointer space-y-4 group"
                      >
                        <div className="flex justify-between items-start">
                          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
                            <Trophy className="w-6 h-6" />
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <span className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1E3A8A]">
                              {matchedCats.length} Categories
                            </span>
                            {evResults.length > 0 && (
                              <span className="text-[11px] font-bold text-slate-500">
                                {pubCount} Public • {draftCount} Private
                              </span>
                            )}
                          </div>
                        </div>

                        <div>
                          <h3 className="font-black text-slate-900 text-base group-hover:text-amber-700 transition">
                            {ev.title}
                          </h3>
                          <p className="text-xs text-slate-400 mt-0.5">
                            Date: {new Date(ev.eventDate).toLocaleDateString()}
                          </p>
                        </div>

                        <div className="text-xs text-amber-700 font-bold pt-3 border-t flex items-center justify-between">
                          <span>Open Category Folders</span>
                          <ArrowRight className="w-4 h-4" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* EXCEL (CSV) EXPORTS */}
              {selectedResultEvent && (
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                    <div>
                      <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider block">Excel Export</span>
                      <span className="text-xs font-bold text-slate-700">Download results as a sheet that opens in Excel</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {selectedResultCategory && (
                      <button
                        type="button"
                        onClick={() =>
                          exportResultsSheet(
                            selectedResultEvent,
                            collectResultRows(registrations, categories, results, selectedResultEvent, selectedResultCategory),
                            selectedResultCategory.name
                          )
                        }
                        className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>This Category</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        exportResultsSheet(
                          selectedResultEvent,
                          collectResultRows(registrations, categories, results, selectedResultEvent),
                          'All Categories'
                        )
                      }
                      className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>All Categories (Overall)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        exportTeamMedalTally(
                          selectedResultEvent,
                          collectResultRows(registrations, categories, results, selectedResultEvent),
                          false
                        )
                      }
                      className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition shadow-xs"
                    >
                      <Trophy className="w-3.5 h-3.5" />
                      <span>Team-wise Medal Tally</span>
                    </button>
                  </div>
                </div>
              )}

              {savedCards.failed && <SavedCardsError hasCards={savedCards.cards.length > 0} onRetry={savedCards.retry} />}

              {/* LEVEL 2: CATEGORIES OF SELECTED TOURNAMENT */}
              {selectedResultEvent && !selectedResultCategory && (
                <div className="space-y-4">
                  <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shadow-2xs">
                    <div>
                      <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider block">Tournament Overview</span>
                      <h3 className="text-base font-black text-slate-900">{selectedResultEvent.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Choose a category folder below to manage podium results, or view the complete tournament roster.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const targetEvId = String(selectedResultEvent._id || selectedResultEvent.id);
                        const allEvAthletes = registrations
                          .filter((r) => getEntityEventId(r) === targetEvId)
                          .flatMap((r) => getAthletes(r).map((p: any) => ({ ...p, teamName: r.teamName || r.teamId?.teamName || 'Registered Team' })));
                        setSelectedCategoryRoster({
                          categoryName: selectedResultEvent.title,
                          subCategoryName: 'Tournament Master Roster',
                          athletes: allEvAthletes
                        });
                      }}
                      className="px-4 py-2 bg-[#1E3A8A] hover:bg-blue-900 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-xs shrink-0"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>
                        Tournament Master Roster ({
                          registrations
                            .filter((r) => getEntityEventId(r) === String(selectedResultEvent._id || selectedResultEvent.id))
                            .flatMap((r) => getAthletes(r)).length
                        } Athletes)
                      </span>
                    </button>
                  </div>

                  {isSearching && visibleResultCategories.length === 0 && (
                    <SearchEmpty query={search.query} onClear={clearSearch} onWiden={leaveResultFolder} />
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {visibleResultCategories.map((cat, idx) => {
                      const subList = Array.isArray(cat.subcategories)
                        ? cat.subcategories
                        : (cat.subcategories || '')
                            .split(',')
                            .map((s: string) => s.trim())
                            .filter(Boolean);
                      const enrolledCount = getCategoryAthletesCount(
                        selectedResultEvent._id,
                        cat._id,
                        cat.name
                      );

                      return (
                        <div
                          key={cat._id || idx}
                          onClick={() => {
                            setSelectedResultCategory(cat);
                            if (subList.length === 0) setSelectedResultSubcategory('All Athletes');
                          }}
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
                              <SavedCardBadges cards={savedCardsOf(cat)} />
                            </div>
                          </div>

                          <div>
                            <h3 className="font-black text-slate-900 text-base group-hover:text-amber-700 transition">
                              {cat.name}
                            </h3>
                            <p className="text-xs text-slate-400 mt-1">{subList.length} Sub-Divisions</p>
                          </div>

                          <div className="text-xs text-amber-700 font-bold pt-3 border-t flex items-center justify-between">
                            <span>
                              {subList.length > 0 ? 'Open Sub-Category Folders' : 'View Athletes'}
                            </span>
                            <ArrowRight className="w-4 h-4" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* LEVEL 3: FOLDERS VIEW */}
              {selectedResultEvent && selectedResultCategory && !selectedResultSubcategory && (
                <div className="space-y-4">
                {isSearching && !resultCategoryHasMatches && (
                  <SearchEmpty query={search.query} onClear={clearSearch} onWiden={leaveResultFolder} />
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                  {/* MASTER FOLDER */}
                  {resultCategoryHasMatches && (() => {
                    const targetEvId = String(selectedResultEvent._id || selectedResultEvent.id);
                    const eventRegs = registrations.filter((r) => getEntityEventId(r) === targetEvId);
                    const eventCatsCount = categories.filter((c) => getEntityEventId(c) === targetEvId).length;
                    const totalInCat = eventRegs.flatMap((r) =>
                      getAthletes(r).filter((p: any) =>
                        doesAthleteMatchCategory(p, selectedResultCategory._id, selectedResultCategory.name, eventCatsCount)
                      )
                    ).length;

                    return (
                      <div
                        onClick={() => setSelectedResultSubcategory('All Athletes')}
                        className="bg-white p-5 rounded-2xl border-2 border-dashed border-blue-300 hover:border-[#1E3A8A] shadow-2xs transition cursor-pointer space-y-3 group"
                      >
                        <div className="flex justify-between items-start">
                          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1E3A8A] flex items-center justify-center font-bold">
                            <Users className="w-5 h-5" />
                          </div>
                          <div className="flex flex-col items-end gap-1.5">
                            <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-black bg-blue-100 text-[#1E3A8A]">
                              {totalInCat} Players
                            </span>
                            <SavedCardBadges
                              cards={cardsInDivision(savedCardsOf(selectedResultCategory), selectedResultCategory, ALL_ATHLETES)}
                            />
                          </div>
                        </div>
                        <div>
                          <h4 className="font-black text-slate-900 text-sm">All Athletes</h4>
                          <p className="text-[11px] text-slate-400 mt-0.5">Master roster &amp; unassigned players</p>
                        </div>
                      </div>
                    );
                  })()}

                  {/* SPECIFIC SUB-DIVISIONS */}
                  {divisionNames(selectedResultCategory).filter((name) => resultDivisionMatches(name)).map((subName, sIdx) => {
                    const subAthleteCount = getSubcategoryAthletesCount(
                      selectedResultEvent._id,
                      selectedResultCategory._id,
                      selectedResultCategory.name,
                      subName
                    );
                    return (
                      <div
                        key={sIdx}
                        onClick={() => setSelectedResultSubcategory(subName)}
                        className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs hover:border-[#1E3A8A] transition cursor-pointer space-y-3 group"
                      >
                        <div className="flex justify-between items-start">
                          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                            <FolderOpen className="w-5 h-5" />
                          </div>
                          <div className="flex flex-col items-end gap-1.5">
                            <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-black font-mono ${
                              subAthleteCount > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                            }`}>
                              {subAthleteCount} Players
                            </span>
                            <SavedCardBadges
                              cards={cardsInDivision(savedCardsOf(selectedResultCategory), selectedResultCategory, subName)}
                            />
                          </div>
                        </div>
                        <h4 className="font-black text-slate-900 text-sm truncate capitalize">{subName}</h4>
                      </div>
                    );
                  })}
                </div>
                </div>
              )}

              {/* LEVEL 4: ROSTER TABLE (one row per athlete category entry) */}
              {(() => {
                if (!selectedResultEvent || !selectedResultCategory || !selectedResultSubcategory) return null;
                const targetEvId = String(selectedResultEvent._id || selectedResultEvent.id);
                const rawSubList: any[] = Array.isArray(selectedResultCategory.subcategories)
                  ? selectedResultCategory.subcategories
                  : (selectedResultCategory.subcategories || '').split(',').map((s: string) => s.trim()).filter(Boolean);
                const isAllAthletes = selectedResultSubcategory === ALL_ATHLETES;
                // Pools belong to one division; "All Athletes" is a division only when the category has none.
                const poolsAllowed = !isAllAthletes || rawSubList.length === 0;

                const divisionRows = buildDivisionSlotRows(
                  registrations,
                  categories,
                  targetEvId,
                  selectedResultCategory,
                  selectedResultSubcategory
                );
                const activePoolFilter = poolsAllowed ? effectivePoolFilter(resultPoolFilter, divisionRows) : 'all';
                const visibleRows = filterRowsByPool(divisionRows, activePoolFilter).map((row) => ({ row, result: getSlotResult(targetEvId, row) }));
                // Numbered before searching, so a found athlete keeps their place in the ranking.
                const rowsToDisplay = (
                  resultSortMode === 'score' ? sortByScoreDesc(visibleRows, (x) => x.result?.score) : visibleRows
                )
                  .map((x, i) => ({ ...x, place: i + 1 }))
                  .filter((x) => folderSearch.row(x.row.key));
                const divisionCards = cardsInDivision(
                  savedCardsOf(selectedResultCategory),
                  selectedResultCategory,
                  selectedResultSubcategory
                );
                const foundCards = folderSearch.showsAll ? divisionCards : divisionCards.filter(search.card);
                const maxPool = divisionRows.reduce((max, r) => Math.max(max, r.pool || 0), 0);
                const filterLabel =
                  typeof activePoolFilter === 'number' ? `Pool ${activePoolFilter}` : 'this division';

                return (
                  <div className="space-y-4">
                    <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shadow-2xs">
                      <div>
                        <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider block">
                          Division roster &middot; {divisionRows.length} entries
                          {typeof activePoolFilter === 'number' ? ` · showing Pool ${activePoolFilter}` : ''}
                        </span>
                        <h3 className="text-base font-black text-slate-900">
                          {selectedResultCategory.name} &mdash; <span className="text-[#E63946] capitalize">{selectedResultSubcategory}</span>
                          <span className="text-xs font-bold text-slate-500 ml-2">({rowsToDisplay.length} Displayed)</span>
                        </h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                          <span>Sort:</span>
                          <select
                            value={resultSortMode}
                            onChange={(e) => setResultSortMode(e.target.value as 'score' | 'roster')}
                            className="px-2.5 py-1.5 border border-slate-300 rounded-xl bg-white font-bold text-slate-800 outline-none"
                          >
                            <option value="score">Score (High → Low)</option>
                            <option value="roster">Registration order</option>
                          </select>
                        </label>
                        <button
                          type="button"
                          onClick={() => handleBulkPublishSubcategoryResults(false, rowsToDisplay.map((x) => x.row))}
                          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer border border-slate-200"
                        >
                          🔒 {isSearching ? `Keep Shown (${rowsToDisplay.length}) Private (Draft)` : 'Keep All Private (Draft)'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleBulkPublishSubcategoryResults(true, rowsToDisplay.map((x) => x.row))}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs"
                        >
                          🌐 {isSearching ? `Publish Shown (${rowsToDisplay.length}) Live` : 'Publish All Results Live'}
                        </button>
                      </div>
                    </div>

                    <SavedResultCards
                      key={`saved_${targetEvId}_${selectedResultCategory._id}_${selectedResultSubcategory}`}
                      category={selectedResultCategory.name}
                      division={selectedResultSubcategory}
                      cards={foundCards}
                      drafts={divisionCards.filter((card) => !card.published)}
                      loading={savedCards.loading}
                      onOpen={openSavedCard}
                      onPublished={savedCards.markPublished}
                      onNotice={showNotice}
                    />

                    <PoolControls
                      key={`${targetEvId}_${selectedResultCategory._id}_${selectedResultSubcategory}`}
                      rows={divisionRows}
                      poolFilter={activePoolFilter}
                      setPoolFilter={setResultPoolFilter}
                      busy={poolBusy}
                      disabledReason={
                        poolsAllowed ? undefined : 'Open a sub-category folder to create pools for that division.'
                      }
                      onAutoSplit={(count) =>
                        runPoolSplit(selectedResultEvent, selectedResultCategory, selectedResultSubcategory, count)
                      }
                      onClearPools={() =>
                        runPoolSplit(selectedResultEvent, selectedResultCategory, selectedResultSubcategory, 0)
                      }
                      onRankPool={() =>
                        runRankPool(
                          targetEvId,
                          filterRowsByPool(divisionRows, activePoolFilter),
                          filterLabel
                        )
                      }
                      onGeneratePoolCard={(pool) =>
                        openPoolResultCard(
                          selectedResultEvent,
                          selectedResultCategory,
                          selectedResultSubcategory,
                          divisionRows,
                          pool
                        )
                      }
                    />

                    {isSearching && rowsToDisplay.length === 0 ? (
                      foundCards.length === 0 && (
                        <SearchEmpty query={search.query} onClear={clearSearch} onWiden={leaveResultFolder} />
                      )
                    ) : (
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs min-w-[860px]">
                        <thead>
                          <tr className="border-b bg-slate-50 text-[11px] font-black uppercase text-slate-400">
                            <th className="py-3.5 px-4">#</th>
                            <th className="py-3.5 px-4">ATHLETE</th>
                            <th className="py-3.5 px-4">TEAM</th>
                            {isAllAthletes && <th className="py-3.5 px-4">DIVISION</th>}
                            <th className="py-3.5 px-4">POOL</th>
                            <th className="py-3.5 px-4">SCORE</th>
                            <th className="py-3.5 px-4">POSITION</th>
                            <th className="py-3.5 px-4">VISIBILITY</th>
                            <th className="py-3.5 px-4 text-right">ACTION</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y text-slate-700">
                          {rowsToDisplay.length === 0 ? (
                            <tr>
                              <td colSpan={isAllAthletes ? 9 : 8} className="py-12 text-center text-slate-400 font-semibold space-y-1">
                                <p className="font-bold text-slate-600">
                                  {divisionRows.length === 0
                                    ? `No athletes match this sub-division (${selectedResultSubcategory}) yet.`
                                    : 'No athletes in this pool view.'}
                                </p>
                                {divisionRows.length === 0 && !isAllAthletes && (
                                  <p className="text-[11px] text-slate-400">
                                    Go back to the <strong className="text-blue-600 cursor-pointer" onClick={() => setSelectedResultSubcategory(ALL_ATHLETES)}>&quot;All Athletes&quot;</strong> folder to see every athlete in this category.
                                  </p>
                                )}
                              </td>
                            </tr>
                          ) : (
                            rowsToDisplay.map(({ row, result: resMatch, place }) => (
                              <tr key={row.key} className="hover:bg-slate-50 transition">
                                <td className="py-3 px-4 font-bold text-slate-400">{place}</td>
                                <td className="py-3 px-4">
                                  <div className="font-black text-slate-900">{row.playerName}</div>
                                  <div className="text-[11px] text-slate-400">
                                    {row.gender || 'Male'} {row.age ? `· ${row.age} Yrs` : ''}
                                  </div>
                                </td>
                                <td className="py-3 px-4 font-bold text-slate-700">{row.teamName}</td>
                                {isAllAthletes && (
                                  <td className="py-3 px-4 font-bold uppercase text-[11px] text-[#1E3A8A]">{row.subCategory}</td>
                                )}
                                <td className="py-3 px-4">
                                  {poolsAllowed ? (
                                    <select
                                      value={row.pool ?? ''}
                                      disabled={poolBusy}
                                      onChange={(e) =>
                                        runPoolAssign(targetEvId, row, e.target.value === '' ? null : Number(e.target.value))
                                      }
                                      aria-label={`Pool for ${row.playerName}`}
                                      className="px-2 py-1 border border-slate-200 rounded-lg bg-white font-bold text-slate-700 text-[11px] outline-none disabled:opacity-60"
                                    >
                                      <option value="">Unassigned</option>
                                      {Array.from({ length: Math.max(maxPool, row.pool || 0, 2) }, (_, i) => i + 1).map((p) => (
                                        <option key={p} value={p}>
                                          Pool {p}
                                        </option>
                                      ))}
                                      {maxPool > 0 && <option value={maxPool + 1}>+ New Pool {maxPool + 1}</option>}
                                    </select>
                                  ) : (
                                    <span className="text-[11px] font-bold text-slate-500">{poolLabel(row.pool)}</span>
                                  )}
                                </td>
                                <td className="py-3 px-4 font-mono font-black text-slate-900">
                                  {formatScore(resMatch?.score) || <span className="text-slate-300">—</span>}
                                </td>
                                <td className="py-3 px-4">
                                  {resMatch?.position ? (
                                    <ResultBadge position={resMatch.position} />
                                  ) : (
                                    <span className="text-slate-400 italic">{resMatch ? 'Pending' : 'Unassigned'}</span>
                                  )}
                                </td>
                                <td className="py-3 px-4">
                                  {resMatch ? (
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        if (await handleToggleResult(String(resMatch._id))) {
                                          showNotice('Result visibility updated.', 'success');
                                        }
                                      }}
                                      className={`px-3 py-1 rounded-full text-[11px] font-black uppercase cursor-pointer transition border ${
                                        resMatch.isPublished ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'
                                      }`}
                                    >
                                      {resMatch.isPublished ? '🌐 Published' : '🔒 Draft'}
                                    </button>
                                  ) : (
                                    <span className="text-slate-400">—</span>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1.5">
                                    {resMatch && (
                                      <button
                                        type="button"
                                        onClick={() => openResultCard(selectedResultEvent, resMatch)}
                                        title="View / print result card"
                                        className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl font-bold text-xs cursor-pointer transition inline-flex items-center gap-1"
                                      >
                                        <FileText className="w-3.5 h-3.5" />
                                        <span>Card</span>
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setAssigningPlayer({ slot: rowToScoringSlot(targetEvId, row), existing: resMatch || null })
                                      }
                                      className="px-3.5 py-1.5 bg-[#1E3A8A] hover:bg-blue-900 text-white rounded-xl font-bold text-xs cursor-pointer shadow-xs transition"
                                    >
                                      {resMatch ? 'Edit Result' : 'Score / Medal'}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* TAB 9: USERS */}
          {activeNav === 'Overall Standings' && (
            <OverallStandingsTab events={events} matches={(team) => search.fields([team.displayName, team.teamName, team.city])} onNotice={showNotice} />
          )}

          {activeNav === 'Users' && (
            <div className="space-y-6 animate-in fade-in">
              <div className="bg-white p-6 rounded-2xl border shadow-2xs">
                <h2 className="text-xl font-black text-slate-900">Coaches &amp; Users</h2>
                <p className="text-xs text-slate-500 mt-0.5">Accounts registered in tournament portal.</p>
              </div>
              <div className="bg-white rounded-2xl border shadow-2xs overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b bg-slate-50 text-[11px] font-black text-slate-400 uppercase">
                      <th className="py-4 px-6">#</th>
                      <th className="py-4 px-6">NAME</th>
                      <th className="py-4 px-6">EMAIL</th>
                      <th className="py-4 px-6">ROLE</th>
                      <th className="py-4 px-6">CREATED DATE</th>
                      <th className="py-4 px-6">STATUS</th>
                      <th className="py-4 px-6 text-right">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-slate-700">
                    {searchedUsers.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-500 font-medium">
                          {isSearching ? <>No matches found for &lsquo;{search.query}&rsquo;</> : 'No users found.'}
                        </td>
                      </tr>
                    ) : (
                      searchedUsers.map((u, idx) => {
                        const userId = u._id || u.id || String(idx);
                        const createdDate = u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
                        return (
                          <tr key={userId} className="hover:bg-slate-50 transition">
                            <td className="py-4 px-6 font-bold text-slate-400">{idx + 1}</td>
                            <td className="py-4 px-6 font-black text-slate-900">{u.name || 'Unnamed User'}</td>
                            <td className="py-4 px-6 text-slate-500 font-mono text-[11px]">{u.email}</td>
                            <td className="py-4 px-6 font-bold capitalize">
                              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase ${
                                (u.role || '').toLowerCase() === 'admin' ? 'bg-purple-50 text-purple-700 border border-purple-200' : 'bg-blue-50 text-blue-700 border border-blue-200'
                              }`}>
                                {u.role || 'Coach'}
                              </span>
                            </td>
                            <td className="py-4 px-6 text-slate-600 font-medium">{createdDate}</td>
                            <td className="py-4 px-6">
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Active
                              </span>
                            </td>
                            <td className="py-4 px-6 text-right">
                              <button
                                type="button"
                                onClick={() => setInlineConfirmation({
                                  actionType: 'delete_user',
                                  id: userId,
                                  title: u.name || u.email || 'User Account'
                                })}
                                className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer border border-red-100"
                                title="Delete User Account"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 10: SETTINGS */}
          {activeNav === 'Settings' && (
            <div className="space-y-6 animate-in fade-in max-w-2xl">
              <div className="bg-white p-6 rounded-2xl border shadow-2xs">
                <h2 className="text-xl font-black text-slate-900">Platform Settings</h2>
                <p className="text-xs text-slate-500 mt-0.5">Manage communication numbers, title, address, and email addresses.</p>
              </div>

              {settingsSaved && (
                <div className="p-3 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-xl border border-emerald-200 flex items-center gap-2">
                  <Check className="w-4 h-4" /> Settings updated successfully!
                </div>
              )}

              <form onSubmit={handleSaveSettings} className="bg-white p-8 rounded-3xl border shadow-2xs space-y-4 text-xs font-semibold">
                <div>
                  <label className="block text-slate-700 uppercase mb-1">Website Title</label>
                  <input
                    type="text"
                    value={settingsForm.websiteName}
                    onChange={(e) => setSettingsForm({ ...settingsForm, websiteName: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 uppercase mb-1">Contact Email</label>
                  <input
                    type="email"
                    value={settingsForm.contactEmail}
                    onChange={(e) => setSettingsForm({ ...settingsForm, contactEmail: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 uppercase mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={settingsForm.contactPhone}
                    onChange={(e) => setSettingsForm({ ...settingsForm, contactPhone: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 uppercase mb-1">Headquarters Address</label>
                  <input
                    type="text"
                    value={settingsForm.address}
                    onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border rounded-xl outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                  />
                </div>
                <button type="submit" className="px-6 py-2.5 bg-[#1E3A8A] hover:bg-blue-900 text-white rounded-xl font-bold cursor-pointer transition">
                  Save Settings
                </button>
              </form>
            </div>
          )}

          {/* TAB 11: ACTIVITY LOGS */}
          {activeNav === 'Activity Logs' && (
            <div className="space-y-6 animate-in fade-in">
              <div className="bg-white p-6 rounded-2xl border shadow-2xs">
                <h2 className="text-xl font-black text-slate-900">System Logs</h2>
                <p className="text-xs text-slate-500 mt-0.5">Real-time audit trail of actions taken by administrators.</p>
              </div>
              <div className="bg-white rounded-2xl border shadow-2xs overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b bg-slate-50 text-[11px] font-black text-slate-400 uppercase">
                      <th className="py-4 px-6">#</th>
                      <th className="py-4 px-6">ACTION</th>
                      <th className="py-4 px-6">USER</th>
                      <th className="py-4 px-6">DATE &amp; TIME</th>
                      <th className="py-4 px-6 text-right">IP ADDRESS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-slate-700">
                    {searchedLogs.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-500 font-medium">
                          {isSearching ? <>No matches found for &lsquo;{search.query}&rsquo;</> : 'No activity recorded yet.'}
                        </td>
                      </tr>
                    )}
                    {searchedLogs.map((l: any, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="py-4 px-6 font-bold text-slate-400">{idx + 1}</td>
                        <td className="py-4 px-6 font-bold text-slate-900">{l.action}</td>
                        <td className="py-4 px-6">{l.user || 'Admin'}</td>
                        <td className="py-4 px-6 text-slate-500">{new Date(l.date || l.createdAt).toLocaleString()}</td>
                        <td className="py-4 px-6 text-right font-mono text-slate-400">{l.ipAddress || '105.128.36.1'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 12: NOTIFICATIONS */}
          {activeNav === 'Notifications' && (
            <div className="space-y-6 animate-in fade-in max-w-3xl">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-black text-slate-900">Notifications</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Real-time alerts, approvals, and team registrations.</p>
                </div>
                <button
                  onClick={async () => {
                    try {
                      await api.patch('/admin/notifications/read-all');
                    } catch (e) {}
                    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
                    fetchAdminData();
                  }}
                  className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  Mark all as read
                </button>
              </div>

              {(() => {
                let displayList = Array.isArray(notifications) && notifications.length > 0 ? [...notifications] : [];

                if (displayList.length === 0 && Array.isArray(registrations) && registrations.length > 0) {
                  displayList = registrations.map((r: any) => ({
                    _id: r._id,
                    title: 'New Team Registration',
                    message: `Team "${r.teamName || r.teamId?.teamName || 'New Team'}" submitted registration for ${r.eventTitle || 'Tournament'} (${getAthletes(r).length} athletes).`,
                    isRead: (r.registrationStatus || r.status || '').toLowerCase() === 'approved',
                    createdAt: r.createdAt || new Date(),
                  }));
                }

                if (isSearching) {
                  // Generated notifications carry the id of their registration.
                  const foundIds = new Set(registrations.filter(search.registration).map((r) => getRegId(r)));
                  displayList = displayList.filter(
                    (n: any) => search.fields([n.title, n.message, n.type]) || foundIds.has(String(n._id || ''))
                  );
                  if (displayList.length === 0) return <SearchEmpty query={search.query} onClear={clearSearch} />;
                }

                if (displayList.length === 0) {
                  return (
                    <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-2xs space-y-2">
                      <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto text-sm font-bold">
                        ✓
                      </div>
                      <h4 className="text-sm font-black text-slate-900">All caught up!</h4>
                      <p className="text-xs text-slate-500">There are no pending alerts or notifications at this moment.</p>
                    </div>
                  );
                }

                return (
                  <div className="bg-white rounded-3xl border border-slate-200 shadow-2xs divide-y divide-slate-100 overflow-hidden">
                    {displayList.map((n: any, idx: number) => {
                      const isRead = n.isRead || n.read;
                      return (
                        <div
                          key={n._id || idx}
                          className={`p-4 sm:p-5 flex items-center justify-between gap-4 text-xs transition ${
                            isRead ? 'bg-white' : 'bg-red-50/20'
                          }`}
                        >
                          <div className="flex items-start gap-3.5 min-w-0">
                            <span
                              className={`w-2.5 h-2.5 rounded-full flex-shrink-0 mt-1.5 ${
                                isRead ? 'bg-slate-300' : 'bg-[#E63946] animate-pulse'
                              }`}
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-black text-slate-900 truncate">
                                  {n.title || 'System Notification'}
                                </span>
                                {!isRead && (
                                  <span className="px-2 py-0.5 rounded-full text-[11px] font-black uppercase bg-red-100 text-red-700">
                                    NEW
                                  </span>
                                )}
                              </div>
                              <p className="text-slate-600 text-xs mt-1 leading-relaxed">{n.message}</p>
                            </div>
                          </div>
                          <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap self-start mt-1">
                            {n.createdAt ? new Date(n.createdAt).toLocaleTimeString() : 'Today'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}

          {/* TAB 13: PROFILE */}
          {activeNav === 'Profile' && (
            <div className="space-y-6 animate-in fade-in max-w-2xl">
              <div className="bg-white rounded-3xl border p-8 shadow-2xs flex justify-between items-center">
                <div className="flex items-center gap-5">
                  <div className="w-16 h-16 rounded-2xl bg-[#0B132B] text-white flex items-center justify-center font-black text-2xl">A</div>
                  <div>
                    <h2 className="text-xl font-black text-slate-900">Admin</h2>
                    <p className="text-xs text-slate-500">Master admin session</p>
                    <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700">Master Secret Key Active</span>
                  </div>
                </div>
                <button onClick={handleSignOut} className="px-4 py-2 bg-red-50 text-red-600 rounded-xl text-xs font-bold cursor-pointer hover:bg-red-100 transition">Sign Out</button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* CREATE EVENT MODAL */}
      {showCreateEventModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl relative my-8 border border-slate-100 max-h-[88vh] overflow-y-auto space-y-5">
            <div className="flex justify-between items-start pb-3 border-b">
              <div>
                <h3 className="text-xl font-black text-slate-900">Add New Event</h3>
                <p className="text-xs text-slate-500 mt-0.5">Attach Cover Banner, Rule Book, Bank Details, and Dual-Currency Categories.</p>
              </div>
              <button onClick={() => setShowCreateEventModal(false)} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleCreateEvent} className="space-y-5 text-xs font-semibold">
              <div>
                <label className="block text-xs font-black uppercase text-slate-700 mb-1.5">COVER IMAGE BANNER</label>
                <input type="file" accept="image/*" onChange={(e) => setCoverFile(e.target.files?.[0] || null)} className="w-full text-xs text-slate-500 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:bg-blue-50 file:text-[#1E3A8A] file:font-bold file:cursor-pointer" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-black uppercase text-slate-700 mb-1">EVENT NAME *</label>
                  <input type="text" required value={eventForm.title} onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })} className="w-full px-4 py-2.5 text-xs border border-slate-200 rounded-xl outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase text-slate-700 mb-1">TYPE</label>
                  <select value={eventForm.eventType} onChange={(e) => setEventForm({ ...eventForm, eventType: e.target.value })} className="w-full px-3 py-2.5 text-xs border rounded-xl bg-white">
                    <option value="online">Online</option>
                    <option value="physical">Physical (Offline)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase text-slate-700 mb-1">EVENT DESCRIPTION</label>
                <textarea
                  rows={3}
                  placeholder="Enter detailed tournament overview, venue, eligibility rules, and important notices..."
                  value={eventForm.description}
                  onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                  className="w-full px-4 py-2.5 text-xs border border-slate-200 rounded-xl outline-none resize-none focus:ring-2 focus:ring-[#1E3A8A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Tournament Date *</label>
                  <input type="date" required value={eventForm.eventDate} onChange={(e) => setEventForm({ ...eventForm, eventDate: e.target.value })} className="w-full px-3 py-2 text-xs border rounded-xl bg-white" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Standard Deadline *</label>
                  <input type="date" required value={eventForm.standardDeadline} onChange={(e) => setEventForm({ ...eventForm, standardDeadline: e.target.value })} className="w-full px-3 py-2 text-xs border rounded-xl bg-white" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-red-600 mb-1">Late Fee Start Date *</label>
                  <input type="date" required value={eventForm.lateFeeStartDate} onChange={(e) => setEventForm({ ...eventForm, lateFeeStartDate: e.target.value })} className="w-full px-3 py-2 text-xs border border-red-200 rounded-xl bg-white text-red-700" />
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-black uppercase text-slate-700">RULE BOOK SPECIFICATION</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEventForm({ ...eventForm, ruleBookType: 'text' })}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer ${
                        eventForm.ruleBookType === 'text' ? 'bg-[#0B132B] text-white' : 'bg-white border text-slate-600'
                      }`}
                    >
                      Text Rules
                    </button>
                    <button
                      type="button"
                      onClick={() => setEventForm({ ...eventForm, ruleBookType: 'pdf' })}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer ${
                        eventForm.ruleBookType === 'pdf' ? 'bg-[#0B132B] text-white' : 'bg-white border text-slate-600'
                      }`}
                    >
                      Upload PDF File
                    </button>
                  </div>
                </div>
                {eventForm.ruleBookType === 'text' ? (
                  <textarea
                    rows={4}
                    placeholder="Paste tournament rules, weight limits, gear requirements, and scoring guide..."
                    value={eventForm.ruleBookText}
                    onChange={(e) => setEventForm({ ...eventForm, ruleBookText: e.target.value })}
                    className="w-full px-3 py-2 text-xs border rounded-xl bg-white outline-none resize-none"
                  />
                ) : (
                  <div>
                    <input
                      type="file"
                      accept="application/pdf"
                      onChange={(e) => setRuleBookPdfFile(e.target.files?.[0] || null)}
                      className="w-full text-xs text-slate-500 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-blue-50 file:text-[#1E3A8A] file:font-bold file:cursor-pointer"
                    />
                    {ruleBookPdfFile && (
                      <span className="text-[11px] text-emerald-600 font-bold mt-1 block">Selected: {ruleBookPdfFile.name}</span>
                    )}
                  </div>
                )}
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <label className="text-xs font-black uppercase text-slate-700 block">BANK PAYMENT CREDENTIALS</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Account Title</label>
                    <input
                      type="text"
                      placeholder="e.g. Team Kabirians / Organizer Name"
                      value={eventForm.accountTitle}
                      onChange={(e) => setEventForm({ ...eventForm, accountTitle: e.target.value })}
                      className="w-full px-3 py-2 text-xs border rounded-xl bg-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Bank Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Meezan Bank / HBL"
                      value={eventForm.bankName}
                      onChange={(e) => setEventForm({ ...eventForm, bankName: e.target.value })}
                      className="w-full px-3 py-2 text-xs border rounded-xl bg-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Account Number</label>
                    <input
                      type="text"
                      placeholder="e.g. 010203040506"
                      value={eventForm.accountNumber}
                      onChange={(e) => setEventForm({ ...eventForm, accountNumber: e.target.value })}
                      className="w-full px-3 py-2 text-xs border rounded-xl bg-white outline-none font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">IBAN</label>
                    <input
                      type="text"
                      placeholder="e.g. PK00MEZN00000000000000"
                      value={eventForm.iban}
                      onChange={(e) => setEventForm({ ...eventForm, iban: e.target.value })}
                      className="w-full px-3 py-2 text-xs border rounded-xl bg-white outline-none font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-black uppercase text-slate-700">EVENT CATEGORIES &amp; DUAL PRICING</label>
                  <span className="text-xs font-bold bg-blue-50 text-[#1E3A8A] px-2.5 py-0.5 rounded-full">{modalCategories.length} Categories Added</span>
                </div>

                {modalCategories.length > 0 && (
                  <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b bg-slate-50 text-[11px] font-black uppercase text-slate-400">
                          <th className="py-2.5 px-3">Category</th>
                          <th className="py-2.5 px-3">PKR Base/Late</th>
                          <th className="py-2.5 px-3">USD Base/Late</th>
                          <th className="py-2.5 px-3">Sub-Divisions</th>
                          <th className="py-2.5 px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {modalCategories.map((c, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3 font-bold text-slate-900">{c.name}</td>
                            <td className="py-2.5 px-3 font-mono font-bold">PKR {Number(c.fee ?? c.baseFee ?? 0).toLocaleString()} / +{Number(c.lateFee ?? 0).toLocaleString()}</td>
                            <td className="py-2.5 px-3 font-mono text-blue-700 font-bold">${c.baseFeeUSD || 20} / +${c.lateFeeUSD || 5}</td>
                            <td className="py-2.5 px-3 text-slate-500 truncate max-w-[150px]">{c.subcategories}</td>
                            <td className="py-2.5 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => setModalCategories(modalCategories.filter((_, i) => i !== idx))}
                                className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                                title="Remove category"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-2.5">
                  <div className="font-bold text-slate-800 text-[11px] uppercase">Add New Category:</div>
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                    <div className="sm:col-span-2">
                      <input type="text" placeholder="Category Name" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} className="w-full px-3 py-2 text-xs border rounded-xl outline-none" />
                    </div>
                    <div>
                      <input type="number" placeholder="PKR Base" value={newCatFee || ''} onChange={(e) => setNewCatFee(Number(e.target.value))} className="w-full px-3 py-2 text-xs border rounded-xl outline-none font-mono" />
                    </div>
                    <div>
                      <input type="number" placeholder="PKR Late" value={newCatLateFee || ''} onChange={(e) => setNewCatLateFee(Number(e.target.value))} className="w-full px-3 py-2 text-xs border border-red-200 text-red-700 rounded-xl outline-none font-mono" />
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      <input type="number" placeholder="$ USD" value={newCatFeeUSD || ''} onChange={(e) => setNewCatFeeUSD(Number(e.target.value))} className="w-full px-2 py-2 text-xs border border-blue-200 text-blue-800 rounded-xl outline-none font-mono" title="USD Base Fee" />
                      <input type="number" placeholder="+$ Late" value={newCatLateFeeUSD || ''} onChange={(e) => setNewCatLateFeeUSD(Number(e.target.value))} className="w-full px-2 py-2 text-xs border border-red-200 text-red-700 rounded-xl outline-none font-mono" title="USD Late Fee" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <input type="text" placeholder="Subcategories (Comma separated)" value={newCatSubs} onChange={(e) => setNewCatSubs(e.target.value)} className="flex-1 px-3 py-2 text-xs border rounded-xl outline-none" />
                    <button type="button" onClick={handleAddCategoryToModal} className="px-4 py-2 bg-[#1E3A8A] text-white text-xs font-bold rounded-xl cursor-pointer hover:bg-blue-900 transition shrink-0">+ Add Category</button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end items-center gap-3 pt-3 border-t">
                <button type="button" onClick={() => setShowCreateEventModal(false)} className="px-5 py-2.5 text-xs font-bold text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" disabled={eventPublishing} className="px-6 py-2.5 bg-[#0B132B] text-white font-bold text-xs rounded-xl shadow cursor-pointer">
                  {eventPublishing ? (publishStatusText || 'Publishing...') : 'Publish Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT EVENT MODAL */}
      {showEditEventModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl relative my-8 border border-slate-100 max-h-[88vh] overflow-y-auto space-y-5">
            <div className="flex justify-between items-start pb-3 border-b">
              <div>
                <h3 className="text-xl font-black text-slate-900">Edit Tournament</h3>
                <p className="text-xs text-slate-500 mt-0.5">Modify title, banner, rules, bank accounts, and dual-currency categories.</p>
              </div>
              <button onClick={() => { setShowEditEventModal(false); setEditingCatIndex(null); }} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleUpdateEvent} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-xs font-black uppercase text-slate-700 mb-1.5">COVER IMAGE BANNER</label>
                {editEventForm.existingCoverUrl && (
                  <div className="mb-2 h-32 w-full rounded-2xl overflow-hidden bg-slate-900 border border-slate-200">
                    <img src={editEventForm.existingCoverUrl} alt="Cover Preview" className="w-full h-full object-cover" />
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setEditCoverFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-500 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-blue-50 file:text-[#1E3A8A] file:font-bold file:cursor-pointer"
                />
                {editCoverFile && <span className="text-[11px] text-emerald-600 font-bold block mt-1">New banner selected: {editCoverFile.name}</span>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-black uppercase text-slate-700 mb-1">Event Name *</label>
                  <input type="text" required value={editEventForm.title} onChange={(e) => setEditEventForm({ ...editEventForm, title: e.target.value })} className="w-full px-4 py-2.5 text-xs border rounded-xl outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase text-slate-700 mb-1">Status</label>
                  <select value={editEventForm.status} onChange={(e) => setEditEventForm({ ...editEventForm, status: e.target.value })} className="w-full px-3 py-2.5 text-xs border rounded-xl bg-white">
                    <option value="upcoming">Upcoming</option>
                    <option value="live">Live</option>
                    <option value="closed">Closed</option>
                    <option value="ended">Ended</option>
                  </select>
                </div>

                <div className="sm:col-span-3 p-3 rounded-2xl border bg-slate-50 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    {editEventForm.videoSubmissionsOpen ? (
                      <div className="p-2 bg-emerald-100 text-emerald-700 rounded-xl">
                        <Check className="w-4 h-4" />
                      </div>
                    ) : (
                      <div className="p-2 bg-amber-100 text-amber-700 rounded-xl">
                        <Lock className="w-4 h-4" />
                      </div>
                    )}
                    <div>
                      <span className="text-xs font-black text-slate-900 block">
                        Video Submissions Portal Access
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium">
                        {editEventForm.videoSubmissionsOpen
                          ? 'UNLOCKED — Approved team heads can upload routine videos on Event Portal.'
                          : 'LOCKED — Video submissions section is completely locked for team heads on Event Portal.'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditEventForm({ ...editEventForm, videoSubmissionsOpen: !editEventForm.videoSubmissionsOpen })}
                    className={`px-3 py-1.5 rounded-xl font-bold text-xs cursor-pointer transition border ${
                      editEventForm.videoSubmissionsOpen
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                        : 'bg-amber-100 hover:bg-amber-200 text-amber-900 border-amber-300'
                    }`}
                  >
                    {editEventForm.videoSubmissionsOpen ? 'Unlocked (Click to Lock)' : 'Locked (Click to Unlock)'}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase text-slate-700 mb-1">Event Description</label>
                <textarea
                  rows={3}
                  value={editEventForm.description}
                  onChange={(e) => setEditEventForm({ ...editEventForm, description: e.target.value })}
                  className="w-full px-4 py-2.5 text-xs border rounded-xl outline-none resize-none focus:ring-2 focus:ring-[#1E3A8A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Tournament Date *</label>
                  <input type="date" required value={editEventForm.eventDate} onChange={(e) => setEditEventForm({ ...editEventForm, eventDate: e.target.value })} className="w-full px-3 py-2 text-xs border rounded-xl bg-white" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Standard Deadline *</label>
                  <input type="date" required value={editEventForm.standardDeadline} onChange={(e) => setEditEventForm({ ...editEventForm, standardDeadline: e.target.value })} className="w-full px-3 py-2 text-xs border rounded-xl bg-white" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-red-600 mb-1">Late Fee Start Date *</label>
                  <input type="date" required value={editEventForm.lateFeeStartDate} onChange={(e) => setEditEventForm({ ...editEventForm, lateFeeStartDate: e.target.value })} className="w-full px-3 py-2 text-xs border border-red-200 rounded-xl bg-white text-red-700" />
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-black uppercase text-slate-700">RULE BOOK SPECIFICATION</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditEventForm({ ...editEventForm, ruleBookType: 'text' })}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer ${
                        editEventForm.ruleBookType === 'text' ? 'bg-[#0B132B] text-white' : 'bg-white border text-slate-600'
                      }`}
                    >
                      Text Rules
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditEventForm({ ...editEventForm, ruleBookType: 'pdf' })}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer ${
                        editEventForm.ruleBookType === 'pdf' ? 'bg-[#0B132B] text-white' : 'bg-white border text-slate-600'
                      }`}
                    >
                      Upload PDF File
                    </button>
                  </div>
                </div>
                {editEventForm.ruleBookType === 'text' ? (
                  <textarea
                    rows={4}
                    value={editEventForm.ruleBookText}
                    onChange={(e) => setEditEventForm({ ...editEventForm, ruleBookText: e.target.value })}
                    className="w-full px-3 py-2 text-xs border rounded-xl bg-white outline-none resize-none"
                  />
                ) : (
                  <div className="space-y-2">
                    {editEventForm.existingPdfUrl && (
                      <div className="text-xs text-blue-700 font-bold flex items-center gap-2">
                        <span>Current Rulebook PDF:</span>
                        <a href={editEventForm.existingPdfUrl} target="_blank" rel="noreferrer" className="underline inline-flex items-center gap-1">
                          View PDF <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    )}
                    <input
                      type="file"
                      accept="application/pdf"
                      onChange={(e) => setEditRuleBookPdfFile(e.target.files?.[0] || null)}
                      className="w-full text-xs text-slate-500 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-blue-50 file:text-[#1E3A8A] file:font-bold file:cursor-pointer"
                    />
                    {editRuleBookPdfFile && (
                      <span className="text-[11px] text-emerald-600 font-bold block">New PDF selected: {editRuleBookPdfFile.name}</span>
                    )}
                  </div>
                )}
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <label className="text-xs font-black uppercase text-slate-700 block">BANK PAYMENT CREDENTIALS</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Account Title</label>
                    <input
                      type="text"
                      value={editEventForm.accountTitle}
                      onChange={(e) => setEditEventForm({ ...editEventForm, accountTitle: e.target.value })}
                      className="w-full px-3 py-2 text-xs border rounded-xl bg-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Bank Name</label>
                    <input
                      type="text"
                      value={editEventForm.bankName}
                      onChange={(e) => setEditEventForm({ ...editEventForm, bankName: e.target.value })}
                      className="w-full px-3 py-2 text-xs border rounded-xl bg-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Account Number</label>
                    <input
                      type="text"
                      value={editEventForm.accountNumber}
                      onChange={(e) => setEditEventForm({ ...editEventForm, accountNumber: e.target.value })}
                      className="w-full px-3 py-2 text-xs border rounded-xl bg-white outline-none font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">IBAN</label>
                    <input
                      type="text"
                      value={editEventForm.iban}
                      onChange={(e) => setEditEventForm({ ...editEventForm, iban: e.target.value })}
                      className="w-full px-3 py-2 text-xs border rounded-xl bg-white outline-none font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-black uppercase text-slate-700">TOURNAMENT CATEGORIES ({editCategories.length})</label>
                </div>
                {editCategories.length > 0 && (
                  <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b bg-slate-50 text-[11px] font-black uppercase text-slate-400">
                          <th className="py-2.5 px-3">Category</th>
                          <th className="py-2.5 px-3">PKR Base/Late</th>
                          <th className="py-2.5 px-3">USD Base/Late</th>
                          <th className="py-2.5 px-3">Sub-Divisions</th>
                          <th className="py-2.5 px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {editCategories.map((c, idx) => editingCatIndex === idx ? (
                          <tr key={`edit-${idx}`} className="bg-blue-50/70 border-y-2 border-blue-300">
                            <td colSpan={5} className="p-3 sm:p-4">
                              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-blue-300 shadow-md space-y-3 animate-in fade-in">
                                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                                  <div className="text-[11px] font-black text-blue-900 uppercase flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />
                                    <span>Editing Category #{idx + 1}: &ldquo;{c.name}&rdquo;</span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={handleCancelCategoryInEditModal}
                                    className="text-[11px] font-bold text-slate-500 hover:text-slate-800 underline cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                                  <div className="sm:col-span-2">
                                    <label className="block text-[11px] font-black text-slate-500 uppercase mb-0.5">Category Name</label>
                                    <input
                                      type="text"
                                      placeholder="Category Name"
                                      value={newEditCatName}
                                      onChange={(e) => setNewEditCatName(e.target.value)}
                                      className="w-full px-3 py-1.5 text-xs border rounded-lg outline-none focus:border-blue-600 font-bold"
                                      autoFocus
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-black text-slate-500 uppercase mb-0.5">PKR Base Fee</label>
                                    <input
                                      type="number"
                                      placeholder="PKR Base"
                                      value={newEditCatFee || ''}
                                      onChange={(e) => setNewEditCatFee(Number(e.target.value))}
                                      className="w-full px-3 py-1.5 text-xs border rounded-lg outline-none font-mono"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-black text-red-600 uppercase mb-0.5">PKR Late Fee</label>
                                    <input
                                      type="number"
                                      placeholder="PKR Late"
                                      value={newEditCatLateFee || ''}
                                      onChange={(e) => setNewEditCatLateFee(Number(e.target.value))}
                                      className="w-full px-3 py-1.5 text-xs border border-red-200 text-red-700 rounded-lg outline-none font-mono"
                                    />
                                  </div>
                                  <div className="grid grid-cols-2 gap-1">
                                    <div>
                                      <label className="block text-[11px] font-black text-blue-700 uppercase mb-0.5">$ USD</label>
                                      <input
                                        type="number"
                                        placeholder="$"
                                        value={newEditCatFeeUSD || ''}
                                        onChange={(e) => setNewEditCatFeeUSD(Number(e.target.value))}
                                        className="w-full px-2 py-1.5 text-xs border border-blue-200 text-blue-800 rounded-lg outline-none font-mono"
                                        title="USD Base Fee"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[11px] font-black text-red-600 uppercase mb-0.5">+$ Late</label>
                                      <input
                                        type="number"
                                        placeholder="+$"
                                        value={newEditCatLateFeeUSD || ''}
                                        onChange={(e) => setNewEditCatLateFeeUSD(Number(e.target.value))}
                                        className="w-full px-2 py-1.5 text-xs border border-red-200 text-red-700 rounded-lg outline-none font-mono"
                                        title="USD Late Fee"
                                      />
                                    </div>
                                  </div>
                                </div>
                                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                                  <div className="flex-1">
                                    <label className="block text-[11px] font-black text-slate-500 uppercase mb-0.5">Subcategories (Comma separated)</label>
                                    <input
                                      type="text"
                                      placeholder="e.g. Under 54 kg, Under 58 kg"
                                      value={newEditCatSubs}
                                      onChange={(e) => setNewEditCatSubs(e.target.value)}
                                      className="w-full px-3 py-1.5 text-xs border rounded-lg outline-none"
                                    />
                                  </div>
                                  <div className="flex items-end gap-2 shrink-0 pt-1 sm:pt-0">
                                    <button
                                      type="button"
                                      onClick={handleSaveCategoryInEditModal}
                                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg cursor-pointer transition flex items-center gap-1.5 shadow-sm"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      <span>Save Changes</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={handleCancelCategoryInEditModal}
                                      className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg cursor-pointer transition"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        ) : (



                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3 font-bold text-slate-900">{c.name}</td>
                            <td className="py-2.5 px-3 font-mono font-bold">PKR {Number(c.fee ?? c.baseFee ?? 0).toLocaleString()} / +{Number(c.lateFee ?? 0).toLocaleString()}</td>
                            <td className="py-2.5 px-3 font-mono text-blue-700 font-bold">${c.baseFeeUSD || 20} / +${c.lateFeeUSD || 5}</td>
                            <td className="py-2.5 px-3 text-slate-500 truncate max-w-[150px]">{c.subcategories}</td>
                            <td className="py-2.5 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => handleStartEditCategoryInModal(idx)}
                                className={`p-1.5 rounded-lg cursor-pointer transition mr-1.5 ${
                                  editingCatIndex === idx
                                    ? 'bg-blue-600 text-white shadow-xs'
                                    : 'text-blue-600 hover:text-blue-800 hover:bg-blue-100/70'
                                }`}
                                title="Edit this category"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveCategoryInEditModal(idx)}
                                className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                                title="Remove category"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-slate-800 text-[11px] uppercase flex items-center gap-1.5">
                      {editingCatIndex !== null ? (
                        <>
                          <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />
                          <span className="text-blue-900 font-black">
                            Inline Edit Active Above (&ldquo;{editCategories[editingCatIndex]?.name}&rdquo;)
                          </span>
                        </>
                      ) : (
                        <span>+ Add Category:</span>
                      )}
                    </div>
                    {editingCatIndex !== null && (
                      <button
                        type="button"
                        onClick={handleCancelCategoryInEditModal}
                        className="text-[11px] font-bold text-slate-500 hover:text-slate-800 underline cursor-pointer"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                    <div className="sm:col-span-2">
                      <input type="text" placeholder="Category Name" value={newEditCatName} onChange={(e) => setNewEditCatName(e.target.value)} className="w-full px-3 py-2 text-xs border rounded-xl outline-none" />
                    </div>
                    <div>
                      <input type="number" placeholder="PKR Base" value={newEditCatFee || ''} onChange={(e) => setNewEditCatFee(Number(e.target.value))} className="w-full px-3 py-2 text-xs border rounded-xl outline-none font-mono" />
                    </div>
                    <div>
                      <input type="number" placeholder="PKR Late" value={newEditCatLateFee || ''} onChange={(e) => setNewEditCatLateFee(Number(e.target.value))} className="w-full px-3 py-2 text-xs border border-red-200 text-red-700 rounded-xl outline-none font-mono" />
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      <input type="number" placeholder="$ USD" value={newEditCatFeeUSD || ''} onChange={(e) => setNewEditCatFeeUSD(Number(e.target.value))} className="w-full px-2 py-2 text-xs border border-blue-200 text-blue-800 rounded-xl outline-none font-mono" title="USD Base Fee" />
                      <input type="number" placeholder="+$ Late" value={newEditCatLateFeeUSD || ''} onChange={(e) => setNewEditCatLateFeeUSD(Number(e.target.value))} className="w-full px-2 py-2 text-xs border border-red-200 text-red-700 rounded-xl outline-none font-mono" title="USD Late Fee" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <input type="text" placeholder="Subcategories (Comma separated)" value={newEditCatSubs} onChange={(e) => setNewEditCatSubs(e.target.value)} className="flex-1 px-3 py-2 text-xs border rounded-xl outline-none" />
                    {editingCatIndex !== null ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={handleSaveCategoryInEditModal}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl cursor-pointer transition flex items-center gap-1.5 shadow-sm"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Update Category</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleCancelCategoryInEditModal}
                          className="px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-xl cursor-pointer transition"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleAddCategoryInEditModal}
                        className="px-4 py-2 bg-[#1E3A8A] text-white text-xs font-bold rounded-xl cursor-pointer hover:bg-blue-900 transition shrink-0"
                      >
                        + Add Category
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end items-center gap-3 pt-3 border-t">
                <button type="button" onClick={() => { setShowEditEventModal(false); setEditingCatIndex(null); }} className="px-5 py-2.5 text-xs font-bold text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" disabled={editUpdating} className="px-6 py-2.5 bg-[#1E3A8A] text-white font-bold text-xs rounded-xl shadow cursor-pointer">
                  {editUpdating ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD SINGLE CATEGORY MODAL */}
      {showAddSingleCategoryModal && selectedCatEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-2 border-b">
              <h3 className="text-base font-black text-slate-900">Add Category to Tournament</h3>
              <button onClick={() => setShowAddSingleCategoryModal(false)} className="cursor-pointer"><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleCreateSingleCategory} className="space-y-3 text-xs font-semibold">
              <div>
                <label className="block text-slate-700 uppercase mb-1">Category Name *</label>
                <input type="text" required value={singleCatForm.name} onChange={(e) => setSingleCatForm({ ...singleCatForm, name: e.target.value })} className="w-full px-3 py-2 border rounded-xl outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-700 uppercase mb-1">Base Fee (PKR) *</label>
                  <input type="number" required value={singleCatForm.baseFee} onChange={(e) => setSingleCatForm({ ...singleCatForm, baseFee: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-xl outline-none font-mono" />
                </div>
                <div>
                  <label className="block text-red-600 uppercase mb-1">Late Fee (PKR)</label>
                  <input type="number" value={singleCatForm.lateFee} onChange={(e) => setSingleCatForm({ ...singleCatForm, lateFee: Number(e.target.value) })} className="w-full px-3 py-2 border border-red-200 text-red-700 rounded-xl outline-none font-mono" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-blue-700 uppercase mb-1">Base Fee (USD $)</label>
                  <input type="number" value={singleCatForm.baseFeeUSD} onChange={(e) => setSingleCatForm({ ...singleCatForm, baseFeeUSD: Number(e.target.value) })} className="w-full px-3 py-2 border border-blue-200 text-blue-800 rounded-xl outline-none font-mono" />
                </div>
                <div>
                  <label className="block text-red-700 uppercase mb-1">Late Fee (USD $)</label>
                  <input type="number" value={singleCatForm.lateFeeUSD} onChange={(e) => setSingleCatForm({ ...singleCatForm, lateFeeUSD: Number(e.target.value) })} className="w-full px-3 py-2 border border-red-200 text-red-700 rounded-xl outline-none font-mono" />
                </div>
              </div>
              <div>
                <label className="block text-slate-700 uppercase mb-1">Sub-Categories (Weight / Divisions)</label>
                <input type="text" value={singleCatForm.subcategories} onChange={(e) => setSingleCatForm({ ...singleCatForm, subcategories: e.target.value })} className="w-full px-3 py-2 border rounded-xl outline-none" />
              </div>
              <button type="submit" className="w-full py-2.5 bg-[#1E3A8A] text-white rounded-xl font-bold mt-2 shadow-xs cursor-pointer hover:bg-blue-900 transition">Save Category</button>
            </form>
          </div>
        </div>
      )}

   {/* MODAL: EVENT STATS, STATUS CHANGE, EDIT & DELETE */}
{selectedEventStats && (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in overflow-y-auto"
    onClick={() => setSelectedEventStats(null)}
  >
    <div
      className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl relative border border-slate-100 space-y-5 my-8"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex justify-between items-center pb-3 border-b">
        <div>
          <span className="text-[11px] font-black uppercase text-red-600 tracking-wider block">
            Tournament Management &amp; Status Control
          </span>
          <h3 className="text-xl font-black text-slate-900">{selectedEventStats.title}</h3>
        </div>
        <button
          type="button"
          onClick={() => setSelectedEventStats(null)}
          className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="space-y-4 text-xs font-semibold">
        {/* Status Changer */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
          <label className="block text-slate-700 uppercase font-black">Tournament Status (Live / Upcoming / Closed / Ended)</label>
          <div className="flex items-center gap-2 flex-wrap">
            {['upcoming', 'live', 'closed', 'ended'].map((st) => {
              const currentEvStatus = selectedEventStats.status || 'upcoming';
              const isSelected = currentEvStatus === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={async () => {
                    try {
                      await api.put(`/events/${selectedEventStats._id}/status`, { status: st });
                      setSelectedEventStats({ ...selectedEventStats, status: st });
                      fetchAdminData();
                      showNotice(`Tournament status successfully changed to ${st.toUpperCase()}!`, 'success');
                    } catch (err: any) {
                      showNotice('Could not update the status. Please try again.', 'error');
                    }
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#E63946] text-white shadow-md'
                      : 'bg-white border text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {st}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Changing the status immediately updates event availability in the Team Head portal and on the public site.
          </p>
        </div>

        {/* Quick Details View */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
            <span className="text-slate-400 block uppercase text-[11px]">Event Type</span>
            <span className="font-black text-slate-900 uppercase mt-0.5 block">{selectedEventStats.eventType}</span>
          </div>
          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
            <span className="text-slate-400 block uppercase text-[11px]">Tournament Date</span>
            <span className="font-black text-slate-900 mt-0.5 block">{new Date(selectedEventStats.eventDate).toLocaleDateString()}</span>
          </div>
          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
            <span className="text-slate-400 block uppercase text-[11px]">Standard Deadline</span>
            <span className="font-black text-slate-900 mt-0.5 block">{new Date(selectedEventStats.standardDeadline || selectedEventStats.registrationDeadline).toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      <div className="flex justify-between items-center pt-3 border-t">
        {/* Delete Tournament Button */}
        <button
          type="button"
          onClick={() => {
            const evId = selectedEventStats._id;
            const evTitle = selectedEventStats.title;
            setSelectedEventStats(null);
            setInlineConfirmation({
              actionType: 'delete_event',
              id: evId,
              title: evTitle,
            });
          }}
          className="px-4 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl font-bold text-xs cursor-pointer transition flex items-center gap-1.5 border border-red-200"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete Event</span>
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              const evToEdit = selectedEventStats;
              setSelectedEventStats(null);
              handleOpenEditEvent(evToEdit);
            }}
            className="px-5 py-2.5 bg-[#1E3A8A] hover:bg-blue-900 text-white rounded-xl font-bold text-xs cursor-pointer transition shadow-xs"
          >
            Open Full Edit Form
          </button>
          <button
            type="button"
            onClick={() => setSelectedEventStats(null)}
            className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs cursor-pointer transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  </div>
)}

      {/* MODAL: PAYMENT VERIFICATION & MULTI-RECEIPT INSPECTION WITH EDITABLE FEES */}
      {selectedPaymentProof && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs p-3 sm:p-6 flex justify-center items-start animate-in fade-in"
          onClick={() => setSelectedPaymentProof(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-4xl w-full p-5 sm:p-7 shadow-2xl relative border border-slate-200 space-y-6 my-auto max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex justify-between items-start pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-black text-slate-900 tracking-tight">
                    Payment Verification &amp; Slips
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-blue-50 text-[#1E3A8A] border border-blue-200">
                    {selectedPaymentSlips.length} {selectedPaymentSlips.length === 1 ? 'Receipt' : 'Receipts'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Inspect attached bank receipts, adjust verified fees per batch, and verify registration.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPaymentProof(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl cursor-pointer transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Team Summary Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px] font-bold uppercase">Team Name</span>
                <span className="font-black text-slate-900 truncate block">
                  {selectedPaymentProof.teamName || selectedPaymentProof.teamId?.teamName || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px] font-bold uppercase">Currency</span>
                <span className="font-black text-slate-800">
                  {isInternationalReg(selectedPaymentProof) ? 'USD ($)' : 'PKR (Rs)'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px] font-bold uppercase">Total Athletes</span>
                <span className="font-black text-slate-800">
                  {getAthletes(selectedPaymentProof).length} Athletes
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px] font-bold uppercase">Total Verified Fee</span>
                <span className="font-black text-emerald-700 text-sm">
                  {isInternationalReg(selectedPaymentProof) ? '$' : 'Rs'}{' '}
                  {totalVerifiedModalAmount.toLocaleString()}{' '}
                  {isInternationalReg(selectedPaymentProof) ? 'USD' : 'PKR'}
                </span>
              </div>
            </div>

            {/* Multi-Receipt Filter Tabs (if more than 1 slip) */}
            {selectedPaymentSlips.length > 1 && (
              <div className="flex flex-wrap items-center gap-2 bg-slate-100/70 p-2 rounded-2xl border border-slate-200 text-xs">
                <span className="text-[11px] font-black uppercase text-slate-400 mr-1">View Receipts:</span>
                <button
                  type="button"
                  onClick={() => setActiveSlipTab('all')}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                    activeSlipTab === 'all'
                      ? 'bg-[#1E3A8A] text-white shadow-2xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  All Receipts ({selectedPaymentSlips.length})
                </button>
                {selectedPaymentSlips.map((s: any, idx: number) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveSlipTab(idx)}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                      activeSlipTab === idx
                        ? 'bg-purple-600 text-white shadow-2xs'
                        : 'bg-white text-purple-700 border border-purple-200 hover:bg-purple-50'
                    }`}
                  >
                    Receipt #{idx + 1} (Batch #{s.batchNumber})
                  </button>
                ))}
              </div>
            )}

            {/* Receipts List */}
            <div className="space-y-4">
              {selectedPaymentSlips
                .filter((_: any, idx: number) => activeSlipTab === 'all' || activeSlipTab === idx)
                .map((slip: any, idx: number) => {
                  const slipKey = slip.batchId ? `${slip.batchId}_${idx}` : `slip_${idx}`;
                  const currentSlipFee =
                    perSlipAmounts[slipKey] !== undefined
                      ? perSlipAmounts[slipKey]
                      : Number(slip.amountPaid !== undefined ? slip.amountPaid : (slip.amountDue || 0));

                  const isSlipApproved = (slip.status || '').toLowerCase() === 'approved';
                  const isSlipPending =
                    (slip.status || '').toLowerCase() === 'under_review' ||
                    (slip.status || '').toLowerCase() === 'pending';

                  return (
                    <div
                      key={idx}
                      className="p-4 sm:p-5 bg-slate-50/70 rounded-3xl border border-slate-200 shadow-2xs space-y-4 transition"
                    >
                      <div className="flex justify-between items-center pb-2 border-b border-slate-200/60">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-lg bg-[#0B132B] text-white flex items-center justify-center font-black text-xs">
                            #{idx + 1}
                          </span>
                          <h4 className="font-black text-sm text-slate-900">
                            Payment Receipt #{idx + 1}{' '}
                            <span className="text-purple-700 font-bold ml-1">
                              (Batch #{slip.batchNumber})
                            </span>
                          </h4>
                        </div>
                        <span
                          className={`px-3 py-0.5 rounded-full text-[11px] font-black uppercase ${
                            isSlipApproved
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : isSlipPending
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-red-50 text-red-700 border border-red-200'
                          }`}
                        >
                          {isSlipApproved ? 'Approved' : isSlipPending ? 'Pending' : 'Rejected'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                        {/* Receipt Image Box */}
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-slate-700 uppercase text-[11px]">
                              Receipt Image / Slip
                            </span>
                            {slip.slipUrl && (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setZoomedReceiptUrl(slip.slipUrl)}
                                  className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  <span>Zoom High-Res</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    downloadReceiptImage(
                                      slip.slipUrl,
                                      `Receipt_Batch_${slip.batchNumber}_${slip.transactionId}.jpg`
                                    )
                                  }
                                  className="text-[11px] font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  <span>Download</span>
                                </button>
                              </div>
                            )}
                          </div>

                          <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white h-56 flex items-center justify-center p-2 relative group shadow-2xs">
                            {slip.slipUrl ? (
                              <img
                                src={slip.slipUrl}
                                alt={`Batch #${slip.batchNumber} Receipt`}
                                className="w-full h-full object-contain cursor-pointer transition group-hover:scale-102"
                                onClick={() => setZoomedReceiptUrl(slip.slipUrl)}
                              />
                            ) : (
                              <div className="text-center p-4">
                                <AlertCircle className="w-6 h-6 text-slate-300 mx-auto mb-1.5" />
                                <p className="text-xs font-semibold text-slate-400">
                                  No receipt image attached
                                </p>
                                <span className="text-[11px] text-slate-400 font-mono">
                                  Tx ID: {slip.transactionId || 'None'}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Slip Details & Editable Fee */}
                        <div className="space-y-3">
                          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-2 text-xs shadow-2xs">
                            <div className="flex justify-between items-center py-0.5 border-b border-slate-100">
                              <span className="text-slate-400 font-bold">Registration Batch:</span>
                              <span className="font-black text-purple-700">Batch #{slip.batchNumber}</span>
                            </div>
                            <div className="flex justify-between items-center py-0.5 border-b border-slate-100">
                              <span className="text-slate-400 font-bold">Payment Method:</span>
                              <span className="font-black text-slate-900">{slip.paymentMethod || 'Bank Transfer'}</span>
                            </div>
                            <div className="flex justify-between items-center py-0.5 border-b border-slate-100">
                              <span className="text-slate-400 font-bold">Transaction ID:</span>
                              <span className="font-mono font-bold text-slate-900">{slip.transactionId || '—'}</span>
                            </div>
                            <div className="flex justify-between items-center py-0.5">
                              <span className="text-slate-400 font-bold">Payment Date:</span>
                              <span className="font-bold text-slate-800">
                                {slip.paymentDate ? new Date(slip.paymentDate).toLocaleDateString() : '—'}
                              </span>
                            </div>
                          </div>

                          {/* Editable Fee Input */}
                          <div className="bg-white p-3.5 rounded-2xl border-2 border-emerald-200/80 space-y-2 shadow-2xs">
                            <div className="flex justify-between items-center">
                              <div>
                                <span className="font-black text-slate-900 block text-xs">
                                  Verified Fee / Amount:
                                </span>
                                <span className="text-[11px] text-slate-400">Admin can manually edit amount</span>
                              </div>
                              <span className="text-[11px] font-black uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                Editable
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <span className="font-black text-xs text-slate-600">
                                {isInternationalReg(selectedPaymentProof) ? '$' : 'Rs'}
                              </span>
                              <input
                                type="number"
                                value={currentSlipFee}
                                onChange={(e) => {
                                  const val = Number(e.target.value);
                                  setPerSlipAmounts((prev) => ({
                                    ...prev,
                                    [slipKey]: val,
                                  }));
                                }}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 rounded-xl font-mono font-black text-xs text-right outline-none transition"
                              />
                              <span className="font-bold text-[11px] text-slate-500">
                                {isInternationalReg(selectedPaymentProof) ? 'USD' : 'PKR'}
                              </span>
                            </div>
                          </div>

                          {/* Per-Batch Action Buttons */}
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleVerifyPayment(slip.batchId, 'approved', currentSlipFee)}
                              className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer transition shadow-xs text-center"
                            >
                              Approve Batch #{slip.batchNumber}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleVerifyPayment(slip.batchId, 'rejected')}
                              className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-xl text-xs font-bold cursor-pointer transition"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>

            {/* Bottom Overall Actions */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-4 border-t border-slate-100">
              <div className="text-xs font-bold text-slate-600">
                Total Team Verified Fee:{' '}
                <span className="font-black text-emerald-700 text-base">
                  {isInternationalReg(selectedPaymentProof) ? '$' : 'Rs'}{' '}
                  {totalVerifiedModalAmount.toLocaleString()}{' '}
                  {isInternationalReg(selectedPaymentProof) ? 'USD' : 'PKR'}
                </span>
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => handleVerifyAllSlips('approved')}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black cursor-pointer transition shadow-xs"
                >
                  Approve All ({selectedPaymentSlips.length} Batches)
                </button>
                <button
                  type="button"
                  onClick={() => handleVerifyAllSlips('rejected')}
                  className="px-4 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-xl text-xs font-bold cursor-pointer transition"
                >
                  Reject All
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPaymentProof(null)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: VIDEO PLAYER */}
      {activeVideoPlayer && (
        <div
          className="fixed inset-0 z-50 flex items-start lg:items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-in fade-in overflow-y-auto"
          onClick={() => setActiveVideoPlayer(null)}
        >
          <div
            className={`bg-white rounded-3xl ${activeVideoPlayer.registrationId ? 'max-w-6xl' : 'max-w-4xl'} w-full p-6 shadow-2xl relative border border-slate-100 space-y-4 my-8`}
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const videoId = getYouTubeVideoId(activeVideoPlayer.youtubeId || activeVideoPlayer.url);
              const driveEmbedUrl = getGoogleDriveEmbedUrl(activeVideoPlayer.url);
              const safeExternalUrl = getSafeExternalVideoUrl(activeVideoPlayer.url, videoId);
              const buttonText = videoId ? 'Open in YouTube' : driveEmbedUrl ? 'Open in Drive' : 'Open Video Link';

              return (
                <>
                  <div className="flex justify-between items-start pb-3 border-b">
                    <div>
                      <span className="text-[11px] font-black uppercase text-purple-600 tracking-wider block">
                        Athlete Video Inspection
                      </span>
                      <h3 className="text-xl font-black text-slate-900 capitalize">
                        {activeVideoPlayer.playerName}
                        {activeVideoPlayer.categoryName ? ` — ${activeVideoPlayer.categoryName}` : ''}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
                        <span>
                          Team: <span className="font-bold text-slate-700">{activeVideoPlayer.teamName || 'Registered Team'}</span>
                        </span>
                        {activeVideoPlayer.subName && (
                          <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#1E3A8A] border border-blue-200 font-bold uppercase text-[11px]">
                            Division: {activeVideoPlayer.subName}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {safeExternalUrl && (
                        <button
                          type="button"
                          onClick={() => window.open(safeExternalUrl, '_blank')}
                          className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-xs rounded-xl flex items-center gap-1.5 border border-purple-200 cursor-pointer transition"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{buttonText}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setActiveVideoPlayer(null)}
                        className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl cursor-pointer"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  {(() => {
                    const player = (
                      <UniversalAthletePlayer
                        videoUrl={activeVideoPlayer.url}
                        videoProvider={activeVideoPlayer.videoProvider}
                        youtubeId={activeVideoPlayer.youtubeId}
                        title={`${activeVideoPlayer.playerName} - Routine Video`}
                        autoPlay={true}
                        className="w-full"
                      />
                    );
                    if (!activeVideoPlayer.registrationId || !activeVideoPlayer.eventId) return player;

                    // In-player scoring: saves to this exact athlete + category + sub-category entry.
                    const scoringSlot: ScoringSlot = {
                      eventId: activeVideoPlayer.eventId,
                      registrationId: activeVideoPlayer.registrationId,
                      athleteId: activeVideoPlayer.athleteId,
                      athleteIndex: activeVideoPlayer.athleteIndex,
                      playerName: activeVideoPlayer.playerName,
                      teamName: activeVideoPlayer.teamName,
                      categoryId: activeVideoPlayer.categoryId,
                      categoryName: activeVideoPlayer.categoryName,
                      categoryIndex: activeVideoPlayer.categoryIndex,
                      subCategory: activeVideoPlayer.subName,
                      pool: activeVideoPlayer.pool ?? null,
                    };
                    const slotResult = findSlotResult(results, scoringSlot);
                    const videoEvent =
                      events.find((ev) => String(ev._id) === String(activeVideoPlayer.eventId)) || selectedVideoEvent;
                    return (
                      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-4 items-start">
                        {player}
                        <ResultScoringPanel
                          key={`${scoringSlot.registrationId}_${scoringSlot.athleteIndex}_${scoringSlot.categoryIndex}`}
                          compact
                          slot={scoringSlot}
                          existing={slotResult}
                          onSaved={(saved) => {
                            upsertResultInState(saved);
                            showNotice(`Result for ${saved.playerName} saved.`, 'success');
                          }}
                          onShowCard={(saved) => openResultCard(videoEvent, saved)}
                        />
                      </div>
                    );
                  })()}
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* MODAL: ZOOMED RECEIPT */}
      {zoomedReceiptUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-in fade-in" onClick={() => setZoomedReceiptUrl(null)}>
          <div className="max-w-4xl max-h-[90vh] w-full flex flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
            <div className="w-full flex justify-between items-center text-white pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">High-Resolution Payment Receipt Slip</span>
              <button type="button" onClick={() => setZoomedReceiptUrl(null)} className="p-1.5 bg-white/20 hover:bg-white/30 text-white rounded-xl cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="w-full max-h-[82vh] overflow-auto rounded-2xl bg-black flex items-center justify-center p-2 border border-white/20">
              <img src={zoomedReceiptUrl} alt="High Res Receipt" className="max-w-full max-h-[78vh] object-contain cursor-zoom-in" />
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CATEGORY ATHLETE ROSTER */}
      {selectedCategoryRoster && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in"
          onClick={() => setSelectedCategoryRoster(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-4xl w-full p-6 sm:p-8 shadow-2xl relative border border-slate-100 max-h-[88vh] overflow-y-auto space-y-4 my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start pb-3 border-b">
              <div>
                <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider block">
                  Category Athlete Roster
                </span>
                <h3 className="text-xl font-black text-slate-900">
                  {selectedCategoryRoster.categoryName}{' '}
                  {selectedCategoryRoster.subCategoryName
                    ? `— ${selectedCategoryRoster.subCategoryName}`
                    : ''}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selectedCategoryRoster.athletes.length} Athletes Registered in this division.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCategoryRoster(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-2xs">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b bg-slate-50 text-[11px] font-black uppercase text-slate-400">
                    <th className="py-3 px-4">#</th>
                    <th className="py-3 px-4">Athlete Name</th>
                    <th className="py-3 px-4">Team / Club</th>
                    <th className="py-3 px-4">Division / Weight / Belt</th>
                    <th className="py-3 px-4">Gender / Age</th>
                    <th className="py-3 px-4 text-right">Payment Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-slate-700">
                  {selectedCategoryRoster.athletes.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400 font-medium">
                        No athletes enrolled in this category/sub-division yet.
                      </td>
                    </tr>
                  ) : (
                    selectedCategoryRoster.athletes.map((ath: any, i: number) => (
                      <tr key={i} className="hover:bg-slate-50 transition">
                        <td className="py-3 px-4 font-bold text-slate-400">{i + 1}</td>
                        <td className="py-3 px-4 font-black text-slate-900">{ath.name}</td>
                        <td className="py-3 px-4 font-bold text-slate-700">{ath.teamName}</td>
                        <td className="py-3 px-4 font-medium text-slate-600">
                          <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 font-mono text-[11px] font-bold">
                            {ath.subCategory ||
                              ath.division ||
                              ath.belt ||
                              ath.weightCategory ||
                              ath.selectedSubcategory ||
                              'Open Division'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-500">
                          {ath.gender || 'Male'} {ath.age ? `(${ath.age} Yrs)` : ''}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase ${
                              ath.paymentStatus === 'Paid / Cleared'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {ath.paymentStatus || 'Cleared'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {/* MODAL: SCORE / MEDAL FOR ONE ATHLETE CATEGORY ENTRY */}
      {assigningPlayer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in"
          onClick={() => setAssigningPlayer(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl relative border border-slate-100 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start pb-3 border-b">
              <div>
                <span className="text-[11px] font-black uppercase text-amber-600 tracking-wider block">
                  Podium Ranking &amp; Medals
                </span>
                <h3 className="text-lg font-black text-slate-900">{assigningPlayer.slot.playerName}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {assigningPlayer.slot.teamName} &middot; {assigningPlayer.slot.categoryName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssigningPlayer(null)}
                aria-label="Close"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ResultScoringPanel
              key={`${assigningPlayer.slot.registrationId}_${assigningPlayer.slot.athleteIndex}_${assigningPlayer.slot.categoryIndex}`}
              slot={assigningPlayer.slot}
              existing={assigningPlayer.existing}
              onSaved={(saved) => {
                upsertResultInState(saved);
                setAssigningPlayer((prev) => (prev ? { ...prev, existing: saved } : prev));
                showNotice(
                  `Result for ${saved.playerName} saved (${saved.isPublished ? 'Published Live' : 'Private Draft'}).`,
                  'success'
                );
              }}
              onShowCard={(saved) => openResultCard(selectedResultEvent, saved)}
            />
          </div>
        </div>
      )}

      {/* MODAL: PRINTABLE ATHLETE RESULT CARD */}
      {resultCardData && <ResultCard data={resultCardData} onClose={() => setResultCardData(null)} />}

      {/* MODAL: OFFICIAL RESULT CARD OF A DIVISION / POOL (edit, publish, download, print) */}
      {poolCardSeed && (
        <ResultCardEditor seed={poolCardSeed} onClose={() => setPoolCardSeed(null)} onNotice={showNotice} />
      )}
    </div>
  );
}