// Helper: Normalizer to avoid casing, spaces, punctuation and typo differences
const cleanStr = (val: any): string =>
  String(val || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

export const getAthletes = (reg: any): any[] => {
  if (!reg) return [];
  if (Array.isArray(reg.athletes) && reg.athletes.length > 0) return reg.athletes;
  if (Array.isArray(reg.players) && reg.players.length > 0) return reg.players;
  if (Array.isArray(reg.participants) && reg.participants.length > 0) return reg.participants;
  if (Array.isArray(reg.registrationDetails?.athletes) && reg.registrationDetails.athletes.length > 0) return reg.registrationDetails.athletes;
  if (Array.isArray(reg.registrationDetails?.players) && reg.registrationDetails.players.length > 0) return reg.registrationDetails.players;
  if (Array.isArray(reg.offlineAthletes) && reg.offlineAthletes.length > 0) return reg.offlineAthletes;
  
  if (reg.name && (reg.categoryName || reg.subCategory || reg.division || reg.belt || reg.category)) {
    return [reg];
  }

  return [];
};

export const getRegId = (reg: any): string => {
  if (!reg) return '';
  if (typeof reg === 'string') return reg.trim();
  const raw = reg._id || reg.id || reg.registrationId;
  if (!raw) return '';
  if (typeof raw === 'object' && raw.$oid) return String(raw.$oid);
  return String(raw).trim();
};

export const getEntityEventId = (item: any): string => {
  if (!item) return '';
  const raw = item.eventId || item.event || item.tournamentId;
  if (!raw) return '';
  if (typeof raw === 'object') {
    return String(raw._id || raw.id || '');
  }
  return String(raw).trim();
};

export const isRegPending = (st: string) => {
  const s = (st || '').toLowerCase();
  return s === 'under_review' || s === 'pending_payment' || s === 'pending';
};

export const isRegApproved = (st: string) => (st || '').toLowerCase() === 'approved';
export const isRegRejected = (st: string) => (st || '').toLowerCase() === 'rejected';

export const isInternationalReg = (reg: any): boolean => {
  if (!reg) return false;
  if (Array.isArray(reg.batches) && reg.batches.length > 0) {
    if (reg.batches.some((b: any) => isInternationalReg(b))) return true;
  }
  const curr = String(
    reg.currency || reg.paymentCurrency || reg.regCurrency || ''
  ).trim().toUpperCase();

  if (curr === 'USD' || reg.isInternational === true || reg.isUSD === true) {
    return true;
  }

  const country = String(reg.country || reg.teamCountry || '').trim().toLowerCase();
  if (country === 'international' || (country && country !== 'pakistan' && country !== 'pk')) {
    return true;
  }

  const athletes = getAthletes(reg);
  if (athletes.some((a: any) => String(a.currency || '').toUpperCase() === 'USD' || a.isInternational === true)) {
    return true;
  }

  const amt = Number(reg.totalAmountPaid || reg.totalAmountDue || reg.totalAmount || 0);
  if (amt > 0 && amt <= 150) {
    return true;
  }

  return false;
};

export const getCleanAthleteDivision = (player: any, fallbackSub = 'Standard Open'): string => {
  if (!player) return fallbackSub;

  const rawCats = Array.isArray(player.selectedCategories) && player.selectedCategories.length > 0
    ? player.selectedCategories
    : Array.isArray(player.categories) && player.categories.length > 0
    ? player.categories
    : [];

  const firstCat = rawCats[0];
  const catName =
    (typeof firstCat === 'object' && firstCat !== null ? firstCat.categoryName || firstCat.name || firstCat.title : '') ||
    player.categoryName ||
    player.category ||
    '';

  const subName =
    (typeof firstCat === 'object' && firstCat !== null ? firstCat.subCategory || firstCat.selectedSubcategory || firstCat.division : '') ||
    player.subCategory ||
    player.selectedSubcategory ||
    player.subDivision ||
    player.division ||
    player.weightCategory ||
    player.weight ||
    player.belt ||
    '';

  if (catName && subName && !subName.toLowerCase().includes(catName.toLowerCase())) return `${catName} (${subName})`;
  if (subName) return subName;
  if (catName) return catName;

  return fallbackSub && fallbackSub !== 'All Athletes' ? fallbackSub : 'Standard Open';
};

export const getPlayerVideoUrl = (player: any, reg: any, athIdx?: number): string => {
  if (!player && !reg) return '';
  const regId = getRegId(reg);

  // 1. Database se aane wale URLs (Cloudinary direct)
  if (player?.videoUrl) return player.videoUrl;
  if (player?.submissionVideoUrl) return player.submissionVideoUrl;
  if (player?.videoSubmissionUrl) return player.videoSubmissionUrl;
  if (player?.youtubeUrl) return player.youtubeUrl;
  if (reg?.videoSubmissionUrl) return reg.videoSubmissionUrl;

  // 2. LocalStorage match jo Team Head portal se save hua
  if (typeof window !== 'undefined' && regId) {
    try {
      const stored = localStorage.getItem('portal_video_submissions') || localStorage.getItem('team_videos');
      if (stored) {
        const parsed = JSON.parse(stored);

        // Exact match with index: "6ad742e7d2c27b011338c6b0_0"
        if (athIdx !== undefined && parsed[`${regId}_${athIdx}`]) {
          return parsed[`${regId}_${athIdx}`];
        }

        // Direct registration ID fallback
        if (parsed[regId]) {
          return typeof parsed[regId] === 'string' ? parsed[regId] : parsed[regId]?.url || '';
        }

        // Key contains regId fallback
        const matchedKey = Object.keys(parsed).find((k) => k.startsWith(regId));
        if (matchedKey && parsed[matchedKey]) {
          return typeof parsed[matchedKey] === 'string' ? parsed[matchedKey] : parsed[matchedKey]?.url || '';
        }
      }
    } catch (e) {}
  }

  return '';
};
// Deep Scanner Category Matching
export const doesAthleteMatchCategory = (
  player: any,
  categoryId: string,
  categoryName: string,
  totalEventCatsCount: number,
  allEventCategories: any[] = []
): boolean => {
  if (!player) return false;

  const targetId = String(categoryId || '').trim().toLowerCase();
  const targetName = cleanStr(categoryName);

  // 1. Check inside athlete's selectedCategories or categories array
  const rawCats = Array.isArray(player.selectedCategories) && player.selectedCategories.length > 0
    ? player.selectedCategories
    : Array.isArray(player.categories) && player.categories.length > 0
    ? player.categories
    : [];

  if (rawCats.length > 0) {
    const foundInList = rawCats.some((c: any) => {
      if (typeof c === 'object' && c !== null) {
        const cid = String(c.categoryId || c._id || c.id || '').trim().toLowerCase();
        const cname = cleanStr(c.categoryName || c.name || c.title || '');
        if (targetId && cid && (cid === targetId || cid.includes(targetId) || targetId.includes(cid))) return true;
        if (targetName && cname && (cname === targetName || cname.includes(targetName) || targetName.includes(cname))) return true;
      } else if (typeof c === 'string' && c.trim()) {
        const idOrName = c.trim().toLowerCase();
        const cleanVal = cleanStr(c);
        if (targetId && idOrName === targetId) return true;
        if (targetName && (cleanVal.includes(targetName) || targetName.includes(cleanVal))) return true;
      }
      return false;
    });
    if (foundInList) return true;
  }

  // 2. Direct check on root player properties
  const pCatName = cleanStr(player.categoryName || player.category || player.catName);
  const pCatId = String(player.categoryId || player.category_id || player.catId || '').trim().toLowerCase();

  if (targetId && pCatId && (pCatId === targetId || pCatId.includes(targetId) || targetId.includes(pCatId))) return true;
  if (targetName && pCatName && (pCatName.includes(targetName) || targetName.includes(pCatName))) {
    return true;
  }

  // 3. Deep scan inside player object
  try {
    const rawString = cleanStr(JSON.stringify(player));
    if (targetId && rawString.includes(targetId)) return true;
    if (targetName && rawString.includes(targetName)) return true;
  } catch (e) {}

  if (totalEventCatsCount === 1) return true;

  return false;
};

// Deep Scanner Subcategory Matching
export const doesAthleteMatchSubcategory = (
  player: any,
  targetSubName: string,
  allCategorySubs: string[] = [],
  categoryId?: string,
  categoryName?: string
): boolean => {
  if (!targetSubName || targetSubName === 'All Athletes') return true;

  const cleanTarget = cleanStr(targetSubName);
  if (!cleanTarget) return true;

  // 1. If athlete has selectedCategories, find the specific category and check its subcategory
  const rawCats = Array.isArray(player.selectedCategories) && player.selectedCategories.length > 0
    ? player.selectedCategories
    : Array.isArray(player.categories) && player.categories.length > 0
    ? player.categories
    : [];

  if (rawCats.length > 0) {
    const targetCatId = categoryId ? String(categoryId).trim().toLowerCase() : '';
    const targetCatName = categoryName ? cleanStr(categoryName) : '';

    const matchingCatItems = rawCats.filter((c: any) => {
      if (!targetCatId && !targetCatName) return true;
      if (typeof c === 'object' && c !== null) {
        const cid = String(c.categoryId || c._id || c.id || '').trim().toLowerCase();
        const cname = cleanStr(c.categoryName || c.name || c.title || '');
        if (targetCatId && cid && (cid === targetCatId || cid.includes(targetCatId) || targetCatId.includes(cid))) return true;
        if (targetCatName && cname && (cname === targetCatName || cname.includes(targetCatName) || targetCatName.includes(cname))) return true;
      }
      return false;
    });

    const candidatesToCheck = matchingCatItems.length > 0 ? matchingCatItems : rawCats;
    const catSubMatched = candidatesToCheck.some((c: any) => {
      if (typeof c === 'object' && c !== null) {
        const sub = cleanStr(c.subCategory || c.selectedSubcategory || c.division || c.subDivision || '');
        return sub && (sub === cleanTarget || sub.includes(cleanTarget) || cleanTarget.includes(sub));
      }
      return false;
    });
    if (catSubMatched) return true;
  }

  // 2. Direct check on root player
  const candidates: string[] = [
    player.subCategory,
    player.selectedSubcategory,
    player.division,
    player.subDivision,
    player.weightCategory,
    player.weight,
    player.belt,
    player.beltColor,
  ]
    .filter(Boolean)
    .map(cleanStr);

  const directMatch = candidates.some((val) => val === cleanTarget || val.includes(cleanTarget) || cleanTarget.includes(val));
  if (directMatch) return true;

  // 3. Deep scan inside player object
  try {
    const rawString = cleanStr(JSON.stringify(player));
    if (rawString.includes(cleanTarget)) return true;
  } catch (e) {}

  return false;
};

export const getCategoryAthletesCount = (
  registrations: any[],
  categories: any[],
  eventId: string,
  categoryId: string,
  categoryName: string
): number => {
  const targetEvId = String(eventId || '');
  const eventRegs = registrations.filter((r) => getEntityEventId(r) === targetEvId);
  const eventCats = categories.filter((c) => getEntityEventId(c) === targetEvId);

  let count = 0;
  eventRegs.forEach((reg) => {
    const athleteList = getAthletes(reg);
    athleteList.forEach((player: any) => {
      if (doesAthleteMatchCategory(player, categoryId, categoryName, eventCats.length, eventCats)) {
        count++;
      }
    });
  });
  return count;
};

export const getSubcategoryAthletesCount = (
  registrations: any[],
  categories: any[],
  eventId: string,
  categoryId: string,
  categoryName: string,
  subName: string
): number => {
  const targetEvId = String(eventId || '');
  const eventRegs = registrations.filter((r) => getEntityEventId(r) === targetEvId);
  const eventCats = categories.filter((c) => getEntityEventId(c) === targetEvId);

  let count = 0;
  eventRegs.forEach((reg) => {
    const athleteList = getAthletes(reg);
    athleteList.forEach((player: any) => {
      if (
        doesAthleteMatchCategory(player, categoryId, categoryName, eventCats.length, eventCats) &&
        doesAthleteMatchSubcategory(player, subName, [], categoryId, categoryName)
      ) {
        count++;
      }
    });
  });

  return count;
};

export const downloadReceiptImage = async (url: string, filename: string) => {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename || 'Payment_Proof.jpg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(blobUrl);
  } catch (e) {
    window.open(url, '_blank');
  }
};

