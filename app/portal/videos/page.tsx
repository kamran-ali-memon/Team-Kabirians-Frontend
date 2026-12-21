'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import axios from 'axios';
import api from '@/lib/api';
import UniversalAthletePlayer, { getSafeExternalVideoUrl } from '@/components/UniversalAthletePlayer';
import {
  LayoutDashboard, Calendar, Users, FileText, CreditCard,
  Video, Trophy, User as UserIcon, LogOut, Bell, Search,
  ArrowRight, ArrowLeft, Upload, CheckCircle2, Clock,
  AlertTriangle, X, Play, Film, Check, Lock, ShieldAlert, Menu,
  ExternalLink
} from 'lucide-react';
import PortalSidebar from '@/components/PortalSidebar';
import { MAX_VIDEO_BYTES, MAX_VIDEO_MB } from '@/lib/uploadLimits';

// MAX_VIDEO_BYTES / MAX_VIDEO_MB come from lib/uploadLimits (850 MB, same as the backend).
// An upload is only aborted when no bytes move for this long, never because a slow
// connection needs more total time (a fixed total timeout is what restarted uploads).
const UPLOAD_STALL_TIMEOUT_MS = 120000;
const TOAST_DURATION_MS = 7000;

type UploadTarget = {
  regId: string;
  athleteIndex: number;
  athlete: any;
  categoryId: string;
  categoryIndex: number;
  categoryName: string;
  subCategory: string;
  currentVideoUrl: string;
};

type SavedVideo = {
  videoUrl: string;
  videoProvider: string | null;
  youtubeId: string | null;
};

type ConfirmedSubmission = SavedVideo & {
  athleteName: string;
  categoryLabel: string;
  submittedAt: string;
  eventId: string | null;
};

class UploadStepError extends Error {
  allowFallback: boolean;
  constructor(message: string, allowFallback: boolean) {
    super(message);
    this.name = 'UploadStepError';
    this.allowFallback = allowFallback;
  }
}

const getApiErrorMessage = (err: unknown, fallback: string) => {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string } | undefined;
    if (data?.message) return data.message;
    if (err.code === 'ERR_CANCELED') return 'The upload stopped receiving data. Please check your connection and try again.';
    if (!err.response) return 'Network connection lost. Please check your internet connection and try again.';
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
};

// Aborts a request only when it has made no progress for `ms`.
const createStallWatchdog = (ms: number) => {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | null = null;
  const ping = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => controller.abort(), ms);
  };
  const stop = () => {
    if (timer) clearTimeout(timer);
    timer = null;
  };
  ping();
  return { signal: controller.signal, ping, stop };
};

const formatMB = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

