// Which video belongs to which category entry of an athlete. Used by the admin portal and the team head's
// video page, so both always report the same entries as submitted or missing.

// Helper: Normalizer to avoid casing, spaces, punctuation and typo differences
export const cleanStr = (val: any): string =>
  String(val || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

const entryCategoryId = (entry: any): string =>
  typeof entry === 'object' && entry !== null
    ? String(entry.categoryId || entry._id || entry.id || '').trim()
    : String(entry || '').trim();

const entryCategoryName = (entry: any): string =>
  typeof entry === 'object' && entry !== null
    ? String(entry.categoryName || entry.name || entry.title || '').trim()
    : '';

const entrySubCategory = (entry: any): string =>
  typeof entry === 'object' && entry !== null
    ? String(entry.subCategory || entry.selectedSubcategory || entry.division || entry.subDivision || '').trim()
    : '';

const youtubeWatchUrl = (youtubeId: any): string =>
  youtubeId ? `https://www.youtube.com/watch?v=${String(youtubeId).trim()}` : '';

const entryVideoUrl = (entry: any): string =>
  typeof entry === 'object' && entry !== null
    ? String(entry.videoUrl || entry.submissionVideoUrl || entry.youtubeUrl || youtubeWatchUrl(entry.youtubeId) || '').trim()
    : '';

const isSameCategory = (a: { id: string; name: string }, b: { id: string; name: string }): boolean =>
  Boolean((a.id && b.id && a.id === b.id) || (a.name && b.name && cleanStr(a.name) === cleanStr(b.name)));

/** The athlete's category entries: selectedCategories, or categories on older records. */
export const getCategoryEntries = (player: any): any[] => {
  if (Array.isArray(player?.selectedCategories) && player.selectedCategories.length > 0) return player.selectedCategories;
  if (Array.isArray(player?.categories) && player.categories.length > 0) return player.categories;
  return [];
};

export interface ResolvedSlotVideo {
  videoUrl: string;
  videoProvider: string | null;
  youtubeId: string | null;
}

/**
 * The video of one category entry, looked up in this order: the entry itself, the same entry in the
 * athlete's other category list, categoryVideos, then the athlete's root video (first entry only).
 *
 * An athlete can enter one category twice with different divisions, so a video saved for one of those
 * entries is never shown for the other.
 */
export const resolveSlotVideo = (
  player: any,
  catIdx: number,
  /** Category name to use when the entry only stores an id. */
  knownName = ''
): ResolvedSlotVideo => {
  const entries = getCategoryEntries(player);
  // Records without entries are one slot, described by the athlete's own fields.
  const entry = entries.length > 0 ? entries[catIdx] : { categoryId: player?.categoryId, categoryName: player?.categoryName };
  const self = { id: entryCategoryId(entry), name: entryCategoryName(entry) || knownName };
  const selfSub = cleanStr(entrySubCategory(entry));
  const isSame = (item: any) => isSameCategory({ id: entryCategoryId(item), name: entryCategoryName(item) }, self);
  const enteredOnce = entries.filter(isSame).length <= 1;
  const sameDivision = (item: any) => enteredOnce || cleanStr(entrySubCategory(item)) === selfSub;

  const pick = (source: any): ResolvedSlotVideo | null => {
    const videoUrl = entryVideoUrl(source);
    if (!videoUrl) return null;
    const root = videoUrl === player?.videoUrl ? player : null;
    return {
      videoUrl,
      videoProvider: source.videoProvider || root?.videoProvider || null,
      youtubeId: source.youtubeId || root?.youtubeId || null,
    };
  };

  const fromEntry = pick(entry);
  if (fromEntry) return fromEntry;

  const otherList: any[] = Array.isArray(player?.categories) && player.categories !== entries ? player.categories : [];
  const fromOtherList = pick(
    [otherList[catIdx], ...otherList].find((item) => item && isSame(item) && sameDivision(item))
  );
  if (fromOtherList) return fromOtherList;

  const videos: any[] = (Array.isArray(player?.categoryVideos) ? player.categoryVideos : []).filter(entryVideoUrl);
  const isForSelf = (cv: any) =>
    isSameCategory({ id: String(cv.categoryId || '').trim(), name: String(cv.categoryName || '').trim() }, self);
  const byIndex = videos.find(
    (cv) =>
      cv.categoryIndex === catIdx &&
      ((!cv.categoryId && !cv.categoryName) || (isForSelf(cv) && (!entrySubCategory(cv) || sameDivision(cv))))
  );
  const fromVideos = pick(byIndex || videos.find((cv) => isForSelf(cv) && sameDivision(cv)));
  if (fromVideos) return fromVideos;

  if (catIdx === 0) {
    const videoUrl = String(player?.videoSubmissionUrl || '').trim();
    const fromRoot = pick(player) || (videoUrl ? pick({ ...player, videoUrl }) : null);
    if (fromRoot) return fromRoot;
  }
  return { videoUrl: '', videoProvider: null, youtubeId: null };
};
