require("dotenv").config();

const {
  hashPassword,
  comparePassword,
} = require("./utils/passwordUtils");

const testPassword = async () => {
  try {
    const password = "Rahul@123";

    // Generate password hash
    const hashedPassword = await hashPassword(password);

    console.log("Original Password:", password);
    console.log("Hashed Password:", hashedPassword);

    // Compare correct password
    const result = await comparePassword(
      password,
      hashedPassword
    );

    console.log("Password Match:", result);

    // Compare incorrect password
    const wrongResult = await comparePassword(
      "WrongPassword",
      hashedPassword
    );

    console.log("Wrong Password Match:", wrongResult);
  } catch (error) {
    console.error(error.message);
  }
};

testPassword();