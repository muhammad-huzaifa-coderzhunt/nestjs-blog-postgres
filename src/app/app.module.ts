import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from '../auth/auth.module';
import { User } from 'src/users/user.entity';
import { PasswordOtp } from 'src/auth/entities/password-otp.entity';
import { BlogModule } from '../blogs/blog.module';
import { Blog } from 'src/blogs/entity/blog.entity';

@Module({
  imports: [
    ConfigModule.forRoot(),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT ?? '5432'),
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      entities: [User, PasswordOtp, Blog],
      synchronize: true,
    }),
    AuthModule,
    BlogModule,
  ],
})
export class AppModule {}
