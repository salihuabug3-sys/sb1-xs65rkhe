/*
  # Setup Admin Authentication

  1. New Tables
    - `admins`
      - `id` (uuid, primary key) - Unique identifier
      - `email` (text, unique) - Admin email for login
      - `password_hash` (text) - Hashed password
      - `name` (text) - Admin name
      - `created_at` (timestamp) - Record creation time
      - `last_login` (timestamp) - Last login time

  2. Security
    - Enable RLS on admins table
    - Add policy for admins to view/update own profile
    - Store only password hashes, never plain passwords
*/

CREATE TABLE IF NOT EXISTS admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  name text NOT NULL,
  created_at timestamptz DEFAULT now(),
  last_login timestamptz DEFAULT now()
);

ALTER TABLE admins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view own profile"
  ON admins FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Admins can update own profile"
  ON admins FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE INDEX IF NOT EXISTS idx_admins_email ON admins(email);
