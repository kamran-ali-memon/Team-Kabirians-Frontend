import { useCallback, useEffect, useState } from 'react';
import api from '@/lib/api';
import type { SavedResultCard } from '@/lib/resultCards';
import { ALL_ATHLETES } from './resultRows';

interface CategoryLike {
  _id?: unknown;
  name?: string;
  subcategories?: unknown;
}

const key = (value: unknown) => String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Sub-category names of a category, stored either as a list or as comma-separated text. */
export const divisionNames = (category: CategoryLike): string[] => {
  const list = category.subcategories;
  const items: unknown[] = Array.isArray(list) ? list : String(list || '').split(',');
  return items
    .map((item) => (typeof item === 'string' ? item : (item as { name?: string; title?: string })?.name || (item as { title?: string })?.title || ''))
    .map((name) => name.trim())
    .filter(Boolean);
};

/** Saved cards that belong to a category: by id, or by name when that category was deleted and created again. */
export const cardsInCategory = <T extends CategoryLike>(cards: SavedResultCard[], category: T, eventCategories: T[]) =>
  cards.filter((card) => {
    const owner =
      eventCategories.find((c) => String(c._id) === card.categoryId) ??
      eventCategories.find((c) => key(c.name) === key(card.categoryName));
    return owner !== undefined && String(owner._id) === String(category._id);
  });

/** Saved cards of one division folder. A card whose division no longer exists is kept under "All Athletes". */
export const cardsInDivision = (categoryCards: SavedResultCard[], category: CategoryLike, division: string) => {
  const names = divisionNames(category);
  return categoryCards.filter((card) => {
    const folder = names.find((name) => key(name) === key(card.subCategory)) ?? ALL_ATHLETES;
    return key(folder) === key(division);
  });
};

/**
 * Every result card saved for a tournament, drafts included. Reloads when the card editor closes, so the
 * folders always show the latest status. Pass null when no tournament is open.
 */
export function useSavedResultCards(eventId: string | null, editorOpen: boolean) {
  const [loaded, setLoaded] = useState<{ eventId: string; cards: SavedResultCard[] } | null>(null);
  const [failedEventId, setFailedEventId] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!eventId || editorOpen) return;
    let active = true;
    api
      .get('/admin/result-cards', { params: { eventId }, skipCache: true })
      .then((res) => {
        if (!active) return;
        setLoaded({ eventId, cards: Array.isArray(res.data?.data) ? res.data.data : [] });
        setFailedEventId(null);
      })
      .catch(() => {
        if (active) setFailedEventId(eventId);
      });
    return () => {
      active = false;
    };
  }, [eventId, editorOpen, attempt]);

  const isLoaded = eventId !== null && loaded?.eventId === eventId;
  const failed = eventId !== null && failedEventId === eventId;
  return {
    cards: isLoaded ? loaded.cards : [],
    loading: eventId !== null && !isLoaded && !failed,
    failed,
    retry: useCallback(() => setAttempt((n) => n + 1), []),
    /** Shows cards as live or private at once, after the server has changed them. */
    markPublished: useCallback(
      (ids: string[], published: boolean) =>
        setLoaded(
          (prev) => prev && { ...prev, cards: prev.cards.map((card) => (ids.includes(card._id) ? { ...card, published } : card)) }
        ),
      []
    ),
  };
}
