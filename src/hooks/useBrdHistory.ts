import { useCallback, useState } from 'react';
import { BrdDocument } from '../types/brd';
import { cloneBrd, todayIsoDate } from '../utils/id';

const MAX_HISTORY = 40;

interface HistoryState {
  past: BrdDocument[];
  present: BrdDocument;
  future: BrdDocument[];
}

export function useBrdHistory(initialDoc: BrdDocument) {
  const [state, setState] = useState<HistoryState>({
    past: [],
    present: initialDoc,
    future: []
  });

  const applyChange = useCallback(
    (updater: BrdDocument | ((prev: BrdDocument) => BrdDocument)) => {
      setState((curr) => {
        const nextDraft =
          typeof updater === 'function' ? updater(cloneBrd(curr.present)) : cloneBrd(updater);
        const stamped: BrdDocument = {
          ...nextDraft,
          updatedAt: new Date().toISOString(),
          metadata: {
            ...nextDraft.metadata,
            lastUpdated: todayIsoDate()
          }
        };
        if (JSON.stringify(stamped) === JSON.stringify(curr.present)) {
          return curr;
        }
        const nextPast = [...curr.past, curr.present].slice(-MAX_HISTORY);
        return {
          past: nextPast,
          present: stamped,
          future: []
        };
      });
    },
    []
  );

  const resetHistory = useCallback((doc: BrdDocument) => {
    setState({
      past: [],
      present: doc,
      future: []
    });
  }, []);

  const undo = useCallback(() => {
    setState((curr) => {
      if (curr.past.length === 0) return curr;
      const previous = curr.past[curr.past.length - 1];
      return {
        past: curr.past.slice(0, -1),
        present: previous,
        future: [curr.present, ...curr.future].slice(0, MAX_HISTORY)
      };
    });
  }, []);

  const redo = useCallback(() => {
    setState((curr) => {
      if (curr.future.length === 0) return curr;
      const next = curr.future[0];
      return {
        past: [...curr.past, curr.present].slice(-MAX_HISTORY),
        present: next,
        future: curr.future.slice(1)
      };
    });
  }, []);

  return {
    doc: state.present,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    applyChange,
    resetHistory,
    undo,
    redo
  };
}
