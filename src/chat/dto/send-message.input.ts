import { InputType, Field } from '@nestjs/graphql';
import { IsInt, IsNotEmpty, IsString } from 'class-validator';

@InputType()
export class SendMessageInput {
    @Field(() => String)
    @IsNotEmpty()
    @IsString()
    content!: string;

    @Field(() => Number)
    @IsNotEmpty()
    @IsInt()
    roomId!: number;
}