# Rheo playbook

Double-click Open Playbook.command on this Mac. Keep Terminal open while editing. Alternatively run node server.mjs with Node 22+ and visit http://127.0.0.1:4173/. The original HTML remains separate.

Choose Edit text and click outlined text or a prompt. Changes are automatic, including while the editor is open. Restore original uses the original HTML for that field. Wait for Saved before switching browsers. On a connection failure during editing, pending changes retry in this browser. Refresh to fetch changes from elsewhere. Use one tab at a time as the latest write to a field wins.

Rheo27 stores one row per editable field, note, completion flag, section toggle and OS preference in public.playbook_entries. Text keys depend on original element order. Keep these stable when changing the template. Images and the ZIP remain embedded in the HTML.

The server listens on loopback only. Anyone with access to this local server can edit. Keep the hidden .access file private and back it up securely. Its digest is used by the database policy in schema.sql, which has already been applied. Never publish the server or share the folder with the key included.

## Online version

Run node build.mjs with Node 22+ to bundle the UI and worker.mjs into worker/index.js for Cloudflare Workers on ChatGPT Sites. Use ChatGPT Sites with trusted authenticated identity headers. Configure OWNER_EMAIL as the lowercase verified owner email and PLAYBOOK_ACCESS as a secret matching the private local key. Both versions use the same Supabase data. Keep the worker behind Sites and disable direct origin access. Never deploy older versions with public access.

Anyone with the link can read published text and prompts. Changes to those fields become public on save. Only the owner can use /entries and /seed. Notes, completion, OS and expanded sections stay private. Readers can switch OS and expand sections locally. Use /?preview=1 to preview the public layout when signed in. Never put private notes in editable playbook text. A GitHub update alone does not publish a new version.

For a separate installation generate your own 32-byte random hex secret and replace the SHA-256 digest in schema.sql with the digest of its hex string before applying to an empty project. Update the project URL and publishable key in both servers.
