ITU LMS - Supabase starter

FILES
- index.html: page structure and forms
- style.css: responsive styling
- app.js: authentication and LMS features
- supabase.js: Supabase connection settings

SETUP
1. Open supabase.js.
2. Replace PASTE_YOUR_PROJECT_URL_HERE with your Supabase Project URL.
3. Replace PASTE_YOUR_PUBLISHABLE_KEY_HERE with your Supabase publishable key.
4. Save all files.
5. Run the folder using VS Code Live Server (do not open index.html by double-clicking).

DATABASE
This project expects the four tables created in the earlier SQL step:
profiles, courses, assignments, completions.
It expects the RLS policies created in the earlier security step.

AUTH
In Supabase Authentication URL Configuration, set your local development URL as an allowed redirect URL if required.
If email confirmation is enabled, confirm the email before logging in.

IMPORTANT
- Never put a Supabase secret/service_role key in browser code.
- Keep RLS enabled.
- This is a student project starter, not an official ITU website.
- The current policies allow any authenticated user to create courses and assignments. Add secure instructor roles if instructor-only creation is required.