export default function PortalVideosPage() {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Fast Instant User Profile (Zero flicker)
  const [userProfile, setUserProfile] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('user');
      if (stored) {
        try {
          const u = JSON.parse(stored);
          return {
            name: u.name || u.fullName || 'Team Head',
            role: (u.role || 'TEAM HEAD').replace('_', ' ').toUpperCase(),
            email: u.email || '',
            phone: u.phone || '',
          };
        } catch (e) {}
      }
    }
    return { name: 'Team Head', role: 'TEAM HEAD', email: '', phone: '' };
  });

  const [registrations, setRegistrations] = useState<any[]>([]);
  const [eventsMap, setEventsMap] = useState<{ [key: string]: any }>({});
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  // Modal / Upload State
  const [activeUploadTarget, setActiveUploadTarget] = useState<UploadTarget | null>(null);
  const [videoLinkInput, setVideoLinkInput] = useState('');
  const [videoFileInput, setVideoFileInput] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStage, setUploadStage] = useState('');
  const [uploadBytes, setUploadBytes] = useState<{ loaded: number; total: number } | null>(null);
  const [uploadError, setUploadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedSubmission, setConfirmedSubmission] = useState<ConfirmedSubmission | null>(null);
  const [lastSubmission, setLastSubmission] = useState<ConfirmedSubmission | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string; durationMs: number } | null>(null);
  // Hard lock: state updates are async, so a fast double click could otherwise start two uploads.
  const isUploadingRef = useRef(false);
  // A direct upload that reached R2 but whose save step failed: retrying only re-saves it.
  const pendingConfirmRef = useRef<{ key: string; registrationId: string; uploadToken: string } | null>(null);
  const [canRetrySaveOnly, setCanRetrySaveOnly] = useState(false);
  const [previewVideo, setPreviewVideo] = useState<{
    url: string;
    videoProvider?: string | null;
    youtubeId?: string | null;
    athleteName: string;
    category?: string;
  } | null>(null);

  const showNotice = (message: string, type: 'success' | 'error' = 'success', durationMs = TOAST_DURATION_MS) => {
    setNotice({ message, type, durationMs });
  };

  // Each new notice object restarts the auto-dismiss timer.
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), notice.durationMs);
    return () => clearTimeout(timer);
  }, [notice]);

  // Warn before a refresh / tab close would kill an upload in progress.
  useEffect(() => {
    if (!submitting) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [submitting]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.replace('/login?redirect=/portal/videos');
      return;
    }
    fetchVideoData();
  }, [router]);

  // silent: refresh data in the background without replacing the page with a spinner.
  const fetchVideoData = async ({ silent = false }: { silent?: boolean } = {}) => {
    try {
      if (!silent) setLoading(true);
      let myRegs: any[] = [];
      let allEvents: any[] = [];

      try {
        const evRes = await api.get('/events', silent ? { skipCache: true } : undefined);
        const eData = evRes.data?.data || evRes.data || [];
        if (Array.isArray(eData)) allEvents = eData;
      } catch (e) {
        console.warn('Events fetch fallback');
      }

      try {
        const res = await api.get('/portal/registrations', silent ? { skipCache: true } : undefined);
        const rData = res.data?.data || res.data?.registrations || res.data || [];
        if (Array.isArray(rData)) myRegs = rData;
      } catch (e1) {
        if (silent) return; // keep the current (already updated) rows rather than blanking them
        try {
          const res2 = await api.get('/portal/dashboard');
          const d = res2.data?.data || {};
          if (Array.isArray(d.myRegistrations)) myRegs = d.myRegistrations;
          else if (Array.isArray(d.registrations)) myRegs = d.registrations;
        } catch (e2) {
          console.warn('Dashboard fallback fetch failed');
        }
      }

      const evMap: { [key: string]: any } = {};
      allEvents.forEach((ev: any) => {
        const id = String(ev._id || ev.id);
        evMap[id] = ev;
      });

      if (!silent || allEvents.length > 0) setEventsMap(evMap);
      setRegistrations(myRegs);
    } catch (err) {
      console.error('Error fetching video submissions data:', err);
      if (!silent) showNotice('Could not load tournament data. Please try again.', 'error');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const handleSignOut = () => {
    localStorage.clear();
    document.cookie = 'token=; path=/; max-age=0';
    document.cookie = 'role=; path=/; max-age=0';
    router.replace('/login');
  };

  const getAthletes = (reg: any): any[] => {
    if (!reg) return [];
    if (Array.isArray(reg.athletes) && reg.athletes.length > 0) return reg.athletes;
    if (Array.isArray(reg.players) && reg.players.length > 0) return reg.players;
    return [];
  };

  const getEventFromReg = (reg: any) => {
    const rawEv = reg.eventId || reg.event;
    if (typeof rawEv === 'object' && rawEv !== null && (rawEv._id || rawEv.id)) {
      const id = String(rawEv._id || rawEv.id);
      const mappedEv = eventsMap[id];
      const unlocked = Boolean(
        rawEv.videoSubmissionsOpen ||
        rawEv.isVideoUnlocked ||
        mappedEv?.videoSubmissionsOpen ||
        mappedEv?.isVideoUnlocked
      );
      return {
        _id: id,
        title: rawEv.title || mappedEv?.title || reg.eventTitle || 'Online Championship',
        eventType: rawEv.eventType || mappedEv?.eventType || reg.eventType || 'online',
        eventDate: rawEv.eventDate || mappedEv?.eventDate || reg.createdAt,
        videoSubmissionsOpen: unlocked,
        isVideoUnlocked: unlocked,
      };
    }
    const idStr = String(rawEv || 'unknown');
    if (eventsMap[idStr]) return eventsMap[idStr];
    return {
      _id: idStr,
      title: reg.eventTitle || 'Online Championship',
      eventType: reg.eventType || 'online',
      eventDate: reg.createdAt,
      videoSubmissionsOpen: false,
      isVideoUnlocked: false,
    };
  };

  const isOnlineEvent = (ev: any) => {
    const type = (ev?.eventType || ev?.type || '').toLowerCase();
    return type === 'online' || type === 'video' || type === 'virtual';
  };

  const getAthleteCategoryRows = (
    regId: string,
    ath: any,
    athIdx: number,
    localVideos: Record<string, string>
  ): Array<{
    categoryIndex: number;
    totalCategories: number;
    categoryId: string;
    categoryName: string;
    subCategory: string;
    videoUrl: string;
    videoProvider: string | null;
    youtubeId: string | null;
  }> => {
    const rawCats = Array.isArray(ath.selectedCategories) && ath.selectedCategories.length > 0
      ? ath.selectedCategories
      : Array.isArray(ath.categories) && ath.categories.length > 0
      ? ath.categories
      : [];

    const legacyRootUrl =
      ath.videoUrl ||
      ath.submissionVideoUrl ||
      ath.youtubeUrl ||
      (ath.youtubeId ? `https://www.youtube.com/watch?v=${ath.youtubeId}` : '') ||
      localVideos[`${regId}_${athIdx}`] ||
      (ath._id ? localVideos[`${regId}_${ath._id}`] : '') ||
      '';

    if (rawCats.length === 0) {
      const catName = String(ath.categoryName || ath.category || '').trim();
      const subName = String(
        ath.subCategory ||
          ath.selectedSubcategory ||
          ath.subDivision ||
          ath.division ||
          ath.weightCategory ||
          ath.weight ||
          ath.belt ||
          'Standard Open'
      ).trim();

      const slotLocalUrl =
        localVideos[`${regId}_${athIdx}_0`] ||
        (ath._id ? localVideos[`${regId}_${ath._id}_0`] : '') ||
        '';
      const resolvedUrl =
        ath.videoUrl ||
        ath.submissionVideoUrl ||
        ath.youtubeUrl ||
        (ath.youtubeId ? `https://www.youtube.com/watch?v=${ath.youtubeId}` : '') ||
        slotLocalUrl ||
        legacyRootUrl;

      return [
        {
          categoryIndex: 0,
          totalCategories: 1,
          categoryId: String(ath.categoryId || ''),
          categoryName: catName,
          subCategory: subName,
          videoUrl: resolvedUrl,
          videoProvider: ath.videoProvider || null,
          youtubeId: ath.youtubeId || null,
        },
      ];
    }

    const categoryVideos = Array.isArray(ath.categoryVideos) ? ath.categoryVideos : [];

    return rawCats.map((catItem: any, catIdx: number) => {
      const isObj = typeof catItem === 'object' && catItem !== null;
      const categoryId = isObj
        ? String(catItem.categoryId || catItem._id || catItem.id || '')
        : String(catItem || '');
      const categoryName = String(
        (isObj ? catItem.categoryName || catItem.name || catItem.title : '') ||
          (catIdx === 0 ? ath.categoryName || ath.category || '' : '')
      ).trim();
      const subCategory = String(
        (isObj ? catItem.subCategory || catItem.selectedSubcategory || catItem.division || catItem.subDivision : '') ||
          ath.subCategory ||
          ath.selectedSubcategory ||
          ath.subDivision ||
          ath.division ||
          ath.weightCategory ||
          ath.weight ||
          ath.belt ||
          'Standard Open'
      ).trim();

      const cvMatch = categoryVideos.find(
        (cv: any) =>
          (cv.categoryIndex !== undefined && cv.categoryIndex === catIdx) ||
          (categoryId && cv.categoryId && String(cv.categoryId) === categoryId) ||
          (categoryName && cv.categoryName && String(cv.categoryName).trim().toLowerCase() === categoryName.toLowerCase())
      );

      const perCatLocalUrl =
        localVideos[`${regId}_${athIdx}_${catIdx}`] ||
        (ath._id ? localVideos[`${regId}_${ath._id}_${catIdx}`] : '') ||
        '';

      const catEntryUrl = isObj
        ? catItem.videoUrl ||
          catItem.submissionVideoUrl ||
          catItem.youtubeUrl ||
          (catItem.youtubeId ? `https://www.youtube.com/watch?v=${catItem.youtubeId}` : '')
        : '';

      const cvUrl =
        cvMatch?.videoUrl ||
        (cvMatch?.youtubeId ? `https://www.youtube.com/watch?v=${cvMatch.youtubeId}` : '') ||
        '';

      const resolvedUrl =
        catEntryUrl ||
        cvUrl ||
        perCatLocalUrl ||
        (catIdx === 0 ? legacyRootUrl : '') ||
        '';

      const resolvedProvider =
        (isObj && catEntryUrl ? catItem.videoProvider : null) ||
        (cvUrl ? cvMatch?.videoProvider : null) ||
        (catIdx === 0 ? ath.videoProvider : null) ||
        null;

      const resolvedYoutubeId =
        (isObj && catEntryUrl ? catItem.youtubeId : null) ||
        (cvUrl ? cvMatch?.youtubeId : null) ||
        (catIdx === 0 ? ath.youtubeId : null) ||
        null;

      return {
        categoryIndex: catIdx,
        totalCategories: rawCats.length,
        categoryId,
        categoryName,
        subCategory,
        videoUrl: resolvedUrl,
        videoProvider: resolvedProvider,
        youtubeId: resolvedYoutubeId,
      };
    });
  };

  const renderCategoryDivision = (catName: string, subName: string, ath: any) => {
    if (catName && subName) {
      return (
        <span className="font-bold text-[#1E3A8A] uppercase">
          {catName} <span className="text-slate-600 font-semibold lowercase">({subName})</span>
        </span>
      );
    }
    if (subName) {
      return <span className="font-bold text-[#1E3A8A] uppercase">{subName}</span>;
    }
    if (catName) {
      return <span className="font-bold text-[#1E3A8A] uppercase">{catName}</span>;
    }
    if (ath.belt && ath.belt.trim().toUpperCase() !== 'WHITE') {
      return <span className="font-bold text-slate-700 uppercase">{ath.belt}</span>;
    }
    return <span className="font-bold text-slate-500 uppercase">Standard Open</span>;
  };

  const groupedOnlineEvents = (() => {
    const map: {
      [eventId: string]: {
        event: any;
        regs: any[];
        totalAthletes: number;
        totalVideoSlots: number;
        submittedVideosCount: number;
      };
    } = {};

    const localVideos = typeof window !== 'undefined'
      ? JSON.parse(localStorage.getItem('portal_video_submissions') || '{}')
      : {};

    registrations.forEach((reg) => {
      const ev = getEventFromReg(reg);
      if (!isOnlineEvent(ev)) return;

      const evId = String(ev._id || 'general');
      if (!map[evId]) {
        map[evId] = {
          event: ev,
          regs: [],
          totalAthletes: 0,
          totalVideoSlots: 0,
          submittedVideosCount: 0,
        };
      }

      const athletesList = getAthletes(reg);
      map[evId].regs.push(reg);
      map[evId].totalAthletes += athletesList.length;

      athletesList.forEach((ath: any, aIdx: number) => {
        const catRows = getAthleteCategoryRows(String(reg._id), ath, aIdx, localVideos);
        map[evId].totalVideoSlots += catRows.length;
        catRows.forEach((row: any) => {
          if (row.videoUrl) {
            map[evId].submittedVideosCount += 1;
          }
        });
      });
    });

    return Object.values(map);
  })();

  const activeEventGroup = selectedEventId
    ? groupedOnlineEvents.find((g) => String(g.event._id) === String(selectedEventId))
    : null;

  const handleOpenUploadModal = (
    regId: string,
    athleteIndex: number,
    athlete: any,
    catRow: {
      categoryId: string;
      categoryIndex: number;
      categoryName: string;
      subCategory: string;
      videoUrl: string;
    },
    isApproved: boolean,
    isUnlocked: boolean
  ) => {
    if (!isUnlocked) {
      showNotice('Video submissions are currently locked by the tournament administration.', 'error');
      return;
    }
    if (!isApproved) {
      showNotice('Videos can only be submitted after your payment is approved.', 'error');
      return;
    }

    setActiveUploadTarget({
      regId,
      athleteIndex,
      athlete,
      categoryId: catRow.categoryId,
      categoryIndex: catRow.categoryIndex,
      categoryName: catRow.categoryName,
      subCategory: catRow.subCategory,
      currentVideoUrl: catRow.videoUrl || '',
    });
    setVideoLinkInput(catRow.videoUrl || '');
    setVideoFileInput(null);
    setUploadProgress(0);
    setUploadStage('');
    setUploadBytes(null);
    setUploadError('');
    setCanRetrySaveOnly(false);
    setConfirmedSubmission(null);
  };

  const closeUploadModal = () => {
    if (isUploadingRef.current) return;
    setActiveUploadTarget(null);
    setConfirmedSubmission(null);
    setUploadError('');
    setUploadStage('');
    setUploadProgress(0);
    setUploadBytes(null);
  };

  // Maps byte progress of the transfer into the 5–95% band of the overall bar.
  const trackTransferProgress = (loaded: number, total: number, viaBackup = false) => {
    if (!total) return;
    setUploadBytes({ loaded, total });
    const bytePercent = Math.min(100, Math.round((loaded * 100) / total));
    // Never move backwards within one transfer (progress events can arrive out of order).
    setUploadProgress((prev) => Math.max(prev, 5 + Math.round(bytePercent * 0.9)));
    setUploadStage(
      bytePercent >= 100
        ? 'Finalizing & saving submission...'
        : `Uploading video to cloud${viaBackup ? ' (backup server)' : ''}... ${bytePercent}%`
    );
  };

  const getSlotFields = (target: UploadTarget, categoryLabel: string) => ({
    registrationId: String(target.regId),
    athleteId: String(target.athlete._id || target.athlete.id || ''),
    athleteIndex: target.athleteIndex,
    athleteName: target.athlete.name || '',
    categoryId: String(target.categoryId || ''),
    categoryIndex: target.categoryIndex,
    categoryName: categoryLabel,
    subCategory: String(target.subCategory || ''),
    division: String(target.subCategory || ''),
  });

  // Confirm is idempotent on the server, so transient failures are retried here.
  const confirmDirectUpload = async (registrationId: string, uploadToken: string): Promise<SavedVideo> => {
    let lastErr: unknown = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await api.post(
          '/portal/videos/confirm-upload',
          { registrationId, uploadToken },
          { timeout: 30000 }
        );
        const data = res.data?.data || {};
        if (!res.data?.success || !data.videoUrl) throw new Error(res.data?.message || 'Saving the video failed.');
        return { videoUrl: data.videoUrl, videoProvider: data.videoProvider || 'cloudflare_r2', youtubeId: null };
      } catch (err) {
        lastErr = err;
        const status = axios.isAxiosError(err) ? err.response?.status : undefined;
        // 400 = upload session expired, 409 = object never reached R2: upload again via the fallback.
        if (status === 400 || status === 409) {
          throw new UploadStepError(getApiErrorMessage(err, 'The cloud upload could not be verified.'), true);
        }
        // Other 4xx (locked, not authorized, too large) will not change on retry.
        if (status && status < 500) throw new UploadStepError(getApiErrorMessage(err, 'Saving the video failed.'), false);
        if (attempt < 2) await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
      }
    }
    throw new UploadStepError(
      `${getApiErrorMessage(lastErr, 'Saving the video failed.')} Your video is already uploaded: press "Retry Saving" to save it without uploading again.`,
      false
    );
  };

  // Fast path: presign -> browser PUT straight to Cloudflare R2 -> confirm.
  const uploadDirectToR2 = async (target: UploadTarget, file: File, categoryLabel: string): Promise<SavedVideo> => {
    const slotKey = `${target.regId}_${target.athleteIndex}_${target.categoryIndex}_${file.name}_${file.size}_${file.lastModified}`;
    const pending = pendingConfirmRef.current;
    if (pending && pending.key === slotKey) {
      setUploadProgress(95);
      setUploadStage('Finalizing & saving submission...');
      const saved = await confirmDirectUpload(pending.registrationId, pending.uploadToken);
      pendingConfirmRef.current = null;
      return saved;
    }
    pendingConfirmRef.current = null;

    setUploadProgress(2);
    setUploadStage('Preparing secure upload...');
    let presign: { uploadUrl: string; uploadToken: string; contentType?: string };
    try {
      const res = await api.post(
        '/portal/videos/presign',
        { ...getSlotFields(target, categoryLabel), fileName: file.name, fileType: file.type, fileSize: file.size },
        { timeout: 30000 }
      );
      if (!res.data?.success || !res.data?.uploadUrl || !res.data?.uploadToken) {
        throw new Error('The secure upload link could not be created.');
      }
      presign = res.data;
    } catch (err) {
      const status = axios.isAxiosError(err) ? err.response?.status : undefined;
      // Validation / lock / permission errors are final; server or network trouble falls back.
      const allowFallback = !status || status >= 500 || status === 404;
      throw new UploadStepError(getApiErrorMessage(err, 'Could not prepare the secure upload.'), allowFallback);
    }

    setUploadProgress(5);
    setUploadStage('Uploading video to cloud... 0%');
    const watchdog = createStallWatchdog(UPLOAD_STALL_TIMEOUT_MS);
    try {
      // Plain axios (not the `api` instance): no auth header, no interceptors, no retries.
      await axios.put(presign.uploadUrl, file, {
        headers: { 'Content-Type': presign.contentType || file.type || 'video/mp4' },
        timeout: 0,
        signal: watchdog.signal,
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
        onUploadProgress: (e) => {
          watchdog.ping();
          trackTransferProgress(e.loaded, e.total || file.size);
        },
      });
    } catch (err) {
      throw new UploadStepError(getApiErrorMessage(err, 'The direct cloud upload failed.'), true);
    } finally {
      watchdog.stop();
    }

    pendingConfirmRef.current = { key: slotKey, registrationId: String(target.regId), uploadToken: presign.uploadToken };
    setUploadProgress(96);
    setUploadStage('Finalizing & saving submission...');
    const saved = await confirmDirectUpload(String(target.regId), presign.uploadToken);
    pendingConfirmRef.current = null;
    return saved;
  };

  // Backup path: multipart upload through the API server (R2 -> YouTube -> Cloudinary waterfall).
  const uploadViaServer = async (target: UploadTarget, file: File, categoryLabel: string): Promise<SavedVideo> => {
    const slot = getSlotFields(target, categoryLabel);
    const formData = new FormData();
    formData.append('video', file);
    Object.entries(slot).forEach(([k, v]) => formData.append(k, String(v)));

    setUploadProgress(5);
    setUploadStage('Uploading video to cloud (backup server)... 0%');
    const watchdog = createStallWatchdog(UPLOAD_STALL_TIMEOUT_MS);
    let processingTimer: ReturnType<typeof setInterval> | null = null;
    try {
      const uploadRes = await api.post(`/portal/registrations/${target.regId}/athlete-video`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 0,
        signal: watchdog.signal,
        onUploadProgress: (e) => {
          watchdog.ping();
          trackTransferProgress(e.loaded, e.total || file.size, true);
          if (!processingTimer && e.total && e.loaded >= e.total) {
            // The server now pushes the file to storage; it sends keep-alive bytes meanwhile.
            processingTimer = setInterval(() => setUploadProgress((p) => Math.min(99, p + 1)), 4000);
          }
        },
        onDownloadProgress: () => watchdog.ping(),
      });
      const body = uploadRes.data || {};
      const resData = body.data || {};
      if (body.success === false || !resData.videoUrl) {
        throw new Error(body.message || 'The video upload could not be completed. Please try again.');
      }
      return {
        videoUrl: resData.videoUrl,
        videoProvider: resData.videoProvider || null,
        youtubeId: resData.youtubeId || null,
      };
    } catch (err) {
      throw new Error(getApiErrorMessage(err, 'The video upload could not be completed. Please try again.'));
    } finally {
      watchdog.stop();
      if (processingTimer) clearInterval(processingTimer);
    }
  };

  const handleSaveVideoSubmission = async () => {
    if (!activeUploadTarget || isUploadingRef.current) return;

    let finalVideoUrl = videoLinkInput.trim();
    let finalVideoProvider: string | null = null;
    let finalYoutubeId = '';

    if (!finalVideoUrl && !videoFileInput) {
      setUploadError('Please upload a video file or paste a video link.');
      return;
    }
    if (videoFileInput && videoFileInput.size > MAX_VIDEO_BYTES) {
      setUploadError(`The video is ${formatMB(videoFileInput.size)}, larger than the ${MAX_VIDEO_MB} MB limit. Please upload a smaller file.`);
      return;
    }

    isUploadingRef.current = true;
    try {
      setSubmitting(true);
      setUploadError('');
      const {
        regId,
        athleteIndex,
        athlete,
        categoryId,
        categoryIndex,
        categoryName,
        subCategory,
      } = activeUploadTarget;

      const resolvedCategoryLabel =
        categoryName || athlete.categoryName || subCategory || athlete.subCategory || athlete.belt || 'Tournament Routine';

      if (videoFileInput) {
        let saved: SavedVideo;
        try {
          saved = await uploadDirectToR2(activeUploadTarget, videoFileInput, resolvedCategoryLabel);
        } catch (directErr) {
          if (!(directErr instanceof UploadStepError) || !directErr.allowFallback) throw directErr;
          console.warn('Direct R2 upload failed, using server fallback:', directErr.message);
          setUploadBytes(null);
          setUploadProgress(5);
          setUploadStage('Direct cloud upload unavailable — switching to backup upload server...');
          saved = await uploadViaServer(activeUploadTarget, videoFileInput, resolvedCategoryLabel);
        }
        finalVideoUrl = saved.videoUrl;
        finalVideoProvider = saved.videoProvider;
        finalYoutubeId = saved.youtubeId || '';
        setUploadProgress(100);
        setUploadStage('Video submitted!');
      } else {
        // Option 2: Direct link or YouTube video URL
        finalVideoUrl = getSafeExternalVideoUrl(finalVideoUrl);
        const payload = {
          registrationId: regId,
          athleteId: athlete._id || athlete.id,
          athleteIndex,
          athleteName: athlete.name,
          categoryId,
          categoryIndex,
          categoryName: resolvedCategoryLabel,
          subCategory,
          videoUrl: finalVideoUrl,
        };

        const res = await api.put(`/portal/registrations/${regId}/video`, payload);
        const resData = res.data?.data || res.data || {};
        finalVideoUrl = resData.videoUrl || res.data?.videoUrl || finalVideoUrl;
        finalVideoProvider = resData.videoProvider || res.data?.videoProvider || null;
        finalYoutubeId = resData.youtubeId || res.data?.youtubeId || '';
      }

      // Sync with localStorage per category slot (and legacy key only for index 0)
      if (typeof window !== 'undefined') {
        const localVideos = JSON.parse(localStorage.getItem('portal_video_submissions') || '{}');
        localVideos[`${regId}_${athleteIndex}_${categoryIndex}`] = finalVideoUrl;
        if (athlete._id) {
          localVideos[`${regId}_${athlete._id}_${categoryIndex}`] = finalVideoUrl;
        }
        if (categoryIndex === 0) {
          localVideos[`${regId}_${athleteIndex}`] = finalVideoUrl;
          if (athlete._id) localVideos[`${regId}_${athlete._id}`] = finalVideoUrl;
        }
        localStorage.setItem('portal_video_submissions', JSON.stringify(localVideos));
      }

      const nowIso = new Date().toISOString();
      const catVideoPatch = {
        videoUrl: finalVideoUrl,
        videoProvider: finalVideoProvider,
        youtubeId: finalYoutubeId || null,
        videoStatus: 'submitted',
        submittedAt: nowIso,
      };

      // Local component state update isolated to the specific category slot
      setRegistrations((prev) =>
        prev.map((r) => {
          if (r._id !== regId) return r;
          const updatedAthletes = [...getAthletes(r)];
          const target = updatedAthletes[athleteIndex];
          if (target) {
            const updateCatArray = (arr: any[]) =>
              Array.isArray(arr)
                ? arr.map((item: any, idx: number) => {
                    if (idx !== categoryIndex) return item;
                    if (typeof item === 'object' && item !== null) {
                      return { ...item, ...catVideoPatch };
                    }
                    return {
                      categoryId: String(item || categoryId || ''),
                      categoryName: categoryName || '',
                      name: categoryName || '',
                      subCategory: subCategory || '',
                      ...catVideoPatch,
                    };
                  })
                : arr;

            const updatedSelected = updateCatArray(target.selectedCategories);
            const updatedCategories = updateCatArray(target.categories);

            const existingCv = Array.isArray(target.categoryVideos) ? [...target.categoryVideos] : [];
            const cvIdx = existingCv.findIndex(
              (cv: any) => cv.categoryIndex === categoryIndex
            );
            const cvEntry = {
              categoryId: categoryId || null,
              categoryIndex,
              categoryName: categoryName || '',
              subCategory: subCategory || '',
              ...catVideoPatch,
            };
            if (cvIdx !== -1) existingCv[cvIdx] = cvEntry;
            else existingCv.push(cvEntry);

            const totalCats =
              (Array.isArray(updatedSelected) && updatedSelected.length) ||
              (Array.isArray(updatedCategories) && updatedCategories.length) ||
              1;
            const shouldSyncRoot = categoryIndex === 0 || totalCats <= 1;

            updatedAthletes[athleteIndex] = {
              ...target,
              ...(updatedSelected ? { selectedCategories: updatedSelected } : {}),
              ...(updatedCategories ? { categories: updatedCategories } : {}),
              categoryVideos: existingCv,
              ...(shouldSyncRoot
                ? {
                    videoUrl: finalVideoUrl,
                    videoProvider: finalVideoProvider,
                    submissionVideoUrl: finalVideoUrl,
                    youtubeUrl: finalVideoUrl,
                    youtubeId: finalYoutubeId || null,
                    videoStatus: 'submitted',
                    submissionDate: nowIso,
                  }
                : {}),
            };
          }
          return { ...r, athletes: updatedAthletes };
        })
      );

      const confirmation: ConfirmedSubmission = {
        athleteName: athlete.name || 'Athlete',
        categoryLabel: `${resolvedCategoryLabel}${subCategory && subCategory !== resolvedCategoryLabel ? ` (${subCategory})` : ''}`,
        submittedAt: nowIso,
        videoUrl: finalVideoUrl,
        videoProvider: finalVideoProvider,
        youtubeId: finalYoutubeId || null,
        eventId: selectedEventId,
      };
      setConfirmedSubmission(confirmation);
      setLastSubmission(confirmation);
      setVideoFileInput(null);
      setVideoLinkInput('');
      showNotice(`Video submitted successfully for ${confirmation.athleteName} (${resolvedCategoryLabel})!`, 'success');

      // Re-sync from the server in the background (the row above is already updated locally).
      void fetchVideoData({ silent: true });
    } catch (err: unknown) {
      console.error('Video submit error:', err);
      setUploadProgress(0);
      setUploadBytes(null);
      setUploadStage('');
      setUploadError(getApiErrorMessage(err, 'Could not submit the video. Please try again.'));
    } finally {
      setCanRetrySaveOnly(Boolean(pendingConfirmRef.current));
      isUploadingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex font-sans text-slate-800 antialiased">
      <PortalSidebar isOpen={isMobileMenuOpen} setIsOpen={setIsMobileMenuOpen} />

      {/* TOAST: fixed above every modal so it is visible wherever the page is scrolled */}
      {notice && (
        <div
          role={notice.type === 'error' ? 'alert' : 'status'}
          aria-live={notice.type === 'error' ? 'assertive' : 'polite'}
          className="fixed top-4 left-4 right-4 sm:left-auto sm:right-6 sm:top-6 sm:w-[420px] z-[70] animate-in fade-in slide-in-from-top-2"
        >
          <div
            className={`p-4 rounded-2xl shadow-2xl border-2 flex items-start gap-3 text-white ${
              notice.type === 'success' ? 'bg-emerald-600 border-emerald-400' : 'bg-red-600 border-red-400'
            }`}
          >
            {notice.type === 'success' ? (
              <CheckCircle2 className="w-6 h-6 flex-shrink-0" />
            ) : (
              <AlertTriangle className="w-6 h-6 flex-shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-black leading-tight">
                {notice.type === 'success' ? 'Submission Confirmed' : 'Something went wrong'}
              </p>
              <p className="text-xs font-semibold mt-1 leading-snug text-white/95 break-words">{notice.message}</p>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div className="lg:pl-64 flex flex-col min-h-screen w-full min-w-0">
        <header className="h-20 bg-white border-b border-slate-200 px-3 sm:px-8 flex items-center justify-between sticky top-0 z-30 print:hidden">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 lg:hidden bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-700 transition cursor-pointer shrink-0"
              aria-label="Toggle navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            {selectedEventId ? (
              <button
                onClick={() => {
                  setSelectedEventId(null);
                  setActiveUploadTarget(null);
                }}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-700 transition cursor-pointer flex items-center gap-1.5 text-xs font-bold"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Online Events</span>
              </button>
            ) : (
              <span className="text-xs font-black text-slate-800 uppercase tracking-wider truncate max-w-[200px] sm:max-w-none">
                Online Video Submissions
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <button className="p-2 text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-xl transition cursor-pointer">
              <Bell className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
              <div className="w-9 h-9 rounded-full bg-[#1E3A8A] text-white font-black text-xs flex items-center justify-center shadow-xs">
                {userProfile.name.charAt(0).toUpperCase()}
              </div>
              <div className="text-left hidden sm:block">
                <div className="text-xs font-black text-slate-900 leading-tight">{userProfile.name}</div>
                <div className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">{userProfile.role}</div>
              </div>
            </div>

            <button
              onClick={handleSignOut}
              title="Sign Out"
              className="p-2 text-slate-400 hover:text-red-600 rounded-xl transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="p-6 sm:p-8 space-y-6 flex-1 overflow-y-auto max-w-6xl mx-auto w-full">
          {loading ? (
            <div className="h-96 flex flex-col items-center justify-center space-y-3">
              <div className="w-8 h-8 border-3 border-[#E63946] border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-bold text-slate-400">Loading online championships...</p>
            </div>
          ) : (
            <>
              {!selectedEventId && (
                <div className="space-y-6 animate-in fade-in">
                  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-50 text-purple-700 text-[11px] font-black uppercase mb-2">
                      <Video className="w-3.5 h-3.5" />
                      <span>Online &amp; Virtual Championships Only</span>
                    </div>
                    <h1 className="text-xl font-black text-slate-900">Online Video Submissions</h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Select an online championship tournament to submit performance videos. Video upload requires an approved payment.
                    </p>
                  </div>

                  {groupedOnlineEvents.length === 0 ? (
                    <div className="bg-white rounded-3xl p-14 text-center border border-slate-200 space-y-4">
                      <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto">
                        <Video className="w-7 h-7" />
                      </div>
                      <h3 className="text-base font-black text-slate-900">No Online Championships Found</h3>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto">
                        Video submission is only for <strong>online / video events</strong>. You do not have a registration for an online tournament yet.
                      </p>
                      <Link
                        href="/portal/events"
                        prefetch={true}
                        className="inline-flex items-center gap-2 px-6 py-3 bg-[#1E3A8A] text-white text-xs font-bold rounded-2xl shadow-xs"
                      >
                        <span>Browse Available Events</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {groupedOnlineEvents.map((group, idx) => {
                        const ev = group.event;
                        const isAllSubmitted =
                          group.totalVideoSlots > 0 &&
                          group.submittedVideosCount === group.totalVideoSlots;

                        return (
                          <div
                            key={ev._id || idx}
                            onClick={() => setSelectedEventId(String(ev._id))}
                            className="bg-white rounded-3xl border border-slate-200 p-6 shadow-2xs hover:shadow-md hover:border-[#1E3A8A] transition cursor-pointer flex flex-col justify-between space-y-5 group"
                          >
                            <div className="space-y-4">
                              <div className="flex justify-between items-start gap-2">
                                <div className="w-11 h-11 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
                                  <Video className="w-5 h-5" />
                                </div>
                                <div className="flex flex-col items-end gap-1.5">
                                  <span
                                    className={`px-3 py-1 rounded-full text-[11px] font-black uppercase border ${
                                      isAllSubmitted
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : 'bg-purple-50 text-purple-800 border-purple-200'
                                    }`}
                                  >
                                    {group.submittedVideosCount} / {group.totalVideoSlots} Videos
                                  </span>
                                  {Boolean(ev.videoSubmissionsOpen || ev.isVideoUnlocked || group.regs.some((r: any) => r.isVideoUnlocked)) ? (
                                    <span className="px-2 py-0.5 rounded-full text-[11px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                                      <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                                      <span>Submissions Open</span>
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded-full text-[11px] font-black uppercase bg-amber-50 text-amber-800 border border-amber-200 inline-flex items-center gap-1">
                                      <Lock className="w-2.5 h-2.5 text-amber-700" />
                                      <span>Locked by Admin</span>
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div>
                                <h3 className="text-lg font-black text-slate-900 group-hover:text-[#1E3A8A] transition">
                                  {ev.title}
                                </h3>
                                <p className="text-xs text-slate-400 mt-0.5">
                                  Event Date: {new Date(ev.eventDate || Date.now()).toLocaleDateString('en-GB')}
                                </p>
                              </div>

                              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 space-y-1.5 text-xs">
                                <div className="flex justify-between items-center">
                                  <span className="text-slate-500 font-semibold">Registered Athletes:</span>
                                  <span className="font-black text-slate-900">
                                    {group.totalAthletes} Players ({group.totalVideoSlots} Entries)
                                  </span>
                                </div>
                                <div className="flex justify-between items-center">
                                  <span className="text-slate-500 font-semibold">Pending Submissions:</span>
                                  <span className="font-mono font-black text-amber-700">
                                    {Math.max(0, group.totalVideoSlots - group.submittedVideosCount)} Remaining
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#1E3A8A]">
                              <span>Open Video Submissions</span>
                              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {selectedEventId && activeEventGroup && (
                <div className="space-y-6 animate-in fade-in">
                  {(() => {
                    const isEventVideoUnlocked = Boolean(
                      activeEventGroup.event.videoSubmissionsOpen ||
                      activeEventGroup.event.isVideoUnlocked ||
                      activeEventGroup.regs.some((r: any) => r.isVideoUnlocked)
                    );

                    return (
                      <>
                        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                          <div>
                            <button
                              onClick={() => {
                                setSelectedEventId(null);
                                setActiveUploadTarget(null);
                              }}
                              className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 mb-1 cursor-pointer"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" /> Back to Online Events
                            </button>
                            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
                              {activeEventGroup.event.title}
                            </h2>
                          </div>

                          <div className="flex items-center gap-3">
                            {isEventVideoUnlocked ? (
                              <div className="px-3.5 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-emerald-800">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                <div>
                                  <span className="text-[11px] font-bold uppercase tracking-wider block">Video Submissions</span>
                                  <span className="text-xs font-black">Open &amp; Active</span>
                                </div>
                              </div>
                            ) : (
                              <div className="px-3.5 py-2 rounded-2xl bg-amber-50 border border-amber-300 flex items-center gap-2 text-amber-900">
                                <Lock className="w-4 h-4 text-amber-700" />
                                <div>
                                  <span className="text-[11px] font-bold uppercase tracking-wider block">Video Submissions</span>
                                  <span className="text-xs font-black">Locked by Admin</span>
                                </div>
                              </div>
                            )}

                            <div className="px-4 py-2 rounded-2xl bg-purple-50 border border-purple-200 text-right">
                              <span className="text-[11px] font-bold uppercase text-purple-700 block">Total Videos</span>
                              <span className="text-sm font-black text-purple-900">
                                {activeEventGroup.submittedVideosCount} / {activeEventGroup.totalVideoSlots} Submitted
                              </span>
                            </div>
                          </div>
                        </div>

                        {lastSubmission && lastSubmission.eventId === selectedEventId && (
                          <div className="p-4 rounded-3xl bg-emerald-50 border-2 border-emerald-300 text-emerald-950 flex flex-col sm:flex-row items-start sm:items-center gap-3">
                            <div className="p-2.5 bg-emerald-600 rounded-2xl text-white shrink-0">
                              <CheckCircle2 className="w-5 h-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="text-sm font-black">Video Submitted Successfully</h4>
                              <p className="text-xs text-emerald-800 mt-0.5 font-semibold">
                                {lastSubmission.athleteName} &mdash; {lastSubmission.categoryLabel} &middot;{' '}
                                {new Date(lastSubmission.submittedAt).toLocaleString('en-GB')}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewVideo({
                                    url: lastSubmission.videoUrl,
                                    videoProvider: lastSubmission.videoProvider,
                                    youtubeId: lastSubmission.youtubeId,
                                    athleteName: lastSubmission.athleteName,
                                    category: lastSubmission.categoryLabel,
                                  })
                                }
                                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
                              >
                                <Play className="w-3.5 h-3.5 fill-current" />
                                <span>Watch Submitted Video</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setLastSubmission(null)}
                                className="p-2 text-emerald-700 hover:bg-emerald-100 rounded-xl transition cursor-pointer"
                                aria-label="Dismiss confirmation"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        )}

                        {!isEventVideoUnlocked && (
                          <div className="p-4 rounded-3xl bg-amber-50 border border-amber-200 text-amber-950 flex items-start sm:items-center gap-3">
                            <div className="p-2.5 bg-amber-100 rounded-2xl text-amber-800 shrink-0">
                              <Lock className="w-5 h-5" />
                            </div>
                            <div className="flex-1">
                              <h4 className="text-sm font-black text-amber-950">
                                Video Submissions Are Currently Locked
                              </h4>
                              <p className="text-xs text-amber-800 mt-0.5 font-medium leading-relaxed">
                                Video submissions for this online event are currently locked by the tournament administration. Approved athletes can upload their routine videos once an admin unlocks them.
                              </p>
                            </div>
                          </div>
                        )}
                      </>
                    );
                  })()}

                  <div className="space-y-6">
                    {activeEventGroup.regs.map((reg, regIdx) => {
                      const athletesList = getAthletes(reg);
                      const rawStatus = (reg.registrationStatus || reg.status || 'under_review').toLowerCase();
                      const isApproved = rawStatus === 'approved';
                      const isDraft = rawStatus === 'draft' || (reg.paymentStatus || '').toLowerCase() === 'unpaid';

                      const localVideos = typeof window !== 'undefined'
                        ? JSON.parse(localStorage.getItem('portal_video_submissions') || '{}')
                        : {};

                      return (
                        <div key={reg._id || regIdx} className="bg-white rounded-3xl border border-slate-200 shadow-2xs p-6 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                            <div>
                              <span className="text-[11px] font-black uppercase text-slate-400">
                                Registration Batch #{regIdx + 1}
                              </span>
                              <h3 className="text-base font-black text-slate-900">
                                #TLP-{String(reg._id || '').slice(-8).toUpperCase()} &mdash; {reg.teamName || `${userProfile.name}'s Team`}
                              </h3>
                            </div>

                            <div className="flex items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase border ${
                                  isApproved
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-300'
                                }`}
                              >
                                {isApproved ? (
                                  <>
                                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                    <span>Payment Approved &amp; Verified</span>
                                  </>
                                ) : (
                                  <>
                                    <Clock className="w-3 h-3 text-amber-600" />
                                    <span>{isDraft ? 'Draft (Payment Required • Locked)' : 'Payment Under Review'}</span>
                                  </>
                                )}
                              </span>

                              <span className="text-xs font-bold text-slate-500 bg-slate-50 px-2.5 py-1 rounded-lg border">
                                {athletesList.length} Athletes
                              </span>
                            </div>
                          </div>

                          {!isApproved && (
                            <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200 text-amber-900 text-xs flex items-center gap-2.5">
                              <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0" />
                              <span className="text-[11px] font-semibold">
                                {isDraft
                                  ? 'This registration is saved as a draft. Video submission stays locked until you submit payment from the Payments section and an admin approves it.'
                                  : 'Payment for this batch is under review. You can upload videos once an admin approves the payment.'}
                              </span>
                              {isDraft && (
                                <Link
                                  href="/portal/payments"
                                  className="ml-auto px-3.5 py-1.5 bg-[#E63946] hover:bg-red-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 shadow-xs cursor-pointer"
                                >
                                  <CreditCard className="w-3.5 h-3.5" />
                                  <span>Pay Now &amp; Attach Slip</span>
                                </Link>
                              )}
                              <span style={{ display: 'none' }}>
                              </span>
                            </div>
                          )}

                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-black uppercase text-slate-400 tracking-wider">
                                  <th className="py-3 px-3 w-10">#</th>
                                  <th className="py-3 px-4">Athlete</th>
                                  <th className="py-3 px-4">Category / Division</th>
                                  <th className="py-3 px-4">Video Status</th>
                                  <th className="py-3 px-4 text-right pr-6">Action</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 text-slate-700">
                                {(() => {
                                  const flattenedRows: Array<{
                                    ath: any;
                                    athIdx: number;
                                    catRow: ReturnType<typeof getAthleteCategoryRows>[number];
                                  }> = [];

                                  athletesList.forEach((ath: any, athIdx: number) => {
                                    const catRows = getAthleteCategoryRows(String(reg._id), ath, athIdx, localVideos);
                                    catRows.forEach((catRow) => {
                                      flattenedRows.push({ ath, athIdx, catRow });
                                    });
                                  });

                                  return flattenedRows.map(({ ath, athIdx, catRow }, rowIdx: number) => {
                                    const videoUrl = catRow.videoUrl;
                                    const hasSubmitted = Boolean(videoUrl);
                                    const categoryLabel = catRow.categoryName
                                      ? `${catRow.categoryName}${catRow.subCategory ? ` (${catRow.subCategory})` : ''}`
                                      : catRow.subCategory || 'Competition Routine';

                                    return (
                                      <tr key={`${ath._id || athIdx}_${catRow.categoryIndex}`} className="hover:bg-slate-50/70 transition">
                                        <td className="py-3.5 px-3 font-bold text-slate-400">{rowIdx + 1}</td>
                                        <td className="py-3.5 px-4 font-black text-slate-900">
                                          <div className="flex items-center gap-2 flex-wrap">
                                            <span>{ath.name}</span>
                                            {catRow.totalCategories > 1 && (
                                              <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#1E3A8A] border border-blue-200 text-[10px] font-black uppercase">
                                                Category #{catRow.categoryIndex + 1}
                                              </span>
                                            )}
                                          </div>
                                          <div className="text-[11px] text-slate-400 font-normal">
                                            {ath.age ? `${ath.age} Yrs` : '—'} / {ath.gender || 'Male'}
                                          </div>
                                        </td>
                                        <td className="py-3.5 px-4 text-xs">
                                          {renderCategoryDivision(catRow.categoryName, catRow.subCategory, ath)}
                                        </td>
                                        <td className="py-3.5 px-4">
                                          {hasSubmitted ? (
                                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                                              <Check className="w-3 h-3 text-emerald-600" />
                                              <span>Video Submitted</span>
                                            </div>
                                          ) : (
                                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black uppercase bg-slate-100 text-slate-600 border border-slate-200">
                                              <Clock className="w-3 h-3 text-slate-400" />
                                              <span>Pending</span>
                                            </div>
                                          )}
                                        </td>
                                        <td className="py-3.5 px-4 text-right pr-6">
                                          <div className="inline-flex items-center gap-2">
                                            {hasSubmitted && (
                                              <>
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    setPreviewVideo({
                                                      url: videoUrl,
                                                      videoProvider: catRow.videoProvider || null,
                                                      youtubeId: catRow.youtubeId,
                                                      athleteName: ath.name,
                                                      category: categoryLabel,
                                                    })
                                                  }
                                                  className="p-2 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-xl transition cursor-pointer border border-purple-200"
                                                  title="Watch Submitted Video"
                                                >
                                                  <Play className="w-3.5 h-3.5 fill-current" />
                                                </button>
                                                <a
                                                  href={getSafeExternalVideoUrl(videoUrl, catRow.youtubeId)}
                                                  target="_blank"
                                                  rel="noopener noreferrer"
                                                  className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl transition cursor-pointer border border-slate-200"
                                                  title="Open Saved Video Link"
                                                >
                                                  <ExternalLink className="w-3.5 h-3.5" />
                                                </a>
                                              </>
                                            )}

                                            {(() => {
                                              const isEventVideoUnlocked = Boolean(
                                                activeEventGroup.event.videoSubmissionsOpen ||
                                                activeEventGroup.event.isVideoUnlocked ||
                                                activeEventGroup.regs.some((r: any) => r.isVideoUnlocked)
                                              );
                                              const isRegUnlocked = Boolean(isEventVideoUnlocked || reg.isVideoUnlocked);

                                              if (!isRegUnlocked) {
                                                return (
                                                  <button
                                                    type="button"
                                                    disabled
                                                    title="Video submissions are currently locked by administration"
                                                    className="px-3.5 py-1.5 bg-amber-50 text-amber-800 rounded-xl font-bold text-xs border border-amber-200 flex items-center gap-1.5 cursor-not-allowed select-none"
                                                  >
                                                    <Lock className="w-3.5 h-3.5 text-amber-600" />
                                                    <span>Locked by Admin</span>
                                                  </button>
                                                );
                                              }

                                              if (isApproved) {
                                                return (
                                                  <button
                                                    type="button"
                                                    onClick={() => handleOpenUploadModal(reg._id, athIdx, ath, catRow, isApproved, isRegUnlocked)}
                                                    className="px-3.5 py-1.5 bg-[#E63946] hover:bg-red-700 text-white rounded-xl font-bold text-xs shadow-xs transition cursor-pointer flex items-center gap-1.5"
                                                  >
                                                    <Upload className="w-3.5 h-3.5" />
                                                    <span>{hasSubmitted ? 'Replace Video' : 'Upload Video'}</span>
                                                  </button>
                                                );
                                              }

                                              return (
                                                <button
                                                  type="button"
                                                  disabled
                                                  title="Payment approval is required before uploading video"
                                                  className="px-3.5 py-1.5 bg-slate-100 text-slate-400 rounded-xl font-bold text-xs border border-slate-200 flex items-center gap-1.5 cursor-not-allowed select-none"
                                                >
                                                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                                                  <span>Payment Required</span>
                                                </button>
                                              );
                                            })()}
                                          </div>
                                        </td>
                                      </tr>
                                    );
                                  });
                                })()}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* MODAL: VIDEO SUBMISSION UPLOAD */}
      {activeUploadTarget && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-sm p-4 flex justify-center items-center animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-5">
            {confirmedSubmission ? (
              <div className="space-y-5 text-center animate-in fade-in" role="status" aria-live="polite">
                <div className="w-16 h-16 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-lg">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <div>
                  <span className="text-[11px] font-black uppercase text-emerald-700 tracking-wider">
                    Submission Confirmed
                  </span>
                  <h3 className="text-lg font-black text-slate-900 mt-0.5">Video submitted successfully!</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    The tournament administration can now review this performance video.
                  </p>
                </div>
                <dl className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-xs text-left space-y-2">
                  <div className="flex justify-between gap-3">
                    <dt className="text-emerald-800 font-semibold">Athlete</dt>
                    <dd className="font-black text-slate-900 text-right">{confirmedSubmission.athleteName}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-emerald-800 font-semibold">Category</dt>
                    <dd className="font-black text-slate-900 text-right">{confirmedSubmission.categoryLabel}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-emerald-800 font-semibold">Submitted</dt>
                    <dd className="font-black text-slate-900 text-right">
                      {new Date(confirmedSubmission.submittedAt).toLocaleString('en-GB')}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-emerald-800 font-semibold">Status</dt>
                    <dd className="inline-flex items-center gap-1 font-black text-emerald-700 uppercase">
                      <Check className="w-3.5 h-3.5" /> Video Submitted
                    </dd>
                  </div>
                </dl>
                <div className="flex flex-col sm:flex-row justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const c = confirmedSubmission;
                      closeUploadModal();
                      setPreviewVideo({
                        url: c.videoUrl,
                        videoProvider: c.videoProvider,
                        youtubeId: c.youtubeId,
                        athleteName: c.athleteName,
                        category: c.categoryLabel,
                      });
                    }}
                    className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black shadow-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Watch Submitted Video</span>
                  </button>
                  <button
                    type="button"
                    onClick={closeUploadModal}
                    className="px-5 py-2.5 bg-[#0B132B] hover:bg-slate-800 text-white rounded-xl text-xs font-black transition cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
            <>
            <div className="flex justify-between items-start pb-3 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-black uppercase text-purple-600 tracking-wider">
                  Competition Performance Video
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-0.5">
                  Submit Video for {activeUploadTarget.athlete.name}
                </h3>
                <p className="text-xs font-bold text-[#1E3A8A] mt-1">
                  #{activeUploadTarget.categoryIndex + 1} {activeUploadTarget.categoryName || 'Tournament Routine'}
                  {activeUploadTarget.subCategory ? ` (${activeUploadTarget.subCategory})` : ''}
                </p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={closeUploadModal}
                aria-label="Close"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-700 block">
                  Option 1: Upload Video File (MP4, MOV)
                </label>
                <div className="border-2 border-dashed border-blue-200 hover:border-blue-500 rounded-2xl p-4 text-center cursor-pointer bg-slate-50/50">
                  {videoFileInput ? (
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                      <span className="truncate">
                        {videoFileInput.name}{' '}
                        <span className="text-slate-400 font-semibold">({formatMB(videoFileInput.size)})</span>
                      </span>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => {
                          setVideoFileInput(null);
                          setCanRetrySaveOnly(false);
                        }}
                        className="text-red-500 p-1 disabled:opacity-40"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="cursor-pointer flex flex-col items-center justify-center space-y-1">
                      <Film className="w-6 h-6 text-blue-600 mb-1" />
                      <span className="text-xs font-bold text-blue-700">Click to select video from computer</span>
                      <span className="text-[11px] text-slate-400">Max size: {MAX_VIDEO_MB} MB (MP4, MOV, MKV, WEBM, AVI)</span>
                      <input
                        type="file"
                        disabled={submitting}
                        accept="video/mp4,video/quicktime,video/webm,video/x-matroska,video/x-msvideo,.mp4,.mov,.avi,.wmv,.mkv,.webm,.m4v,.3gp,.flv"
                        onChange={(e) => {
                          const picked = e.target.files?.[0];
                          if (!picked) return;
                          setUploadError(
                            picked.size > MAX_VIDEO_BYTES
                              ? `This video is ${formatMB(picked.size)}, larger than the ${MAX_VIDEO_MB} MB limit. Please choose a smaller file.`
                              : ''
                          );
                          setVideoFileInput(picked);
                        }}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 text-slate-300 text-xs font-bold">
                <div className="h-px bg-slate-200 flex-1" />
                <span>OR</span>
                <div className="h-px bg-slate-200 flex-1" />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-700 block">
                  Option 2: Video URL (YouTube Unlisted / Google Drive Link)
                </label>
                <input
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=... or Google Drive link"
                  value={videoLinkInput}
                  disabled={submitting}
                  onChange={(e) => setVideoLinkInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-600 font-mono"
                />
                <p className="text-[11px] text-slate-400">
                  Make sure Google Drive link permissions are set to &quot;Anyone with the link can view&quot;.
                </p>
              </div>

              {submitting && (
                <div className="space-y-1.5" role="status" aria-live="polite">
                  <div className="flex justify-between gap-3 text-[11px] font-bold text-slate-700">
                    <span>{uploadStage || 'Preparing secure upload...'}</span>
                    <span className="tabular-nums">{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                    <div
                      className={`h-2.5 rounded-full transition-all duration-300 ${
                        uploadProgress >= 95 ? 'bg-emerald-600 animate-pulse' : 'bg-red-600'
                      }`}
                      style={{ width: `${Math.max(2, uploadProgress)}%` }}
                    />
                  </div>
                  {uploadBytes && uploadProgress < 95 && (
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      {formatMB(uploadBytes.loaded)} of {formatMB(uploadBytes.total)}
                    </p>
                  )}
                  <p className="text-[11px] text-amber-700 font-semibold">
                    Please keep this page open until the upload finishes.
                  </p>
                </div>
              )}

              {uploadError && !submitting && (
                <div
                  role="alert"
                  className="p-3.5 rounded-2xl bg-red-50 border-2 border-red-300 text-red-800 flex items-start gap-2.5"
                >
                  <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-black">Video not submitted</p>
                    <p className="font-semibold mt-0.5 leading-snug">{uploadError}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                disabled={submitting}
                onClick={closeUploadModal}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSaveVideoSubmission}
                className="px-5 py-2 bg-[#E63946] hover:bg-red-700 text-white rounded-xl text-xs font-black shadow-xs transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                {submitting
                  ? uploadProgress >= 95
                    ? 'Finalizing...'
                    : `Uploading (${uploadProgress}%)...`
                  : canRetrySaveOnly && uploadError
                  ? 'Retry Saving'
                  : uploadError
                  ? 'Try Again'
                  : 'Submit Video'}
              </button>
            </div>
            </>
            )}
          </div>
        </div>
      )}

      {/* MODAL: PREVIEW ATHLETE VIDEO */}
      {previewVideo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs animate-in fade-in"
          onClick={() => setPreviewVideo(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl relative border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  {previewVideo.athleteName} &mdash; Routine Video
                </h3>
                {previewVideo.category && (
                  <p className="text-xs text-slate-500 font-semibold">{previewVideo.category}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {(() => {
                  const safeUrl = getSafeExternalVideoUrl(previewVideo.url, previewVideo.youtubeId);
                  return safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-xs rounded-xl flex items-center gap-1.5 border border-purple-200 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open Link</span>
                    </a>
                  ) : null;
                })()}
                <button
                  type="button"
                  onClick={() => setPreviewVideo(null)}
                  className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <UniversalAthletePlayer
              videoUrl={previewVideo.url}
              videoProvider={previewVideo.videoProvider}
              youtubeId={previewVideo.youtubeId}
              title={`${previewVideo.athleteName} Routine Video`}
              autoPlay={true}
              className="w-full"
            />

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewVideo(null)}
                className="px-5 py-2 bg-[#0B132B] hover:bg-slate-800 text-white font-bold rounded-xl text-xs cursor-pointer transition"
              >
                Close Player
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}