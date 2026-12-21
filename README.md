# Flowlane Kanban

Open https://rheo-playbook.lovablecoati16.chatgpt.site/ and choose Owner sign in. The owner can manage visibility under Board options. New boards are private. On published boards the board name, column names, active task titles, priorities and labels are visible to visitors. Descriptions, comments, attachments, activity, checklists, assignees, dates, archives and settings remain private. Attachments retain file names and sizes only, as in the supplied HTML.

The owner workspace uses a single versioned JSON document in Rheo27, public.kanban_workspace. A conflicting save stops instead of replacing a newer revision. Export your board from Board options before discarding a conflicting local draft. Clear the rheo.kanban.pending storage key and reload to use the server version.

## Run and deploy

For trusted local development only, place the private access string in .access and run node server.mjs with Node 22+ from this directory. Local access is owner access. On this Mac use Open Kanban.command. Never expose the development server.

Run node build.mjs to generate worker/index.js. Deploy only through ChatGPT Sites with trusted identity headers, OWNER_EMAIL and PLAYBOOK_ACCESS configured as secrets. The schema is already installed. For a fresh deployment configure your own Supabase endpoint, publishable key and access digest, run schema.sql which initializes a blank private board. Never publish the secret.
