DORATO ITALIANO - website (HTML + CSS + vanilla JavaScript + content.json as the CMS)

1. Keep every file and the images folder together in one folder.
2. To change text, dishes, hours, photos or phone number: edit content.json only.
   To swap a photo: replace the file inside images/ (same name) or change its name in content.json.
3. The site loads content.json with fetch(), so double-clicking index.html will not show content.
   Test locally with:  python3 -m http.server   then open http://localhost:8000
4. To publish (GitHub Pages): create a repo, upload everything in this folder (not the folder itself),
   then Settings > Pages > Deploy from branch > main > / (root). Vercel: import the repo, no build settings.
