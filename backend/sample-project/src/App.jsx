import App from "../../../frontend/src/App.jsx";
import { User } from "./User.js";
function greet(name) {
  return `Hello ${name}`;
}

const add = (a, b) => a + b;

function Navbar({ onMenuClick }) {
  return onMenuClick;
}

const fetchData = async (url) => {
  const response = await fetch("/api/users");
  return await response.json();
};

export default Navbar;

// Default parameter
function greetWithDefault(name = "Sajid") {
  return name;
}

// Rest parameter
function sum(...numbers) {
  return numbers;
}

// Function expression
const multiply = function (a, b) {
  return a * b;
};

// Nested destructuring
function createUser({ profile: { name } }) {
  return name;
}

export const name = "Sajid";
export { Navbar as Header };

export { User } from "./User.js";
export * from "./User.js";

export  {App};