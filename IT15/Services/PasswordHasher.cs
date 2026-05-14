namespace IT15.Services
{
    /// <summary>
    /// Service for securely hashing and verifying passwords using BCrypt.
    /// </summary>
    public static class PasswordHasher
    {
        /// <summary>
        /// Hash a plain text password using BCrypt.
        /// </summary>
        /// <param name="password">The plain text password to hash</param>
        /// <returns>The hashed password</returns>
        public static string HashPassword(string password)
        {
            return BCrypt.Net.BCrypt.HashPassword(password);
        }

        /// <summary>
        /// Verify a plain text password against a hashed password.
        /// </summary>
        /// <param name="password">The plain text password to verify</param>
        /// <param name="hashedPassword">The hashed password to compare against</param>
        /// <returns>True if the password matches, false otherwise</returns>
        public static bool VerifyPassword(string password, string hashedPassword)
        {
            try
            {
                return BCrypt.Net.BCrypt.Verify(password, hashedPassword);
            }
            catch
            {
                // If verification fails (e.g., invalid hash format), return false
                return false;
            }
        }
    }
}