export const exportCategoryWiseCSV = (targetEvent: any, eventRegs: any[]) => {
  const headers = [
    'Category Name', 'Subcategory / Division', 'Team Name', 'Team Head',
    'Contact Phone', 'Athlete Name', 'Weight Category', 'Currency',
    'Fee Due', 'Fee Paid', 'Status'
  ];
  const rows: string[][] = [];
  const flatAthletes: any[] = [];

  eventRegs.forEach((reg) => {
    const tName = reg.teamName || reg.teamId?.teamName || 'Team';
    const tHead = reg.coachName || reg.teamHead?.name || reg.teamId?.teamHeadName || 'Coach';
    const phone = reg.coachPhone || reg.phone || reg.teamId?.contactPhone || '—';
    const curr = isInternationalReg(reg) ? 'USD' : 'PKR';
    const due = reg.remainingBalance || 0;
    const paid = reg.totalAmountPaid || reg.totalAmountDue || 0;
    const st = reg.registrationStatus || 'under_review';
    const athleteList = getAthletes(reg);

    athleteList.forEach((player: any) => {
      const rawCats =
        player.selectedCategories && player.selectedCategories.length > 0
          ? player.selectedCategories
          : [{ categoryName: player.categoryName || 'General', selectedSubcategory: getCleanAthleteDivision(player) }];

      rawCats.forEach((cat: any) => {
        flatAthletes.push({
          catName: cat.categoryName || cat.name || player.categoryName || 'General',
          subName: cat.subCategory || cat.selectedSubcategory || getCleanAthleteDivision(player),
          tName, tHead, phone,
          playerName: player.name,
          weight: player.weightCategory || player.subCategory || '—',
          curr, due, paid, st
        });
      });
    });
  });

  flatAthletes.sort((a, b) => a.catName.localeCompare(b.catName) || a.subName.localeCompare(b.subName));
  flatAthletes.forEach((item) => {
    rows.push([
      `"${item.catName}"`, `"${item.subName}"`, `"${item.tName}"`, `"${item.tHead}"`,
      `"${item.phone}"`, `"${item.playerName}"`, `"${item.weight}"`, `"${item.curr}"`,
      `"${item.due}"`, `"${item.paid}"`, `"${item.st}"`
    ]);
  });

  const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `${(targetEvent.title || 'Event').replace(/\s+/g, '_')}_Roster.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const exportSingleCategoryCSV = (
  registrations: any[],
  categories: any[],
  targetEvent: any,
  targetCategory: any
) => {
  const targetEvId = String(targetEvent._id || targetEvent.id || '');
  const eventRegs = registrations.filter((r) => getEntityEventId(r) === targetEvId);
  const eventCats = categories.filter((c) => getEntityEventId(c) === targetEvId);

  const headers = [
    'Category Name', 'Subcategory / Division', 'Athlete Name', 'Weight Category',
    'Team Name', 'Coach / Head', 'Phone Number', 'Payment Status', 'Currency', 'Amount Paid'
  ];
  const rows: string[][] = [];
  const flatAthletes: any[] = [];

  eventRegs.forEach((reg) => {
    const tName = reg.teamName || reg.teamId?.teamName || 'Team';
    const tHead = reg.coachName || reg.teamHead?.name || reg.teamId?.teamHeadName || 'Coach';
    const phone = reg.coachPhone || reg.phone || reg.teamId?.contactPhone || '—';
    const curr = isInternationalReg(reg) ? 'USD' : 'PKR';
    const paid = reg.totalAmountPaid || reg.totalAmountDue || 0;
    const st = reg.registrationStatus || 'under_review';
    const athleteList = getAthletes(reg);

    athleteList.forEach((player: any) => {
      if (doesAthleteMatchCategory(player, targetCategory._id, targetCategory.name, eventCats.length, eventCats)) {
        const rawCats = Array.isArray(player.selectedCategories) && player.selectedCategories.length > 0
          ? player.selectedCategories
          : Array.isArray(player.categories) && player.categories.length > 0
          ? player.categories
          : [];
        const tId = String(targetCategory._id || targetCategory.id || '').trim().toLowerCase();
        const tName = cleanStr(targetCategory.name);
        const matched = rawCats.find((c: any) => {
          if (typeof c === 'object' && c !== null) {
            const cid = String(c.categoryId || c._id || c.id || '').trim().toLowerCase();
            const cname = cleanStr(c.categoryName || c.name || c.title || '');
            return (tId && cid && (cid === tId || cid.includes(tId) || tId.includes(cid))) ||
                   (tName && cname && (cname === tName || cname.includes(tName) || tName.includes(cname)));
          }
          return false;
        });

        const sub = (matched && (matched.subCategory || matched.selectedSubcategory || matched.division || matched.subDivision)) || getCleanAthleteDivision(player);

        flatAthletes.push({
          catName: targetCategory.name,
          subName: sub,
          playerName: player.name,
          weight: player.weightCategory || player.subCategory || '—',
          tName, tHead, phone, st, curr, paid,
        });
      }
    });
  });

  flatAthletes.sort((a, b) => a.subName.localeCompare(b.subName) || a.playerName.localeCompare(b.playerName));
  flatAthletes.forEach((item) => {
    rows.push([
      `"${item.catName}"`, `"${item.subName}"`, `"${item.playerName}"`, `"${item.weight}"`,
      `"${item.tName}"`, `"${item.tHead}"`, `"${item.phone}"`, `"${item.st}"`, `"${item.curr}"`, `"${item.paid}"`
    ]);
  });

  const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `${(targetEvent.title || 'Event').replace(/\s+/g, '_')}_${targetCategory.name.replace(/\s+/g, '_')}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export interface ConsolidatedPaymentSlip {
  batchId: string;
  batchNumber: number;
  transactionId: string;
  paymentMethod: string;
  paymentDate: string | Date;
  amountPaid: number;
  amountDue: number;
  remainingBalance: number;
  slipUrl: string;
  status: string;
  registration: any;
}

export interface ConsolidatedTeamGroup {
  _id: string;
  id: string;
  groupKey: string;
  teamName: string;
  coachName: string;
  coachPhone: string;
  coachEmail: string;
  eventId: any;
  batches: any[];
  allAthletes: any[];
  athletes: any[];
  totalAthletesCount: number;
  totalCategoryEntries: number;
  totalAmountDue: number;
  totalAmountPaid: number;
  approvedAmountPaid: number;
  remainingBalance: number;
  paymentOption: string;
  registrationStatus: string;
  status: string;
  paymentSlips: ConsolidatedPaymentSlip[];
}

export const getTeamGroupKey = (r: any): string => {
  if (!r) return '';
  const rawName = (r.teamName || r.teamId?.teamName || '').trim();
  const cleanName = rawName.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (cleanName && cleanName !== 'registeredteam' && cleanName !== 'team') {
    return `name_${cleanName}`;
  }

  const teamId = r.teamId?._id ? String(r.teamId._id) : (r.teamId && typeof r.teamId === 'string' ? r.teamId : '');
  if (teamId && teamId !== 'undefined' && teamId !== 'null') {
    return `team_${teamId}`;
  }

  const userId = r.userId?._id ? String(r.userId._id) : (r.userId && typeof r.userId === 'string' ? r.userId : '');
  if (userId && userId !== 'undefined' && userId !== 'null') {
    return `user_${userId}`;
  }

  return `reg_${getRegId(r)}`;
};

export const groupRegistrationsByTeam = (regs: any[]): ConsolidatedTeamGroup[] => {
  if (!Array.isArray(regs) || regs.length === 0) return [];

  const groupsMap = new Map<string, any[]>();

  regs.forEach((reg) => {
    const groupKey = getTeamGroupKey(reg);
    if (!groupsMap.has(groupKey)) {
      groupsMap.set(groupKey, []);
    }
    groupsMap.get(groupKey)!.push(reg);
  });

  const consolidated: ConsolidatedTeamGroup[] = [];

  groupsMap.forEach((batchList, groupKey) => {
    // Sort batches by creation date ascending (oldest first: Batch #1, Batch #2, etc.)
    batchList.sort((a, b) => {
      const tA = new Date(a.createdAt || a.paymentDate || 0).getTime();
      const tB = new Date(b.createdAt || b.paymentDate || 0).getTime();
      return tA - tB;
    });

    const primaryReg = batchList[0];
    const latestReg = batchList[batchList.length - 1];

    const teamName = primaryReg.teamName || primaryReg.teamId?.teamName || latestReg.teamName || 'Registered Team';
    const coachName = primaryReg.coachName || primaryReg.teamHead?.name || primaryReg.teamId?.teamHeadName || latestReg.coachName || 'Coach';
    const coachPhone = primaryReg.coachPhone || primaryReg.phone || primaryReg.teamHead?.phone || primaryReg.teamId?.contactPhone || latestReg.coachPhone || '—';
    const coachEmail = primaryReg.coachEmail || primaryReg.email || primaryReg.teamHead?.email || primaryReg.teamId?.email || latestReg.coachEmail || '—';

    // Compile athletes across all batches with batch tags
    const allAthletes: any[] = [];
    let totalCategoryEntries = 0;
    batchList.forEach((b, bIdx) => {
      const bAthletes = getAthletes(b);
      const bNumber = bIdx + 1;
      const bId = getRegId(b);
      bAthletes.forEach((ath: any) => {
        const rawCats = Array.isArray(ath.selectedCategories) && ath.selectedCategories.length > 0
          ? ath.selectedCategories
          : Array.isArray(ath.categories) && ath.categories.length > 0
          ? ath.categories
          : [];
        const catCount = rawCats.length > 0 ? rawCats.length : 1;
        totalCategoryEntries += catCount;

        allAthletes.push({
          ...ath,
          _batchNumber: bNumber,
          _batchId: bId,
          _batchCreatedAt: b.createdAt || b.paymentDate,
          _batchStatus: b.registrationStatus || b.status,
          _athleteGlobalIndex: allAthletes.length + 1,
        });
      });
    });

    // Calculate aggregated financials
    let totalAmountDue = 0;
    let totalAmountPaid = 0;
    let approvedAmountPaid = 0;
    let remainingBalance = 0;

    batchList.forEach((b) => {
      const bDue = Number(b.totalAmountDue || 0);
      const bPaid = Number(b.totalAmountPaid !== undefined ? b.totalAmountPaid : (b.totalAmountDue || 0));
      const bRem = Number(b.remainingBalance || 0);

      totalAmountDue += bDue;
      totalAmountPaid += bPaid;
      remainingBalance += bRem;

      if (isRegApproved(b.registrationStatus || b.status)) {
        approvedAmountPaid += bPaid;
      }
    });

    // Payment Option
    const hasHalf = batchList.some((b) => (b.paymentOption || '').toLowerCase() === 'half');
    const paymentOption = hasHalf ? 'half' : 'full';

    // Consolidated Status
    const allApproved = batchList.every((b) => (b.registrationStatus || b.status) === 'approved');
    const allRejected = batchList.every((b) => (b.registrationStatus || b.status) === 'rejected');
    const anyUnderReview = batchList.some((b) => {
      const st = (b.registrationStatus || b.status || '').toLowerCase();
      return st === 'under_review' || st === 'pending_payment' || st === 'pending';
    });

    let registrationStatus = 'under_review';
    if (anyUnderReview) {
      registrationStatus = 'under_review';
    } else if (allApproved) {
      registrationStatus = 'approved';
    } else if (allRejected) {
      registrationStatus = 'rejected';
    } else {
      registrationStatus = 'approved';
    }

    // Compile all payment slips across all batches
    const paymentSlips: ConsolidatedPaymentSlip[] = [];
    batchList.forEach((b, bIdx) => {
      const slipUrl =
        b.paymentSlipUrl ||
        b.paymentProofUrl ||
        b.slipUrl ||
        b.receiptUrl ||
        b.proofUrl ||
        b.paymentProof ||
        b.paymentSlip ||
        '';

      const bNumber = bIdx + 1;
      const bId = getRegId(b);

      if (slipUrl || b.transactionId) {
        paymentSlips.push({
          batchId: bId,
          batchNumber: bNumber,
          transactionId: b.transactionId || b.lastTransactionId || `TX-BATCH-${bNumber}`,
          paymentMethod: b.paymentMethod || 'Bank Transfer',
          paymentDate: b.paymentDate || b.createdAt || new Date(),
          amountPaid: Number(b.totalAmountPaid !== undefined ? b.totalAmountPaid : (b.totalAmountDue || 0)),
          amountDue: Number(b.totalAmountDue || 0),
          remainingBalance: Number(b.remainingBalance || 0),
          slipUrl,
          status: b.registrationStatus || b.status || 'under_review',
          registration: b,
        });
      }

      const remSlip = b.remainingSlipUrl || b.remainingPaymentSlipUrl;
      if (remSlip) {
        paymentSlips.push({
          batchId: bId,
          batchNumber: bNumber,
          transactionId: b.remainingTransactionId || `REM-${b.transactionId || bNumber}`,
          paymentMethod: b.paymentMethod || 'Bank Transfer',
          paymentDate: b.remainingPaymentDate || b.updatedAt || new Date(),
          amountPaid: Number(b.remainingBalance || 0),
          amountDue: Number(b.remainingBalance || 0),
          remainingBalance: 0,
          slipUrl: remSlip,
          status: b.registrationStatus || b.status || 'under_review',
          registration: b,
        });
      }
    });

    const primaryId = getRegId(latestReg) || getRegId(primaryReg);

    consolidated.push({
      _id: primaryId,
      id: primaryId,
      groupKey,
      teamName,
      coachName,
      coachPhone,
      coachEmail,
      eventId: primaryReg.eventId,
      batches: batchList,
      allAthletes,
      athletes: allAthletes,
      totalAthletesCount: allAthletes.length,
      totalCategoryEntries,
      totalAmountDue,
      totalAmountPaid,
      approvedAmountPaid,
      remainingBalance,
      paymentOption,
      registrationStatus,
      status: registrationStatus,
      paymentSlips,
    });
  });

  return consolidated;
};