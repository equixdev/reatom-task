export type Updater<T> = T | ((prev: T) => T);

export type Subscriber<T> = (value: T) => void;

export type Unsubscribe = () => void;

export interface ReadableAtom<T> {
  readonly id: string;
  readonly(ctx: Context): T;
  subscribe(ctx: Context, subscriber: Subscriber<T>): Unsubscribe;
}

export interface WritableAtom<T> extends ReadableAtom<T> {
  set(ctx: Context, value: Updater<T>): void;
}

export interface Context {
  get<T>(atom: ReadableAtom<T>): T;
  set<T>(atom: WritableAtom<T>, value: Updater<T>): void;
  subscribe<T>(atom: ReadableAtom<T>, subscriber: Subscriber<T>): Unsubscribe;
  schedule(callback: () => void): void;
}

export type Action<T = void> = (ctx: Context, payload: T) => void;

