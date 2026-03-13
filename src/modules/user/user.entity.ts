import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

export enum UserRole {
  ADMIN = 'ADMIN',
  USER = 'USER',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('text')
  email!: string;

  @Column('text')
  password!: string;

  @Column('enum', { enum: UserRole })
  role!: UserRole;

  @Column('int')
  balance!: number;
}
