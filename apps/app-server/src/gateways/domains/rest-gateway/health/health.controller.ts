import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class RestHealthController {
  @Get()
  check() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }
}
