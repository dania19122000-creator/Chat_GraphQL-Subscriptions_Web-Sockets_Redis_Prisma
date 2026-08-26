import { Field, Int, ObjectType } from "@nestjs/graphql";



@ObjectType()
export class ChatParticipant {
    @Field(() => Int)
    id!: number;

    @Field(() => Int)
    userId!: number;

    @Field(() => Int)
    roomId!: number;

    @Field(() => Date)
    joinedAt!: Date;
}