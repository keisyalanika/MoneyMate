import { CurrencyType, LangType, ThemeType, TransactionType, User, UserRole } from '../../types';
import { UserWithPassword } from '../mappers/UserMapper';

export interface UserWithBalance extends User {
  saldo: number;
}

export interface CreateUserData {
  name: string;
  nickname?: string | null;
  email: string;
  passwordHash: string;
  phone?: string | null;
  role?: UserRole;
}

export interface UpdateUserData {
  name?: string;
  nickname?: string | null;
  phone?: string | null;
  avatar_url?: string | null;
}

export interface UserUndoSnapshot {
  user: {
    id: number;
    name: string;
    nickname: string | null;
    email: string;
    phone: string | null;
    password: string;
    avatarUrl: string | null;
    role: UserRole;
    isActive: boolean;
    createdAt: string;
  };
  wallets: Array<{
    id: number;
    name: string;
    balance: number;
    currency: string;
    isDefault: boolean;
    createdAt: string;
  }>;
  incomeSources: Array<{
    id: number;
    sourceName: string;
    createdAt: string;
  }>;
  budgets: Array<{
    id: number;
    categoryId: number;
    amount: number;
    month: number;
    year: number;
    isActive: boolean;
    createdAt: string;
  }>;
  goals: Array<{
    id: number;
    title: string;
    targetAmount: number;
    currentAmount: number;
    icon: string | null;
    deadline: string | null;
    isCompleted: boolean;
    createdAt: string;
  }>;
  goalFunds: Array<{
    id: number;
    goalId: number;
    amount: number;
    note: string | null;
    createdAt: string;
  }>;
  transactions: Array<{
    id: number;
    type: TransactionType;
    amount: number;
    categoryId: number;
    name: string | null;
    incomeSourceId: number | null;
    date: string;
    note: string | null;
    receiptImageUrl: string | null;
    createdAt: string;
  }>;
  settings: {
    currency: CurrencyType;
    language: LangType;
    theme: ThemeType;
    notificationEnabled: boolean;
  } | null;
}

export interface IUserRepository {
  findAll(): Promise<UserWithBalance[]>;
  findById(id: number): Promise<User | null>;
  findByEmail(email: string): Promise<UserWithPassword | null>;
  create(data: CreateUserData): Promise<User>;
  update(id: number, data: UpdateUserData): Promise<User | null>;
  setActive(id: number, isActive: boolean): Promise<User | null>;
  setPassword(id: number, passwordHash: string): Promise<void>;
  remove(id: number): Promise<boolean>;
  snapshotForUndo(id: number): Promise<UserUndoSnapshot | null>;
  restoreFromSnapshot(snapshot: UserUndoSnapshot): Promise<User>;
  count(): Promise<number>;
}
