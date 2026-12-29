export enum AtlasBanKind {
  USER = 'user',
  PLATFORM = 'platform',
}

export enum AtlasRunErrorCode {
  BUSY = 'ATLAS_RUN_BUSY',
  OVERLOADED = 'ATLAS_RUN_OVERLOADED',
  SHUTTING_DOWN = 'ATLAS_SHUTTING_DOWN',
  TIMEOUT = 'ATLAS_RUN_TIMEOUT',
  LOST = 'ATLAS_RUN_LOST',
  NOT_FOUND = 'ATLAS_RUN_NOT_FOUND',
}

export enum AssistantMessageStatus {
  COMPLETE = 'complete',
  STOPPED = 'stopped',
  FAILED = 'failed',
}
