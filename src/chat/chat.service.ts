import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { ForbiddenException } from '@nestjs/common';
import { CreateRoomInput } from './dto/create-room.input';
import { SendMessageInput } from './dto/send-message.input';
import { PubSub } from 'graphql-subscriptions';
import { Inject } from '@nestjs/common';

@Injectable()
export class ChatService {
    constructor(
        private prisma: PrismaService,
        @Inject('PUB_SUB') private pubSub: PubSub,) {}

    async getRooms(userId: number) {
        return this.prisma.chatRoom.findMany({
            where: {
                participants: {
                    some: { userId },
                },
            },
            include: {
                messages: true,
            },
        });
    }

    async getMessages(roomId: number, userId: number) {
        const room = await this.prisma.chatRoom.findFirst({
            where: {
                id: roomId,
                participants: {
                    some: { userId },
                },
            },

        });
        if (!room) {
            throw new ForbiddenException('You are not a participant of this room');
        }
        return this.prisma.message.findMany({
            where: { roomId },
            orderBy: { createdAt: 'asc' },
        });
    }


    async createRoom(input: CreateRoomInput, userId: number) {
        // Implementation for creating a new chat room
        const room = await this.prisma.chatRoom.create({
            data: {
                name: input.name,
                creatorId: userId,
                participants: {
                    create: { userId },
                },
            },
            include: {
                messages: true,
            },
        });
        await this.pubSub.publish('roomCreated', { roomCreated: room });
        return room;
    }

    async sendMessage(input: SendMessageInput, userId: number) {
        const participant = await this.prisma.chatParticipant.findFirst({
            where: {
                roomId: input.roomId,
                userId,
            },
        });

        if(!participant) {
            throw new ForbiddenException('You are not participant of this room');
        }
        const message = await this.prisma.message.create({
            data: {
                content: input.content,
                userId,
                roomId: input.roomId,
            },
        });
        await this.pubSub.publish('messageAdded', { messageAdded: message, });
        return message;
    }


    async addUserToRoom(userId: number, roomId: number) {
        const room = await this.prisma.chatRoom.findUnique({
            where: { id: roomId },
        });
        if(!room) {
            throw new NotFoundException('Room is not found');
        }

        const existing = await this.prisma.chatParticipant.findFirst({
            where: { roomId, userId },

        });

        if(existing) {
            throw new ConflictException('User already in room');
        }

        const added = await this.prisma.chatParticipant.create({
            data: {
                roomId,
                userId,

            },
        });
        await this.pubSub.publish('userAdded', { userAdded: added });
        return added
    }
}

