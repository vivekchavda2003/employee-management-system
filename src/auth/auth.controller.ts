import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @ApiOperation({ summary: 'Login for Admin (SUPER_ADMIN/ADMIN) or Employee' })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto.email, dto.password, dto.type);
  }
}