import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Auction } from '../auction/auction.entity';
import { Bid } from '../bid/bid.entity';

export enum UserRole {
  ADMIN = 'ADMIN',
  USER = 'USER',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('text')
  email!: string;

  @Column('text')
  password!: string;

  @Column('enum', { enum: UserRole, default: UserRole.USER })
  role: UserRole = UserRole.USER;

  @Column('int', { default: 0 })
  balance: number = 0;

  @OneToMany(() => Auction, (auction) => auction.seller)
  auctions!: Auction[];

  @OneToMany(() => Auction, (auction) => auction.winner)
  wonAuctions!: Auction[];

  @OneToMany(() => Bid, (bid) => bid.user)
  bids!: Bid[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @DeleteDateColumn()
  deletedAt!: Date;
}
