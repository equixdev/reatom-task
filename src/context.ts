import { Context, ReadableAtom, WritableAtom, Subscriber, Updater } from './types';
import { Atom } from './atom';

class ContextImpl implements Context {
  private cache = new Map<ReadableAtom<any>, any>();
  private subscribers = new Map<ReadableAtom<any>, Set<Subscriber<any>>>();
  private scheduled = new Set<() => void>();
  private isFlushing = false;

  get<T>(atom: ReadableAtom<T>): T {
    if (this.cache.has(atom)) {
      return this.cache.get(atom);
    }
    
    if (atom instanceof Atom) {
      const value = atom.getInitialValue();
      this.cache.set(atom, value);
      return value;
    }
    
    const value = atom.readonly(this);
    this.cache.set(atom, value);
    return value;
  }

  set<T>(atom: WritableAtom<T>, value: Updater<T>): void {
    let current: T;
    if (this.cache.has(atom)) {
      current = this.cache.get(atom);
    } else if (atom instanceof Atom) {
      current = atom.getInitialValue();
    } else {
      current = atom.readonly(this);
    }
    
    const next = typeof value === 'function' 
      ? (value as (prev: T) => T)(current)
      : value;
    
    if (Object.is(current, next)) {
      return;
    }

    this.cache.set(atom, next);
    this.notify(atom, next);
  }

  subscribe<T>(atom: ReadableAtom<T>, subscriber: Subscriber<T>): () => void {
    if (!this.subscribers.has(atom)) {
      this.subscribers.set(atom, new Set());
    }
    this.subscribers.get(atom)!.add(subscriber);

    const current = this.get(atom);
    subscriber(current);

    return () => {
      const subs = this.subscribers.get(atom);
      if (subs) {
        subs.delete(subscriber);
        if (subs.size === 0) {
          this.subscribers.delete(atom);
        }
      }
    };
  }

  schedule(callback: () => void): void {
    this.scheduled.add(callback);
    if (!this.isFlushing) {
      Promise.resolve().then(() => this.flush());
    }
  }

  private notify<T>(atom: ReadableAtom<T>, value: T): void {
    const subs = this.subscribers.get(atom);
    if (subs) {
      subs.forEach(sub => {
        try {
          sub(value);
        } catch (error) {
          console.error('Error in subscriber:', error);
        }
      });
    }
  }

  private flush(): void {
    if (this.isFlushing) return;
    this.isFlushing = true;

    while (this.scheduled.size > 0) {
      const callbacks = Array.from(this.scheduled);
      this.scheduled.clear();
      callbacks.forEach(cb => {
        try {
          cb();
        } catch (error) {
          console.error('Error in scheduled callback:', error);
        }
      });
    }

    this.isFlushing = false;
  }
}

export function createContext(): Context {
  return new ContextImpl();
}

