import { Injectable } from '@nestjs/common';
import { FindAdminUsersService } from '../../../admin-users/services';
import { FindAllAdminUsersDto } from '../dto/find-all-admin-users.dto';

@Injectable()
export class FindAllAdminUsersService {
  constructor(private readonly findAdminUsersService: FindAdminUsersService) {}

  execute(data: FindAllAdminUsersDto) {
    return this.findAdminUsersService.execute(data);
  }
}
