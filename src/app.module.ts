import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'path';
import { PrismaModule } from './prisma/module.prisma';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ChatModule } from './chat/chat.module';
import { EventsGateway } from './events/events/events.gateway';
import { EventsModule } from './events/events/events.module';
import { RedisModule } from './redis/redis.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
      playground: false,
      graphiql: true,
      subscriptions: {
        'graphql-ws': {
            path: '/graphql',
        },
      },
      context: ({ req }) => ({ req }),
    }),
    EventsModule,
    PrismaModule,
    UsersModule,
    AuthModule,
    ChatModule,
    RedisModule,
  ],
  
})
export class AppModule {}