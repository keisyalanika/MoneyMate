import bcrypt from 'bcryptjs';
import { userRepository, UserUndoSnapshot } from '../repositories';
import { User } from '../types';

export class UserService {
  constructor(private readonly users = userRepository) {}

  /** GET all users (admin) */
  getAllUsers() {
    return this.users.findAll();
  }

  /** GET user by ID */
  getUserById(id: number) {
    return this.users.findById(id);
  }

  /** GET user by email (dipakai auth) */
  getUserByEmail(email: string) {
    return this.users.findByEmail(email);
  }

  /** CREATE user (register) */
  async createUser(data: {
    name: string;
    nickname?: string | null;
    email: string;
    password: string;
    phone?: string | null;
  }) {
    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await this.users.create({
      name: data.name,
      nickname: data.nickname,
      email: data.email,
      passwordHash,
      phone: data.phone,
    });

    return {
      id: user.id,
      name: user.name,
      nickname: user.nickname,
      email: user.email,
      role: user.role,
    };
  }

  /** UPDATE user profile */
  updateUser(
    id: number,
    data: {
      name?: string;
      nickname?: string | null;
      phone?: string | null;
      avatar_url?: string | null;
    }
  ) {
    return this.users.update(id, data);
  }

  /** TOGGLE user active status (admin) */
  toggleUserActive(id: number, isActive: boolean) {
    return this.users.setActive(id, isActive);
  }

  /** DELETE user (admin) */
  deleteUser(id: number) {
    return this.users.remove(id);
  }

  /** SNAPSHOT user beserta relasinya sebelum dihapus untuk kebutuhan undo */
  snapshotUserForUndo(id: number) {
    return this.users.snapshotForUndo(id);
  }

  /** RESTORE user beserta relasinya dari snapshot undo */
  restoreUserFromSnapshot(snapshot: UserUndoSnapshot) {
    return this.users.restoreFromSnapshot(snapshot);
  }

  /** COUNT users */
  countUsers() {
    return this.users.count();
  }

  /** CHANGE password */
  async changePassword(id: number, newPassword: string): Promise<void> {
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await this.users.setPassword(id, passwordHash);
  }
}

export const userService = new UserService();
