import { Module } from '@nestjs/common';
import { EventsGateway } from './events.gateway';
import { WsJwtGuard } from 'src/auth/guards/ws-jwt.guard';
import { RedisModule } from 'src/redis/redis.module';

@Module({
    imports: [RedisModule],
    providers: [EventsGateway, WsJwtGuard],
})
export class EventsModule {}