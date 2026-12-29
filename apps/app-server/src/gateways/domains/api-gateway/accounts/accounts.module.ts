import { ApiStudentRecordModule } from './student-record/student-record.module';
import { Module } from '@nestjs/common';
import { ApiAccountAuthModule } from './account-auth/account-auth.module';
import { ApiStudentsModule } from './students/students.module';
import { ApiStudentCardsModule } from './student-cards/student-cards.module';
import { ApiStudentProfileModule } from './student-profile/student-profile.module';

@Module({ imports: [ApiAccountAuthModule, ApiStudentsModule, ApiStudentProfileModule, ApiStudentRecordModule, ApiStudentCardsModule] })
export class ApiAccountsDomainModule {}
