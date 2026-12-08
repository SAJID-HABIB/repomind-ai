import User from "../models/user.model.js";

export async function getAllData() {
  return await User.find({});
}