import { registerEnumType } from '@nestjs/graphql';
import {
  AdminScope,
  AnalyticsPeriod,
  ClientType,
  DevicePlatform,
  EventActorType,
  EventRecordType,
  Gender,
  IdentifierType,
  InsightSeverity,
  InsightSource,
  Language,
  MediaKind,
  MediaStatus,
  PlatformAction,
  PlatformPermissionStatus,
  PlatformRoleKey,
  PlatformStage,
  PlatformStatus,
  RefreshTransport,
  StreamStatus,
  ThemePageState,
  ThemeStatus,
  UserRole,
} from '@academyos/enums';

let registered = false;

export function registerSharedEnums(): void {
  if (registered) return;
  registered = true;

  registerEnumType(IdentifierType, { name: 'IdentifierType' });
  registerEnumType(Gender, { name: 'Gender' });
  registerEnumType(Language, { name: 'Language' });
  registerEnumType(UserRole, { name: 'UserRole' });
  registerEnumType(ClientType, { name: 'ClientType' });
  registerEnumType(DevicePlatform, { name: 'DevicePlatform' });
  registerEnumType(RefreshTransport, { name: 'RefreshTransport' });
  registerEnumType(AdminScope, { name: 'AdminScope' });
  registerEnumType(PlatformStatus, { name: 'PlatformStatus' });
  registerEnumType(PlatformRoleKey, { name: 'PlatformRoleKey' });
  registerEnumType(PlatformPermissionStatus, { name: 'PlatformPermissionStatus' });
  registerEnumType(PlatformAction, { name: 'PlatformAction' });
  registerEnumType(MediaKind, { name: 'MediaKind' });
  registerEnumType(MediaStatus, { name: 'MediaStatus' });
  registerEnumType(StreamStatus, { name: 'StreamStatus' });
  registerEnumType(ThemeStatus, { name: 'ThemeStatus' });
  registerEnumType(ThemePageState, { name: 'ThemePageState' });
  registerEnumType(AnalyticsPeriod, { name: 'AnalyticsPeriod' });
  registerEnumType(PlatformStage, { name: 'PlatformStage' });
  registerEnumType(EventRecordType, { name: 'EventRecordType' });
  registerEnumType(EventActorType, { name: 'EventActorType' });
  registerEnumType(InsightSource, { name: 'InsightSource' });
  registerEnumType(InsightSeverity, { name: 'InsightSeverity' });
}
