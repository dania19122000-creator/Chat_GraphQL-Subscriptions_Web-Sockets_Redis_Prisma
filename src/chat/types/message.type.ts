import { Field, Int, ObjectType } from '@nestjs/graphql';
import { IsIn, IsInt, IsNotEmpty, IsString } from 'class-validator';

@ObjectType()
export class Message {
    @Field(() => Int)
    id!: number;

    @Field(() => String)
    content!: string;

    @Field(() => Int)
    userId!: number;

    @Field(() => Int)
    roomId!: number;

    @Field(() => Date)
    createdAt!: Date;
}