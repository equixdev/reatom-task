import { Context, Action } from './types';

let actionIdCounter = 0;

function generateActionId(): string {
  return `action_${++actionIdCounter}`;
}

export class ActionImpl<T = void> {
  readonly id: string;
  private handler: Action<T>;

  constructor(handler: Action<T>, id?: string) {
    this.id = id ?? generateActionId();
    this.handler = handler;
  }

  call(ctx: Context, payload: T): void {
    ctx.schedule(() => {
      this.handler(ctx, payload);
    });
  }
}

export function action<T = void>(
  handler: Action<T>,
  id?: string
): ActionImpl<T> {
  return new ActionImpl(handler, id);
}

