// ─────────────────────────────────────────────────────────────
//  FIREBASE CONFIG — fill these in after creating your project
//  (see setup notes at the bottom of this file)
// ─────────────────────────────────────────────────────────────

export const firebaseConfig = {
  apiKey:        "PASTE_API_KEY_HERE",
  authDomain:    "your-project.firebaseapp.com",
  databaseURL:   "https://your-project-default-rtdb.firebaseio.com",
  projectId:     "your-project",
  appId:         "PASTE_APP_ID_HERE"
};

/*
  ─── SETUP (one time, ~3 minutes) ────────────────────────────

  1. Go to https://console.firebase.google.com  →  Add project
     (disable Analytics, it's not needed).

  2. In the left sidebar: Build → Realtime Database → Create
     - Pick a region near you
     - Start in TEST MODE  (we'll tighten rules below)

  3. Project settings (gear icon, top-left) → Your apps →
     click the </> web icon → register a web app →
     copy the firebaseConfig values into the object above.

  4. Realtime Database → Rules tab → paste this and Publish:

        {
          "rules": {
            "status":  { ".read": true,  ".write": true },
            "control": { ".read": true,  ".write": true }
          }
        }

     (For production, lock writes behind auth — but for a
      prototype this is fine.)

  5. Copy the databaseURL into smart_charger_1.ino under
     FIREBASE_HOST (strip the "https://" and trailing "/").

  6. Push the `docs/` folder to GitHub and enable Pages:
        Repo → Settings → Pages → Source: main / docs
     Your dashboard will live at
        https://<username>.github.io/<repo>/
*/
