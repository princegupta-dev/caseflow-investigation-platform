# React — rendering, state identity and update queues

**Status:** Learning. Several independent answers, one corrected misconception; no confirmed React lab execution. All snippets are reconstructed illustrations rather than verbatim original source.

## Render vs commit
A component function produces a description of UI for the current props/state snapshot. React schedules render work when state/props/context change, compares the resulting tree and commits required host changes. Changing a normal local variable does not notify the scheduler; local variables are also recreated when the component executes again. State is stored by React outside the local invocation. A setter schedules work; it does not mutate the value captured by that invocation. Rendering is not the same as updating every DOM element.

Prince explained that normal variables are only changed in JavaScript and useState triggers rerender. Useful intuition; clarify that the scheduler is the difference, not direct DOM mutation. Prince believed local state survives because virtual DOM compares previous/current DOM and replaces state. Correction: state belongs to a component identity (type + position + key), not DOM diff. Changing type/key or unmounting can reset state; normal re-render of the same identity retains it.

## Why value vs function?
Think of an order queue. A direct value is a replacement order computed immediately with the current render snapshot. A functional updater is a recipe executed against the pending state when React processes the queue. Function parameter need not be called c; it is supplied by React. Keep updater pure (development checks may invoke it twice).

```tsx
const [count, setCount] = useState(0);
// inside one click, count is snapshot 0
setCount(count + 1); // replaces pending with 1
setCount(count + 1); // replaces pending with 1 again
setCount(c => c + 1); // computes from pending 1 => 2
```
Prince predicted 2 correctly. React batches many updates in an event; React 18 also batches many async updates. Separate intentional user events are separate processing boundaries. Do not assume one render per setter; development Strict Mode may invoke rendering/updaters extra times.

```tsx
setCount(5);
setCount(c => c * 2);
setCount(3);
setCount(c => c + 4);
```
Queue: replacement 5 → recipe 10 → replacement 3 → recipe 7. Prince correctly said 7 and asked deeper explanation. For another queue (increment updater, replace 10, increment updater), he gave 2; correct final 11.

## Minimal self-test (not confirmed performed)
```tsx
function Counter() {
  const [count, setCount] = React.useState(0);
  return <button onClick={() => {
    setCount(count + 1);
    setCount(count + 1);
    setCount(c => c + 1);
    console.log("snapshot", count);
  }}>{count}</button>;
}
```
Prediction: button increments by 2 per click; log prints pre-click snapshot. Reset via different key to demonstrate identity; compare a normal local variable and useRef (persists without scheduling rerender). Insert console logs in render and effect and distinguish render from commit.

## CaseFlow use
Selection/filter UI is local state, API data belongs in a server-state cache, derived filtered values need not be duplicated in state. Use stable case IDs as list keys rather than indexes; changing keys deliberately can reset a form. Never mutate state arrays/objects in place and expect React to observe the change.

## Teach-back
Explain ordinary JS vs ref vs state, why snapshot is stale in a callback, mixed replacement/updater queue, component identity and keys. Predict a fresh example before running. No mastery until independent transfer.
