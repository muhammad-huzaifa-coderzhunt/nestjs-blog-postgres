import {
  BadRequestException,
  NotFoundException,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Admin, Repository } from 'typeorm';
import { User } from 'src/users/user.entity';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { SignupDto } from './dto/signup.dto';
import { LoginDto } from './dto/login.dto';
import { ResetRequestDTO } from './dto/reset-request-password';
import { v4 as uuid } from 'uuid';
import * as nodemailer from 'nodemailer';
import { PasswordOtp } from './entities/password-otp.entity';
import { ResetPasswordDTO } from './dto/reset-password.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,

    @InjectRepository(PasswordOtp)
    private passwordOtpRepository: Repository<PasswordOtp>,

    private jwtService: JwtService,
  ) {}

  async signup(signupDto: SignupDto) {
    const { name, email, password } = signupDto;
    const exisitingUser = await this.usersRepository.findOne({
      where: { email },
    });
    if (exisitingUser) {
      throw new BadRequestException('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = this.usersRepository.create({
      name,
      email,
      password: hashedPassword,
    });
    await this.usersRepository.save(user);
    return { message: 'User created successfully' };
  }

  async login(loginUserDto: LoginDto) {
    const { email, password } = loginUserDto;
    const exisitingUser = await this.usersRepository.findOne({
      where: { email },
    });
    if (!exisitingUser) {
      throw new NotFoundException('User not found');
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      exisitingUser.password,
    );
    if (!isPasswordValid) {
      throw new BadRequestException('Invalid password');
    }

    const token = this.jwtService.sign({
      id: exisitingUser.id,
      email: exisitingUser.email,
      roles: exisitingUser.role,
    });
    return { token, email: exisitingUser.email, name: exisitingUser.name };
  }

  async resetRequest(resetRequestDTO: ResetRequestDTO) {
    const { email } = resetRequestDTO;

    const user = await this.usersRepository.findOne({ where: { email } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    const otp = uuid().slice(0, 6);
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 15);

    const passwordOtp = this.passwordOtpRepository.create({
      email,
      otp,
      expiresAt,
    });
    await this.passwordOtpRepository.save(passwordOtp);

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      host: 'smtp.gmail.com',
      port: 587,
      secure: true,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
    });
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Password Reset OTP',
      text: `Your OTP for password reset is: ${otp}`,
    });

    return { message: 'OTP sent to your email' };
  }

  async resetPassword(resetPasswordDTO: ResetPasswordDTO) {
    const { otp, newPassword, confirmPassword } = resetPasswordDTO;

    const passwordOtp = await this.passwordOtpRepository.findOne({
      where: { otp },
    });
    if (!passwordOtp) {
      throw new NotFoundException('Invalid OTP');
    }

    if (passwordOtp.expiresAt < new Date()) {
      throw new BadRequestException('OTP has expired');
    }

    if (newPassword !== confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }

    const user = await this.usersRepository.findOne({
      where: { email: passwordOtp.email },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await this.usersRepository.save(user);

    await this.passwordOtpRepository.delete(passwordOtp.id);

    return { message: 'Password reset successfully' };
  }
}
