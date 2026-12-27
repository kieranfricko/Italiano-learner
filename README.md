# Italiano Learner · Supabase update

This build keeps GitHub Pages hosting and the existing browser database. The Supabase database and function have already been deployed. Do not rerun the migrations in the SQL editor.

## Finish account setup

1. Open [Supabase Authentication settings](https://supabase.com/dashboard/project/vpamotcjlgvhcoulrvmv/auth/providers). Turn off **Allow new users to sign up** and save. Leave email sign-in on. Check [URL Configuration](https://supabase.com/dashboard/project/vpamotcjlgvhcoulrvmv/auth/url-configuration) and set Site URL to https://fullcourtdirector.com if needed. These settings are recorded in supabase/config.jsonc. The CLI configuration push did not run in the build workspace.
2. In [Authentication → Users](https://supabase.com/dashboard/project/vpamotcjlgvhcoulrvmv/auth/users), choose Add user → Create new user. Use your email and a new, strong app password. Confirm the email address when creating your own user. Keep the password private. This is separate from your database password, Supabase dashboard login and four-digit device PIN.
3. Back up any important data using the existing KF menu. Unzip the download, open the enclosed folder and drag its contents into the [repository upload page](https://github.com/kieranfricko/Italiano-learner/upload/main). Commit to main. Keep the existing docs/CNAME and Pages setting main → /docs. No changes are needed at Namecheap. No secrets or environment files belong on GitHub. The old Cloudflare server and wrangler files, if present, are unused.
4. Wait for the GitHub Pages deployment to finish. Open https://fullcourtdirector.com in the original Mac browser. Refresh with Command + Shift + R if needed. Do not clear browser storage. Use your existing device PIN. Tap Set up sync or KF. Enter your new app login and confirm the merge. Wait for Synced. Use Check connection to test the signed-in status function.
5. Repeat in Safari on your iPhone with the SAME app account. The PIN is local to each device. To test sync, favorite a word on one device and check the other. Refresh or tap Sync now if necessary.

## How data moves

Existing browser histories stay local until you explicitly approve a merge. The merge includes edits, deletions and resets. Before merging a second device, back up progress. Independent imports with the same spelling can create duplicates. Simultaneous edits follow server arrival order. The last saved setting wins. Use one tab at a time on each device. Let each device finish syncing before clearing browser data. Queued offline practice uploads on reconnect. Local data isn't encrypted by the PIN. Sign out stops cloud sync but leaves the device copy. Use your own devices only. The earlier ChatGPT-hosted version has separate data.

The client sends immutable events using an authenticated database function. Row-level policies isolate accounts. Realtime sends change notifications. A periodic catch-up handles missed events. No private API key is required in the app. The config file in src/public-config.js contains only public connection values. Account login uses the Supabase SDK.

## Development

Use Node 22.14+ or Node 24. Run npm ci, npm run build and then python3 -m http.server 8080 --directory docs from the project folder. Open http://localhost:8080. Localhost has its own browser storage and calls the same live Supabase project if you sign in. GitHub Pages serves the prebuilt docs folder. Commit source and rebuilt docs together.

Database migration filenames match hosted history. For future CLI work, run npx supabase login and npx supabase link --project-ref vpamotcjlgvhcoulrvmv on your Mac. Review npx supabase db push --dry-run --remote and npx supabase config diff before approving any future changes. Do not commit credentials. The server function source is in supabase/functions/italiano-status.
