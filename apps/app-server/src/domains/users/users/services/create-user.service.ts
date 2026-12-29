import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from '../schemas/user.schema';
import { CreateUserDto } from '../dto/create-user.dto';

@Injectable()
export class CreateUserService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async execute(data: CreateUserDto): Promise<UserDocument> {
    if (!data.phone && !data.email) {
      throw new BadRequestException('يجب توفير رقم هاتف أو بريد إلكتروني');
    }

    return this.userModel.create({
      fullname: data.fullname,
      password: data.password,
      gender: data.gender,
      dateOfBirth: data.dateOfBirth,
      phone: data.phone ?? null,
      country: data.country ? new Types.ObjectId(data.country) : null,
      email: data.email ?? null,
      phoneVerified: data.phoneVerified ?? false,
      emailVerified: data.emailVerified ?? false,
      fcmToken: data.fcmToken ?? null,
      utm: data.utm ?? null,
      register_source: data.register_source ?? null,
    });
  }
}
