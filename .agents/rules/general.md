---
trigger: always_on
---

## Code Style
- Always use async/await — never use .then() or callbacks
- Always use named exports — never default exports in backend files
- Use camelCase for variables/functions, PascalCase for classes and components
- Always add JSDoc comments above every function explaining params and return value
- Max function length: 40 lines — split into helpers if exceeded

## Error Handling
- Always wrap database calls, API calls, and Socket.io handlers in try/catch
- Log errors with context: include function name and input params in the log
- Never return raw stack traces to the client — use user-friendly error messages
- Always return consistent JSON: { success: boolean, data: any, error: string | null }

## Security & Secrets
- Never hardcode API keys, DB URLs, or secrets — always use process.env
- Never commit .env files — always update .env.example with new variable names
- Always ask for user confirmation before writing to or deleting from the database

## Database (Supabase/PostgreSQL)
- Always use parameterized queries — never string-interpolated SQL
- Always add created_at and updated_at timestamps to every table
- Use snake_case for all database column names

## Real-time (Socket.io)
- Always authenticate socket connections using JWT middleware before joining rooms
- Always clean up socket event listeners on disconnect to prevent memory leaks

## React Native
- Always use React Navigation for routing — never manipulate navigation stack manually
- Always use StyleSheet.create() — never use inline styles
- Always handle loading and error states explicitly in every screen component

## Testing
- Write a Jest unit test for every new utility function added to /shared
- Always test error paths, not just success paths