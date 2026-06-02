import { useState, useEffect, useCallback } from "react";

const BOOKMARK_KEY = "ertegi_bookmarks";

export interface Bookmark {
  id: string;
  title: string;
  coverEmoji: string;
  category: string;
  addedAt: number;
}

function load(): Bookmark[] {
  try {
    const raw = localStorage.getItem(BOOKMARK_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function save(items: Bookmark[]) {
  try {
    localStorage.setItem(BOOKMARK_KEY, JSON.stringify(items));
  } catch {}
}

export function useBookmarks() {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(load);

  useEffect(() => {
    save(bookmarks);
  }, [bookmarks]);

  const isBookmarked = useCallback(
    (id: string) => bookmarks.some((b) => b.id === id),
    [bookmarks]
  );

  const addBookmark = useCallback((item: Omit<Bookmark, "addedAt">) => {
    setBookmarks((prev) => {
      if (prev.some((b) => b.id === item.id)) return prev;
      return [{ ...item, addedAt: Date.now() }, ...prev];
    });
  }, []);

  const removeBookmark = useCallback((id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const toggleBookmark = useCallback(
    (item: Omit<Bookmark, "addedAt">) => {
      if (isBookmarked(item.id)) {
        removeBookmark(item.id);
      } else {
        addBookmark(item);
      }
    },
    [isBookmarked, addBookmark, removeBookmark]
  );

  return { bookmarks, isBookmarked, addBookmark, removeBookmark, toggleBookmark };
}
