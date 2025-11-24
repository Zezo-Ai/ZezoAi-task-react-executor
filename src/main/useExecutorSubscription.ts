import * as React from 'react';
import type { Executor, ExecutorState } from './types.js';

/**
 * Re-renders the component when an executor's state is changed.
 *
 * The executor is activated after mount and deactivated before unmount.
 *
 * @param executor The executor to subscribe to.
 */
export function useExecutorSubscription<Value>(executor: Executor<Value>): Executor<Value> {
  React.useDebugValue(executor, getExecutorStateSnapshot);

  if (typeof React.useSyncExternalStore === 'function') {
    const getExecutorStateHashCode = () => (getExecutorHashCode(executor) << 16) + executor.version;

    React.useSyncExternalStore(executor.subscribe, getExecutorStateHashCode, getExecutorStateHashCode);

    React.useEffect(executor.activate, [executor]);

    return executor;
  }

  const [, setVersion] = React.useState(executor.version);

  React.useDebugValue(executor, getExecutorStateSnapshot);

  React.useEffect(() => {
    const deactivate = executor.activate();

    const unsubscribe = executor.subscribe(() => setVersion(executor.version));

    setVersion(executor.version);

    return () => {
      unsubscribe();
      deactivate();
    };
  }, [executor]);

  return executor;
}

const executorHashCodeCache = new WeakMap<Executor, number>();

let executorCount = 0;

function getExecutorHashCode(executor: Executor): number {
  return executorHashCodeCache.get(executor) || (executorHashCodeCache.set(executor, ++executorCount), executorCount);
}

function getExecutorStateSnapshot(executor: Executor): ExecutorState {
  return executor.getStateSnapshot();
}
