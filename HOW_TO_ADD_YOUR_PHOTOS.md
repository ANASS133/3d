# How to Add Your Personal Photos, Love Letter & Song

Your 3D museum has **23 customizable frames** across 4 themed rooms, **3 interactive 3D sculptures**, and an editable **Love Letter** in the Conservatory.

There are **two easy ways** to add your own photos:

---

## Option 1 — Directly Inside the Museum (Instant, No Code!)

1. Run the museum (`npm run dev`) and open it in your browser.
2. Click **"My Photos"** in the top-right bar (or press **`C`**) to open the **Curator Studio** — OR walk right up to any painting in 3D, press **`E`**, and click **Upload Photo**.
3. You can:
   - **Drag & drop** photos onto individual frames
   - Use **Batch Upload Multiple Photos** to fill many frames at once
   - Edit every frame's **Title, Date, Location, and Story** (also narrated by the Audio Guide!)
   - Customize the **Museum Title** (engraved in gold on the 3D entrance wall), **Love Letter**, and upload **your own romantic song (MP3/WAV)**
4. Everything is automatically saved locally in your browser (IndexedDB), and you can **Export / Import a `.json` backup** anytime in the **Backup & Share** tab.

---

## Option 2 — Bundle Photos Permanently (Best for Deploying a Surprise Link!)

If you want to deploy your museum to **Vercel** or **Netlify** and send your girlfriend a link so she immediately sees all your photos on her phone or laptop:

1. Copy your photos into `public/photos/` (for example: `public/photos/atrium-1.jpg`, `public/photos/forever-2.jpg`, etc.).
2. Open `src/data/museumLayout.ts`:
   - Edit `DEFAULT_SETTINGS` with your names, subtitle, and personal love letter.
   - On each item in `DEFAULT_MEMORIES`, set `staticPhotoUrl: '/photos/your-photo.jpg'` and update `title`, `date`, `location`, and `description`.
3. Run `npm run build` and deploy the `dist/` folder (e.g. drag `dist/` into Netlify Drop or connect the repo to Vercel).

### Frame IDs & Recommended Orientation

- **Grand Atrium (8 frames):** `atrium-1`..`atrium-6` (Landscape), `atrium-7` & `atrium-8` (Portrait)
- **West Wing — Adventures & Places (6 frames):** `west-1`, `west-2`, `west-4`, `west-5` (Landscape), `west-3`, `west-6` (Portrait)
- **East Wing — Little Things & Quiet Nights (6 frames):** `east-1`, `east-2`, `east-3`, `east-6` (Landscape), `east-4`, `east-5` (Portrait)
- **The Conservatory — Forever & Always (3 hero frames):** `forever-1` (Landscape), `forever-2` (Extra-large Grand Centerpiece!), `forever-3` (Landscape)

*Photos are automatically center-cropped ("cover fit") to each frame's exact proportions so faces and portraits never look stretched.*

