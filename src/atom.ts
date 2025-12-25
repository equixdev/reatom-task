import { ReadableAtom, WritableAtom, Context, Updater, Subscriber, Unsubscribe } from './types';

let atomIdCounter = 0;

function generateAtomId(): string {
  return `atom_${++atomIdCounter}`;
}

export class Atom<T> implements WritableAtom<T> {
  readonly id: string;
  private initialValue: T;

  constructor(initialValue: T, id?: string) {
    this.id = id ?? generateAtomId();
    this.initialValue = initialValue;
  }

  readonly(ctx: Context): T {
    return ctx.get(this);
  }

  set(ctx: Context, value: Updater<T>): void {
    ctx.set(this, value);
  }

  subscribe(ctx: Context, subscriber: Subscriber<T>): Unsubscribe {
    return ctx.subscribe(this, subscriber);
  }

  getInitialValue(): T {
    return this.initialValue;
  }
}

export function atom<T>(initialValue: T, id?: string): Atom<T> {
  return new Atom(initialValue, id);
}

export class ComputedAtom<T> implements ReadableAtom<T> {
  readonly id: string;
  private computeFn: (ctx: Context) => T;
  private dependencies: ReadableAtom<any>[] = [];

  constructor(computeFn: (ctx: Context) => T, id?: string) {
    this.id = id ?? generateAtomId();
    this.computeFn = computeFn;
  }

  readonly(ctx: Context): T {
    return this.computeFn(ctx);
  }

  subscribe(ctx: Context, subscriber: Subscriber<T>): Unsubscribe {
    const unsubscribers: Unsubscribe[] = [];
    
    const recompute = () => {
      const newValue = this.readonly(ctx);
      subscriber(newValue);
    };

    const trackDeps = () => {
      const deps = new Set<ReadableAtom<any>>();
      const proxyCtx = this.createTrackingContext(ctx, deps);
      this.computeFn(proxyCtx);
      this.dependencies = Array.from(deps);
    };

    trackDeps();

    this.dependencies.forEach(dep => {
      const unsub = dep.subscribe(ctx, () => {
        recompute();
      });
      unsubscribers.push(unsub);
    });

    recompute();

    return () => {
      unsubscribers.forEach(unsub => unsub());
    };
  }

  private createTrackingContext(
    baseCtx: Context,
    deps: Set<ReadableAtom<any>>
  ): Context {
    return {
      get: <U>(atom: ReadableAtom<U>) => {
        deps.add(atom);
        return baseCtx.get(atom);
      },
      set: baseCtx.set.bind(baseCtx),
      subscribe: baseCtx.subscribe.bind(baseCtx),
      schedule: baseCtx.schedule.bind(baseCtx),
    };
  }
}

export function computed<T>(
  computeFn: (ctx: Context) => T,
  id?: string
): ComputedAtom<T> {
  return new ComputedAtom(computeFn, id);
}

