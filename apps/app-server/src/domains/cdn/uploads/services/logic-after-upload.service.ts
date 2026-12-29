import { Injectable, Logger } from '@nestjs/common';
import { userAvatarDirectory } from 'src/shared/constants';
import { UpdateUserAvatarService } from 'src/domains/users/users/services';
import { UserDocument } from 'src/domains/users/users/schemas/user.schema';
import { DeleteStoredFilesService } from '../../storage/services';
import type { UploadScope } from '../../storage/policies/upload-policies';
import { CdnVisibility, UploadPurpose } from '@academyos/enums';

export interface UploadedFile {
  purpose: UploadPurpose;
  scope: UploadScope;
  key: string;
  fileName: string;
}

export type AfterUploadResult = {
  purpose: UploadPurpose.USER_AVATAR;
  user: UserDocument;
} | null;

@Injectable()
export class LogicAfterUploadService {
  private readonly logger = new Logger(LogicAfterUploadService.name);

  constructor(
    private readonly updateUserAvatarService: UpdateUserAvatarService,
    private readonly deleteStoredFilesService: DeleteStoredFilesService,
  ) {}

  async execute(file: UploadedFile): Promise<AfterUploadResult> {
    switch (file.purpose) {
      case UploadPurpose.USER_AVATAR:
        return this.updateUserAvatar(file);
      default:
        return null;
    }
  }

  private async updateUserAvatar(
    file: UploadedFile,
  ): Promise<AfterUploadResult> {
    const userId = file.scope.owner as string;
    const { user, previous } = await this.updateUserAvatarService.execute(
      userId,
      file.fileName,
    );

    if (previous) {
      const oldKey = `${CdnVisibility.PUBLIC}/${userAvatarDirectory(userId)}/${previous}`;
      void this.deleteStoredFilesService
        .execute([oldKey])
        .catch((error: Error) => {
          this.logger.warn(`تعذّر مسح صورة قديمة ${oldKey}: ${error?.message}`);
        });
    }

    return { purpose: UploadPurpose.USER_AVATAR, user };
  }
}
