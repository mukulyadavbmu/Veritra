import { UserRepository } from "./user.repository.js";

export class UserService {
  constructor(private readonly repository = new UserRepository()) {}

  listAssignableUsers() {
    return this.repository.findAssignableUsers();
  }
}
