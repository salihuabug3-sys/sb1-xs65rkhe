/*
  # Create users table for AGE airdrop management

  1. New Tables
    - `users`
      - `id` (uuid, primary key) - Unique identifier
      - `name` (text) - User's full name
      - `username` (text, unique) - User's username
      - `invites` (integer) - Number of successful invites
      - `reward` (integer) - AGE token reward amount
      - `claimed` (boolean) - Whether user has claimed their reward
      - `created_at` (timestamp) - Record creation time
      - `updated_at` (timestamp) - Last update time

  2. Security
    - Enable RLS on users table
    - Add policy for public read access (admin panel needs to view all users)
    - Add policy for authenticated users to manage their own data (future feature)
*/

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  username text UNIQUE NOT NULL,
  invites integer DEFAULT 0,
  reward integer DEFAULT 0,
  claimed boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view users"
  ON users
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Only service role can insert users"
  ON users
  FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Only service role can update users"
  ON users
  FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Only service role can delete users"
  ON users
  FOR DELETE
  TO service_role
  USING (true);

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_claimed ON users(claimed);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at);
