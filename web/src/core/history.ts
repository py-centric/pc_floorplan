export interface HistoryStack<T> {
  past: readonly T[];
  present: T;
  future: readonly T[];
  maxSize: number;
}

export function createHistory<T>(initial: T, maxSize = 50): HistoryStack<T> {
  return { past: [], present: initial, future: [], maxSize };
}

export function pushHistory<T>(stack: HistoryStack<T>, next: T): HistoryStack<T> {
  const trimmedPast =
    stack.past.length >= stack.maxSize
      ? stack.past.slice(stack.past.length - stack.maxSize + 1)
      : stack.past;
  return {
    past: [...trimmedPast, stack.present],
    present: next,
    future: [],
    maxSize: stack.maxSize,
  };
}

export function canUndo<T>(stack: HistoryStack<T>): boolean {
  return stack.past.length > 0;
}

export function canRedo<T>(stack: HistoryStack<T>): boolean {
  return stack.future.length > 0;
}

export function undoHistory<T>(stack: HistoryStack<T>): HistoryStack<T> {
  if (stack.past.length === 0) {
    return stack;
  }
  const previous = stack.past[stack.past.length - 1] as T;
  return {
    past: stack.past.slice(0, -1),
    present: previous,
    future: [stack.present, ...stack.future],
    maxSize: stack.maxSize,
  };
}

export function redoHistory<T>(stack: HistoryStack<T>): HistoryStack<T> {
  if (stack.future.length === 0) {
    return stack;
  }
  const [next, ...rest] = stack.future;
  return {
    past: [...stack.past, stack.present],
    present: next as T,
    future: rest,
    maxSize: stack.maxSize,
  };
}
