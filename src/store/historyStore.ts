import { create } from "zustand";
import type { Element } from "../types/elements";

const MAX_HISTORY_ENTRIES = 200;

export interface SceneSnapshot {
  elements: Element[];
  timestamp: number;
  label?: string;
}

interface TransactionState {
  inTransaction: boolean;
  transactionLabel: string;
  transactionStartSnapshot: Element[] | null;
}

interface HistoryState {
  /**
   * `past` stores snapshots BEFORE the user-visible state. The CURRENT scene
   * is NOT in `past` — it lives in the whiteboard store. This keeps undo()
   * simple: pop the last `past` entry, push the live scene to `future`, and
   * apply the popped snapshot to the canvas.
   */
  past: SceneSnapshot[];
  future: SceneSnapshot[];
  transaction: TransactionState;

  pushSnapshot: (previousElements: Element[], label?: string) => void;
  beginTransaction: (label: string, currentElements: Element[]) => void;
  commitTransaction: (currentElements: Element[]) => void;
  cancelTransaction: () => void;
  undo: (currentElements: Element[]) => Element[] | null;
  redo: (currentElements: Element[]) => Element[] | null;
  clear: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  past: [],
  future: [],
  transaction: {
    inTransaction: false,
    transactionLabel: "",
    transactionStartSnapshot: null,
  },

  /**
   * Record `previousElements` as a recoverable state. Call this BEFORE
   * mutating the scene — the snapshot represents what undo should restore.
   */
  pushSnapshot: (previousElements, label) => {
    const state = get();

    // During a transaction, suppress incremental snapshots; commit() will
    // create one canonical entry at the end.
    if (state.transaction.inTransaction) {
      return;
    }

    set((historyState) => {
      const newPast = [
        ...historyState.past,
        {
          elements: deepClone(previousElements),
          timestamp: Date.now(),
          label,
        },
      ];

      if (newPast.length > MAX_HISTORY_ENTRIES) {
        newPast.shift();
      }

      return {
        past: newPast,
        future: [],
      };
    });
  },

  beginTransaction: (label, currentElements) => {
    const state = get();
    if (!state.transaction.inTransaction) {
      set({
        transaction: {
          inTransaction: true,
          transactionLabel: label,
          transactionStartSnapshot: deepClone(currentElements),
        },
      });
    }
  },

  commitTransaction: (currentElements) => {
    const state = get();
    if (!state.transaction.inTransaction) return;

    const startSnapshot = state.transaction.transactionStartSnapshot;

    const changed =
      JSON.stringify(currentElements) !== JSON.stringify(startSnapshot);

    if (changed && startSnapshot) {
      // Record the PRE-transaction state as the undo target.
      set((historyState) => {
        const newPast = [
          ...historyState.past,
          {
            elements: startSnapshot,
            timestamp: Date.now(),
            label: state.transaction.transactionLabel,
          },
        ];

        if (newPast.length > MAX_HISTORY_ENTRIES) {
          newPast.shift();
        }

        return {
          past: newPast,
          future: [],
          transaction: {
            inTransaction: false,
            transactionLabel: "",
            transactionStartSnapshot: null,
          },
        };
      });
    } else {
      // No-op transaction (drag that didn't move, resize without change).
      set({
        transaction: {
          inTransaction: false,
          transactionLabel: "",
          transactionStartSnapshot: null,
        },
      });
    }
  },

  cancelTransaction: () => {
    const state = get();
    if (!state.transaction.inTransaction) return;

    set({
      transaction: {
        inTransaction: false,
        transactionLabel: "",
        transactionStartSnapshot: null,
      },
    });
  },

  /**
   * Restore the most recent snapshot. The CURRENT scene (passed in) is
   * pushed onto `future` so redo can return to it.
   */
  undo: (currentElements) => {
    const state = get();
    if (state.past.length === 0) return null;

    const newPast = [...state.past];
    const snapshot = newPast.pop()!;

    set({
      past: newPast,
      future: [
        ...state.future,
        {
          elements: deepClone(currentElements),
          timestamp: Date.now(),
        },
      ],
    });

    return snapshot.elements;
  },

  redo: (currentElements) => {
    const state = get();
    if (state.future.length === 0) return null;

    const newFuture = [...state.future];
    const snapshot = newFuture.pop()!;

    set((historyState) => ({
      future: newFuture,
      past: [
        ...historyState.past,
        {
          elements: deepClone(currentElements),
          timestamp: Date.now(),
        },
      ],
    }));

    return snapshot.elements;
  },

  clear: () => {
    set({
      past: [],
      future: [],
      transaction: {
        inTransaction: false,
        transactionLabel: "",
        transactionStartSnapshot: null,
      },
    });
  },

  canUndo: () => get().past.length > 0,
  canRedo: () => get().future.length > 0,
}));
