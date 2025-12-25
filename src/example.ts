import { atom, computed, action, createContext } from './index';

const ctx = createContext();

const count = atom(0, 'count');
const doubleCount = computed(
  (ctx) => ctx.get(count) * 2,
  'doubleCount'
);

const increment = action((ctx, by: number = 1) => {
  count.set(ctx, (prev) => prev + by);
}, 'increment');

const decrement = action((ctx, by: number = 1) => {
  count.set(ctx, (prev) => prev - by);
}, 'decrement');

console.log('Initial state:');
console.log('count:', ctx.get(count));
console.log('doubleCount:', ctx.get(doubleCount));

const unsubscribeCount = count.subscribe(ctx, (value) => {
  console.log('count changed to:', value);
});

const unsubscribeDouble = doubleCount.subscribe(ctx, (value) => {
  console.log('doubleCount changed to:', value);
});

console.log('\n--- Actions ---');
increment.call(ctx, 5);
decrement.call(ctx, 2);
increment.call(ctx, 1);

setTimeout(() => {
  console.log('\nFinal state:');
  console.log('count:', ctx.get(count));
  console.log('doubleCount:', ctx.get(doubleCount));
  
  unsubscribeCount();
  unsubscribeDouble();
}, 100);

