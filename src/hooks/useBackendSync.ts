import { useSyncExternalStore } from 'react';
import { getBackendSnapshot, subscribeBackendStore } from '../services';

function getVersionSnapshot(): number {
  return getBackendSnapshot().version;
}

export function useBackendSync(): number {
  return useSyncExternalStore(subscribeBackendStore, getVersionSnapshot);
}
