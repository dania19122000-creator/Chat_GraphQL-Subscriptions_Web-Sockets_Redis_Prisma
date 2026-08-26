import { WebSocketGateway, WebSocketServer, OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage, ConnectedSocket, MessageBody, WsException } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Inject } from '@nestjs/common';
import Redis from 'ioredis';
import * as jwt from 'jsonwebtoken';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: 'events',
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly ONLINE_USERS_KEY = 'online_users';
  private readonly USER_SOCKET_KEY = (userId: number) => `user:${userId}:socket`;
  private readonly SOCKET_USER_KEY = (socketId: string) => `socket:${socketId}:user`;

  constructor(@Inject('REDIS_CLIENT') private redis: Redis) {}

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth?.token;
      if (!token) {
        console.warn('Connection rejected: no token');
        client.disconnect();
        return;
      }

      let payload;
      try {
        payload = jwt.verify(token, process.env.JWT_SECRET || 'secret');
      } catch (error) {
        console.warn('Connection rejected: invalid token');
        client.disconnect();
        return;
      }

      const userId = payload.sub || payload.id;
      if (!userId) {
        console.warn('Connection rejected: no user ID in token');
        client.disconnect();
        return;
      }

      client.data.user = payload;

      const existingSocketId = await this.redis.get(this.USER_SOCKET_KEY(userId));
      if (existingSocketId) {
        const oldSocket = this.server.sockets.sockets.get(existingSocketId);
        if (oldSocket) {
          console.log(`User ${userId} reconnecting, disconnecting old socket`);
          oldSocket.disconnect(true);
        }
        await this.redis.del(this.USER_SOCKET_KEY(userId));
        await this.redis.del(this.SOCKET_USER_KEY(existingSocketId));
      }

      const pipeline = this.redis.pipeline();
      pipeline.setex(this.USER_SOCKET_KEY(userId), 300, client.id);
      pipeline.setex(this.SOCKET_USER_KEY(client.id), 300, userId.toString());
      pipeline.sadd(this.ONLINE_USERS_KEY, userId.toString());
      await pipeline.exec();

      client.join(`user:${userId}`);

      this.server.emit('userOnline', {
        userId,
        online: true,
        timestamp: new Date().toISOString(),
      });

      console.log(`User ${userId} connected (socket: ${client.id})`);
    } catch (error) {
      console.error('Error in handleConnection:', error);
      client.emit('error', { message: 'Failed to establish connection' });
      client.disconnect();
    }
  }

  async handleDisconnect(client: Socket) {
    try {
      const userId = await this.redis.get(this.SOCKET_USER_KEY(client.id));
      if (userId) {
        const pipeline = this.redis.pipeline();
        pipeline.srem(this.ONLINE_USERS_KEY, userId);
        pipeline.del(this.USER_SOCKET_KEY(parseInt(userId, 10)));
        pipeline.del(this.SOCKET_USER_KEY(client.id));
        await pipeline.exec();

        this.server.emit('userOnline', {
          userId: parseInt(userId, 10),
          online: false,
          timestamp: new Date().toISOString(),
        });

        console.log(`User ${userId} disconnected (socket: ${client.id})`);
      }
    } catch (error) {
      console.error('Error in handleDisconnect:', error);
    }
  }

  @SubscribeMessage('getOnlineUsers')
  async handleGetOnlineUsers(@ConnectedSocket() client: Socket) {
    try {
      const users = await this.redis.smembers(this.ONLINE_USERS_KEY);
      const userIds = users.map(Number);
      client.emit('getOnlineUsers', {
        users: userIds,
        count: userIds.length,
      });
    } catch (error) {
      throw new WsException('Failed to get online users');
    }
  }

  @SubscribeMessage('isUserOnline')
  async handleIsUserOnline(@MessageBody() data: { userId: number }) {
    try {
      const isOnline = await this.redis.sismember(this.ONLINE_USERS_KEY, data.userId.toString());
      return {
        userId: data.userId,
        isOnline: isOnline === 1,
      };
    } catch (error) {
      throw new WsException('Failed to check user status');
    }
  }

  @SubscribeMessage('ping')
  async handlePing(@ConnectedSocket() client: Socket): Promise<{ pong: true }> {
    try {
      const userId = await this.redis.get(this.SOCKET_USER_KEY(client.id));
      if (userId) {
        const pipeline = this.redis.pipeline();
        pipeline.expire(this.USER_SOCKET_KEY(parseInt(userId, 10)), 300);
        pipeline.expire(this.SOCKET_USER_KEY(client.id), 300);
        await pipeline.exec();
      }
      return { pong: true };
    } catch (error) {
      return { pong: true };
    }
  }

  async getOnlineUsersCount(): Promise<number> {
    return this.redis.scard(this.ONLINE_USERS_KEY);
  }

  async emitUserStatus(userId: number, isOnline: boolean): Promise<void> {
    this.server.emit('userOnline', {
      userId,
      online: isOnline,
      timestamp: new Date().toISOString(),
    });
  }
}