import { Resolver, Subscription } from '@nestjs/graphql';
import { ChatService } from './chat.service';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { Query } from '@nestjs/graphql';
import { ChatRoom } from './types/chat-room.type';
import { Context } from '@nestjs/graphql';
import { Message } from './types/message.type';
import { Args } from '@nestjs/graphql';
import { CreateRoomInput } from './dto/create-room.input';
import { Mutation } from '@nestjs/graphql';
import { SendMessageInput } from './dto/send-message.input';
import { PubSub } from 'graphql-subscriptions';
import { Inject } from '@nestjs/common';
import { GqlAuthGuard } from 'src/auth/guards/gql-auth.guard';
import { Int } from '@nestjs/graphql';
import { ChatParticipant } from './types/participant.type';
import { AddUserToRoomInput } from './dto/add-user-to-room.input';

@Resolver() // аналог контроллера в REST API, отвечает за обработку запросов и возврат данных.В данном случае, он обрабатывает запросы на получение списка комнат и сообщений в комнате.
export class ChatResolver {
    constructor(
        private chatService: ChatService,
        @Inject('PUB_SUB') private pubSub: PubSub,
    ) {}

    @Query(() => [ChatRoom])// аналог гет-запроса в REST API, возвращает массив комнат, в которых участвует пользователь
    @UseGuards(GqlAuthGuard)
    async rooms(@Context() context: any) {
        const userId = context.req.user.id;
        return this.chatService.getRooms(userId);
    }

    @Query(() => [Message]) //аналог гет-запроса в REST API,возвращает массив сообщений для указанной комнаты
    @UseGuards(GqlAuthGuard)
    async messages(
        @Context() context: any,
        @Args('roomId') roomId: number) {
        const userId = context.req.user.id;
        return this.chatService.getMessages(roomId, userId);
    }

    @Mutation(() => ChatRoom) //аналог пост-запроса в REST API,создает новую комнату с указанным именем и возвращает созданную комнату
    @UseGuards(GqlAuthGuard)
    async createRoom(
        @Context() context: any,
        @Args('input') input: CreateRoomInput // аналог тела запроса в REST API, содержит данные для создания новой комнаты, в данном случае только имя комнаты
    ) {
        const userId = context.req.user.id;
        return this.chatService.createRoom(input, userId);

        
    }


    @Mutation(() => Message) //аналог пост-запроса в REST API,создает новое сообщение в указанной комнате и возвращает созданное сообщение
    @UseGuards(GqlAuthGuard)
    async sendMessage(
        @Args('input') input: SendMessageInput,
        @Context() context: any
    ) {
        const userId = context.req.user.id;
        return this.chatService.sendMessage(input, userId);
    }


    @Mutation(() => ChatParticipant)
    @UseGuards(GqlAuthGuard)
    async addUserToRoom(
        @Args('input') input: AddUserToRoomInput,
    ) {
        return this.chatService.addUserToRoom(input.roomId, input.userId);
    }

    @Subscription(() => Message, {
        filter: (payload, variables) => {
            return payload.messageAdded.roomId === variables.roomId;
        },
        resolve: (value) => value.messageAdded,
    })
    messageAdded(
    @Args('roomId', { type: () => Int }) roomId: number,
    ) {
        return this.pubSub.asyncIterableIterator('messageAdded');
    }


    @Subscription(() => ChatRoom, {
            filter: (payload, variables) => {
                return payload.roomCreated.creatorId === variables.userId;
            },
            resolve: (value) => value.roomCreated,
        })
        roomCreated(
            @Args('userId', { type: () => Int }) userId: number,
        ) {
            return this.pubSub.asyncIterableIterator('roomCreated');
        }

    @Subscription(() => ChatParticipant, {
        filter: (payload, variables) => {
            return payload.userAdded.roomId === variables.roomId;
        },
        resolve: (value) => value.userAdded,
    })
    userAdded(@Args('roomId', { type: () => Int }) roomId: number){
        return this.pubSub.asyncIterableIterator('userAdded');
    }
    
    
}
