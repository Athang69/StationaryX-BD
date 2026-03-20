import generatePassword from "generate-password";

export const autogeneratePassword = () => {
  const customPassword = generatePassword.generate({
    length: 12,
    numbers: true,
    symbols: true,
    uppercase: true,
    lowercase: true,
    excludeSimilarCharacters: true
  })
  return customPassword;
}

autogeneratePassword();