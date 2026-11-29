import { supabase } from '../lib/supabase';
import type {
  AssetOperationalStatus,
  AssetRiskLevel,
  IndustrialAsset,
  User,
  UserRole,
} from '../types';
import {
  getBackendSnapshot,
  hydrateAuthenticatedData,
  mapAssetRow,
  mapProfileRow,
} from './backendStore';

export interface UserMutationResult {
  success: boolean;
  user?: User;
  error?: string;
}

export interface AssetMutationResult {
  success: boolean;
  asset?: IndustrialAsset;
  error?: string;
}

export function listMockAssets(): IndustrialAsset[] {
  return [...getBackendSnapshot().assets];
}

export function getMockAssetById(assetId: string): IndustrialAsset | undefined {
  return getBackendSnapshot().assets.find((asset) => asset.id === assetId);
}

export function getMockAssetsByRisk(riskLevel: AssetRiskLevel): IndustrialAsset[] {
  return getBackendSnapshot().assets.filter((asset) => asset.riskLevel === riskLevel);
}

export function listMockUsers(): User[] {
  return [...getBackendSnapshot().users];
}

export function getMockUserById(userId: string): User | undefined {
  return getBackendSnapshot().users.find((user) => user.id === userId);
}

export function listMockUsersByRole(role: UserRole): User[] {
  return getBackendSnapshot().users.filter((user) => user.role === role);
}

export async function toggleUserAccountStatus(
  targetUserId: string,
  nextStatus: 'active' | 'inactive',
  actor: User | null,
): Promise<UserMutationResult> {
  const { data, error } = await supabase.rpc('toggle_user_status', {
    p_target_user_id: targetUserId,
    p_next_status: nextStatus,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  const payload = data as {
    success?: boolean;
    error?: string;
    user?: Parameters<typeof mapProfileRow>[0];
  } | null;

  await hydrateAuthenticatedData(actor?.role);

  if (!payload?.success) {
    return {
      success: false,
      error: payload?.error ?? 'Failed to update user status.',
    };
  }

  return {
    success: true,
    user: payload.user ? mapProfileRow(payload.user) : getMockUserById(targetUserId),
  };
}

export async function updateAssetOperationalStatus(
  assetId: string,
  nextStatus: AssetOperationalStatus,
  actor: User | null,
): Promise<AssetMutationResult> {
  const { data, error } = await supabase.rpc('update_asset_status', {
    p_asset_id: assetId,
    p_next_status: nextStatus,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  const payload = data as {
    success?: boolean;
    error?: string;
    asset?: Parameters<typeof mapAssetRow>[0];
  } | null;

  await hydrateAuthenticatedData(actor?.role);

  if (!payload?.success) {
    return {
      success: false,
      error: payload?.error ?? 'Failed to update asset operational status.',
    };
  }

  return {
    success: true,
    asset: payload.asset ? mapAssetRow(payload.asset) : getMockAssetById(assetId),
  };
}
