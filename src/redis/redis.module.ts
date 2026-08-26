import { Global, Module } from "@nestjs/common";
import Redis from 'ioredis';
import { ConfigService } from '@nestjs/config';
import { ConfigModule } from "@nestjs/config";



@Global()
@Module({
    imports: [ConfigModule],
    providers: [
        {
            provide: 'REDIS_CLIENT',
            inject: [ConfigService],
            useFactory: (configService: ConfigService) => {
                return new Redis({
                    host: configService.get<string>('REDIS_HOST', 'localhost'),
                    port: configService.get<number>('REDIS_PORT', 6379),
                });
            },
        },
    ],
    exports: ['REDIS_CLIENT'],
})
export class RedisModule {}