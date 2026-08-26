import { Field, ObjectType } from "@nestjs/graphql";
import { Int } from "@nestjs/graphql";
import { Message } from "./message.type";
import { ChatParticipant } from "./participant.type";



@ObjectType()
export class ChatRoom {
    @Field(() => Int)
    id!: number;

    @Field(() => String)
    name!: string;

    @Field(() => Int)
    creatorId!: number;

    @Field(() => Date)
    createdAt!: Date;

    @Field(() => [Message])
    messages?: Message[];

    @Field(() => [ChatParticipant], { nullable: true }) 
  participants?: ChatParticipant[];
}
// отвечает за то что будет возвращаться в запросе на получение комнаты, содержит id комнаты, имя комнаты, id создателя комнаты и дату создания комнаты. отвечает непосредственно самому серверу, что бы он понимал что нужно возвращать в запросе на получение комнаты.