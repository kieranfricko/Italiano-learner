# Italiano Learner

Unzip first. Upload the contents of the Italiano-Learner folder to the root of a GitHub repository. README.md and the docs, src and server folders should be at the top level. Choose one hosting option before practicing. These are separate installations with separate progress. This package includes 76 starter entries and no private account data.

## Option 1 · GitHub Pages, no build needed

1. In your repository, open Settings → Pages.
2. For Source choose Deploy from a branch. Choose main and /docs, then Save.
3. Open the HTTPS link GitHub provides on the Pages screen. Create a four-digit PIN on first use in each browser. The app remembers it for 24 hours. Use the hosted link instead of double-clicking index.html.
4. Visit Words → Bulk add to paste Italian | English pairs. Separate additional English meanings with commas. Click existing tags or explicitly create a new one.

The site and starter vocabulary are public on standard GitHub Pages. The keypad is a local convenience lock. Anyone visiting from a different browser gets their own independent copy. Browser storage can be cleared or inspected. Export data in Settings before clearing it. There is no automatic sync in this version.

### Optional Namecheap domain for Pages

Try your GitHub URL first. Verify your domain with GitHub, then enter fullcourtdirector.com under Settings → Pages → Custom domain. In Namecheap, open Domain List → Manage → Advanced DNS if Namecheap manages your DNS. Otherwise use the active DNS provider. If the domain already points to another live website, changing the root records will replace that destination. Preserve mail and unrelated records.

Add four A records with host @, one for each of 185.199.108.153, 185.199.109.153, 185.199.110.153 and 185.199.111.153. Remove conflicting apex web redirects or old web targets only when ready to switch. Optionally point www via CNAME to YOUR-USERNAME.github.io. Enable Enforce HTTPS once GitHub issues the certificate. Do not use these records for the sync option.

[GitHub Pages setup](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [Official domain instructions](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)

## Option 2 · Shared Mac and iPhone progress

Keep the repository on GitHub and deploy it to a Cloudflare Worker with D1. This option uses one shared database. Use a private repository and set up Cloudflare Access limited to your email for privacy. A four-digit PIN alone offers limited protection. Never put a real PIN in files you commit.

From Terminal inside your unzipped folder with Node 22.14 or newer installed, run the following commands individually.

    npm install
    npx wrangler login
    npx wrangler d1 create italiano-learner

Copy the returned database ID into wrangler.toml in place of REPLACE_WITH_D1_DATABASE_ID. Keep the DB binding. Then run the following commands individually.

    npx wrangler d1 execute italiano-learner --remote --file=server/schema.sql
    npm run build:sync
    npx wrangler deploy
    npx wrangler secret put INITIAL_PIN

Enter your chosen four digits only at the secret prompt. The server rejects requests until the secret is set. Run the schema command only once. Use the same deployed URL on both devices. Wait for Synced before switching devices. Review your access policy for all exposed hostnames. For later changes rebuild with npm run build:sync and run npx wrangler deploy again. For a custom domain follow [Workers custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/). You can keep Namecheap as registrar.

Each browser caches the app after a first online visit. For cloud mode, unlock online before working offline. Reconnect with the page open to sync queued updates. Simultaneous edits to the same field use the last update received. Use one tab per device. Local storage is not encrypted by the PIN.

## Editing the app

Edit src, then run npm install and npm run build to refresh the GitHub Pages files in docs. Commit the updated docs folder too. The cloud build goes to cloud instead. Keep starter categories and word order stable in src/model.js because IDs depend on them. You can also add vocabulary directly in the app.

Score, mastery, tags and daily stats are derived from the event history. Deleted words are recoverable for 30 days. Resetting stats hides old records from calculations and is not a secure erase.
