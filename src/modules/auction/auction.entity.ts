import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Bid } from '../bid/bid.entity';
import { User } from '../user/user.entity';

export enum AuctionStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  ENDED = 'ended',
}

@Entity('auctions')
export class Auction {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('text')
  title!: string;

  @Column('text')
  description!: string;

  @Column('int')
  startPrice!: number;

  @Column('timestamp')
  startAt!: Date;

  @Column('timestamp')
  endAt!: Date;

  @Column('enum', { enum: AuctionStatus })
  status!: AuctionStatus;

  @ManyToOne(() => User, (user) => user.wonAuctions, { onDelete: 'CASCADE' })
  winner!: User;

  @ManyToOne(() => User, (user) => user.auctions, { onDelete: 'CASCADE' })
  seller!: User;

  @OneToMany(() => Bid, (bid) => bid.auction, { onDelete: 'CASCADE' })
  bids!: Bid[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @DeleteDateColumn()
  deletedAt!: Date;
}
