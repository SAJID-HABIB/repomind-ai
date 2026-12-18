import User from "../models/user.model.js";

export async function getAllData() {
  return await User.find({});
}
export function testRealTime() {
  console.log("RepoMind AI real-time update!");
}
// hello sajid chughtai